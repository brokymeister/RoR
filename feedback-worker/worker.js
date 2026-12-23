import packageInfo from '../package.json' with { type: 'json' }
import { games } from '../src/data/games.ts'
import { feedbackMessageLimit } from '../src/data/feedback.ts'

const gamesById = new Map(games.map(game => [game.id, game.name]))
const windowMs = 10 * 60 * 1000
const maxBodyBytes = 13 * 1024
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

function response(status, headers) {
  return new Response(null, { status, headers })
}

const discordErrors = new Map([
  [10003, 'unknown_channel'],
  [10015, 'unknown_webhook'],
  [20028, 'channel_rate_limit'],
  [50001, 'missing_access'],
  [50006, 'empty_message'],
  [50013, 'missing_permissions'],
  [50027, 'invalid_webhook_token'],
  [50035, 'invalid_form_body'],
  [50109, 'invalid_json'],
  [200000, 'automod_blocked'],
  [220001, 'thread_required'],
  [240000, 'harmful_link_blocked'],
])

async function logDiscordFailure(result) {
  // Discord errors may echo submitted data. Only emit known codes and field names.
  const details = { status: result.status, reason: 'unrecognized_response' }
  try {
    const body = await result.json()
    if (discordErrors.has(body?.code)) {
      details.code = body.code
      details.reason = discordErrors.get(body.code)
    }
    if (result.status === 429) details.reason = 'rate_limited'
    const embed = body?.errors?.embeds?.[0]
    if (embed) {
      details.fields = ['title', 'description', 'color', 'fields', 'timestamp']
        .filter(key => Object.hasOwn(embed, key))
    }
  } catch {
    details.reason = 'unreadable_or_non_json_response'
  }
  console.error('Discord webhook rejected', details)
}

async function readFeedback(request) {
  if (Number(request.headers.get('Content-Length')) > maxBodyBytes) return response(413)
  if (!request.body) return response(400)
  const reader = request.body.getReader()
  const buffer = new Uint8Array(maxBodyBytes)
  let size = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (size + value.byteLength > maxBodyBytes) {
        void reader.cancel().catch(() => {})
        return response(413)
      }
      buffer.set(value, size)
      size += value.byteLength
    }
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, size)))
    if (!data || typeof data.id !== 'string' || !uuid.test(data.id)
      || typeof data.message !== 'string' || data.message.length > feedbackMessageLimit
      || !data.message.trim()
      || (data.game !== undefined && data.game !== '' && !gamesById.has(data.game))) {
      return response(400)
    }
    return {
      id: data.id,
      game: gamesById.get(data.game),
      message: data.message.trim(),
    }
  } catch {
    return response(400)
  } finally {
    reader.releaseLock()
  }
}

async function handle(request, env) {
  if (request.method === 'OPTIONS') {
    return response(204, {
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'Content-Type',
    })
  }
  if (request.method !== 'POST') return response(405, { Allow: 'POST, OPTIONS' })
  if (env.FEEDBACK_ENABLED !== 'true' || !env.DISCORD_WEBHOOK_URL || !env.FEEDBACK_RATE_SECRET) {
    return response(503)
  }
  const ip = request.headers.get('CF-Connecting-IP')
  if (!ip) return response(503)
  const type = request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()
  if (type !== 'application/json') return response(415)

  const feedback = await readFeedback(request)
  if (feedback instanceof Response) return feedback

  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw', encoder.encode(env.FEEDBACK_RATE_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  )
  const digest = await crypto.subtle.sign('HMAC', key, encoder.encode(ip))
  const client = btoa(String.fromCharCode(...new Uint8Array(digest)))
  const gate = env.FEEDBACK_GATE.get(env.FEEDBACK_GATE.idFromName('global'))
  return gate.fetch('https://feedback.internal/submit', {
    method: 'POST',
    body: JSON.stringify({ feedback, client }),
  })
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/feedback') return response(404)
    const origin = request.headers.get('Origin')
    const origins = (env.FEEDBACK_ORIGINS || '').split(',').map(value => value.trim())
    if (!origin || !origins.includes(origin)) return response(403)

    let result
    try {
      result = await handle(request, env)
    } catch {
      console.error('Feedback request failed before receiving a delivery result')
      result = response(503)
    }
    const headers = new Headers(result.headers)
    headers.set('Access-Control-Allow-Origin', origin)
    headers.set('Access-Control-Expose-Headers', 'Retry-After')
    headers.set('Vary', 'Origin')
    headers.set('Cache-Control', 'no-store')
    return response(result.status, headers)
  },
}

