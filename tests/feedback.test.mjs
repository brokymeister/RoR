import test from 'node:test'
import assert from 'node:assert/strict'
import { sendFeedback } from '../src/data/feedback.ts'

const game = { id: 'clash-royale', name: 'Clash Royale' }
const id = crypto.randomUUID()

test('older worker rejects Clash Royale ID before delivery', async t => {
  const requests = []
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    const body = JSON.parse(options.body)
    requests.push(body)
    return new Response(null, { status: body.game ? 400 : 204 })
  })
  assert.equal((await sendFeedback('/', id, 'Example', game)).status, 204)
  assert.deepEqual(requests, [
    { id, game: game.id, message: 'Example' },
    { id, game: '', message: '[Clash Royale]\nExample' },
  ])
})

test('no retry on success, rate limit, delivery error or oversized fallback', async t => {
  for (const status of [204, 429, 503, 400]) {
    const post = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status }))
    assert.equal((await sendFeedback('/', id, status === 400 ? 'a'.repeat(2000) : 'Example', game)).status, status)
    assert.equal(post.mock.callCount(), 1)
    post.mock.restore()
  }
})