// Keep only short-lived throttle and deduplication records across hibernation.
export class FeedbackGate {
  constructor(state, env) {
    this.env = env
    this.storage = state.storage
    this.sql = state.storage.sql
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS attempts (
        attempt INTEGER PRIMARY KEY,
        submission TEXT NOT NULL,
        client TEXT NOT NULL,
        expires INTEGER NOT NULL,
        state TEXT NOT NULL DEFAULT 'pending'
      );
      CREATE INDEX IF NOT EXISTS attempt_expiry ON attempts(expires);
      CREATE INDEX IF NOT EXISTS client_expiry ON attempts(client, expires);
      CREATE INDEX IF NOT EXISTS submission_id ON attempts(submission);
    `)
  }

  async scheduleCleanup() {
    const alarm = await this.storage.getAlarm()
    const { next } = this.sql.exec('SELECT MIN(expires) AS next FROM attempts').one()
    if (next !== null && (alarm === null || next < alarm)) await this.storage.setAlarm(next)
  }

  async alarm() {
    this.sql.exec('DELETE FROM attempts WHERE expires <= ?', Date.now())
    await this.scheduleCleanup()
  }

  async fetch(request) {
    const { feedback, client } = await request.json()
    const now = Date.now()
    const globalLimit = Number(this.env.FEEDBACK_GLOBAL_LIMIT)
    if (!Number.isSafeInteger(globalLimit) || globalLimit < 1 || globalLimit > 1000) {
      return response(503)
    }
    this.sql.exec('DELETE FROM attempts WHERE expires <= ?', now)
    const [previous] = this.sql.exec(
      "SELECT state FROM attempts WHERE submission = ? AND state != 'failed' LIMIT 1", feedback.id,
    )
    if (previous) return response(previous.state === 'sent' ? 204 : 409)

    const [perClient] = this.sql.exec(
      'SELECT expires FROM attempts WHERE client = ? ORDER BY expires DESC LIMIT 1 OFFSET 4', client,
    )
    const [global] = this.sql.exec(
      'SELECT expires FROM attempts ORDER BY expires DESC LIMIT 1 OFFSET ?', globalLimit - 1,
    )
    const availableAt = Math.max(perClient?.expires ?? now, global?.expires ?? now)
    if (availableAt > now) {
      return response(429, { 'Retry-After': String(Math.ceil((availableAt - now) / 1000)) })
    }

    // Reserve before awaiting Discord so concurrent requests share the same limits.
    const { attempt } = this.sql.exec(
      'INSERT INTO attempts (submission, client, expires) VALUES (?, ?, ?) RETURNING attempt',
      feedback.id, client, now + windowMs,
    ).one()
    let sent = false
    let stage = 'cleanup_schedule'
    try {
      await this.scheduleCleanup()
      stage = 'webhook_configuration'
      const url = new URL(this.env.DISCORD_WEBHOOK_URL)
      const thread = url.searchParams.get('thread_id')
      if (url.origin !== 'https://discord.com' || url.username || url.password
        || !/^\/api\/(?:v10\/)?webhooks\/\d+\/[\w-]+$/.test(url.pathname)
        || (thread !== null && !/^\d+$/.test(thread))) {
        console.error('Invalid Discord webhook configuration')
        return response(503)
      }
      url.pathname = url.pathname.replace('/api/webhooks/', '/api/v10/webhooks/')
      url.search = '?wait=true'
      if (thread) url.searchParams.set('thread_id', thread)
      stage = 'discord_delivery'
      const fields = []
      if (feedback.game) fields.push({ name: 'Game', value: feedback.game, inline: true })
      fields.push({ name: 'RoR version', value: packageInfo.version, inline: true })
      const result = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': `DiscordBot (https://github.com/brokymeister/RoR, ${packageInfo.version})`,
        },
        body: JSON.stringify({
          allowed_mentions: { parse: [] },
          embeds: [{
            title: 'RoR Feedback',
            description: feedback.message,
            color: 0xa38acb,
            fields,
            timestamp: new Date(now).toISOString(),
          }],
        }),
        redirect: 'manual',
        signal: AbortSignal.timeout(8_000),
      })
      if (!result.ok) {
        await logDiscordFailure(result)
        return response(502)
      }
      sent = true
      console.info('Discord webhook delivered', { status: result.status })
      if (result.body) void result.body.cancel().catch(() => {})
      return response(204)
    } catch (error) {
      // Fetch exceptions can include the full URL in their message or stack.
      const reason = error?.name === 'TimeoutError' ? 'timeout'
        : error?.name === 'AbortError' ? 'aborted'
        : error instanceof TypeError ? 'type_error' : 'exception'
      console.error('Feedback delivery failed', { stage, reason })
      return response(stage === 'discord_delivery' ? 502 : 503)
    } finally {
      this.sql.exec('UPDATE attempts SET state = ? WHERE attempt = ? AND submission = ?',
        sent ? 'sent' : 'failed', attempt, feedback.id)
    }
  }
}
