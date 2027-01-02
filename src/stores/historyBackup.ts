import { levels } from '../data/ascensions.ts'
import type { Entry } from './saves'

const format = 'ror.history'
const version = 1
const maxBytes = 10 * 1024 * 1024

// Validate only the fixed-depth history format. Never merge file properties into a save.
type Check = (value: unknown) => boolean
function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function fields(schema: Record<string, Check>): Check {
  const checks = Object.entries(schema)
  return value => object(value) && Object.keys(value).every(key => Object.hasOwn(schema, key)) &&
    checks.every(([key, check]) => check(value[key]))
}
const optional = (check: Check): Check => value => value === undefined || check(value)
const list = (check: Check, max = 128): Check => value =>
  Array.isArray(value) && value.length <= max && value.every(check)
const oneOf = (...choices: unknown[]): Check => value => choices.includes(value)
const text = (value: unknown): value is string => typeof value === 'string' && value.length <= 2048
const name: Check = value => text(value) && value.length > 0
const flag: Check = value => typeof value === 'boolean'
const numeric = (value: unknown): value is number => typeof value === 'number' && Math.abs(value) <= 1e9
const amount: Check = value => numeric(value) && value >= 0
const count: Check = value => amount(value) && Number.isInteger(value)
const artwork: Check = value => text(value) && /^\/(?:favicon\.svg|assets\/[\w &./-]+)$/.test(value) && !value.includes('..')
const difficulty = oneOf('easy', 'normal', 'hard')
const kind = oneOf('blessing', 'curse')
const compatibility = fields({
  excludesObjectives: optional(list(name, 1024)), excludesPrimaryVariant: optional(list(name)),
  excludesPrimaryDifficulty: optional(list(difficulty)), requiresSecondaryDifficulty: optional(list(difficulty)),
})
const options = list(fields({ label: name, points: numeric, tone: optional(oneOf('win', 'lose')) }))
const objectiveFields = fields({
  id: name, gameId: name, description: name, difficulty, category: oneOf('primary', 'secondary'),
  iconId: optional(name), artwork: optional(artwork), variant: optional(text), compatibility: optional(compatibility),
  blessing: optional(text), curse: optional(text), easier: optional(text), easiest: optional(text),
  family: optional(text), originalDifficulty: optional(difficulty), preservedPoints: optional(amount),
  boosts: optional(list(oneOf('Dice', 'Golden Dice', 'Bounty Contract', 'Small Dice', 'Large Dice', 'Double Tag'))), transmutations: optional(count),
  rerolled: optional(flag), placements: optional(options), matchResults: optional(options),
  kind: optional(oneOf('normal', 'timed', 'stretch')), thresholds: optional(list(numeric)),
  milestoneUnit: optional(fields({ prefix: optional(text), suffix: optional(text) })),
})
const objective: Check = value => {
  if (!object(value) || !objectiveFields(value)) return false
  if (value.category === 'primary') return value.kind === undefined
  return value.kind !== undefined && (value.kind !== 'stretch' || Array.isArray(value.thresholds))
}

const effects = [
  fields({ kind: oneOf('choose-primary-variant', 'reduce-secondary', 'reroll-secondary') }),
  fields({ kind: oneOf('adjust-primary-number'), prefix: text, delta: numeric, min: optional(numeric), max: optional(numeric) }),
  fields({ kind: oneOf('adjust-primary-option'), prefix: text, delta: numeric, options: list(text), fixedOptions: optional(list(text)) }),
  fields({
    kind: oneOf('replace-primary-text'),
    replacements: value => object(value) && Object.entries(value).every(([key, replacement]) =>
      !['__proto__', 'constructor', 'prototype'].includes(key) && text(key) && text(replacement)),
  }),
]
const modifier = fields({
  kind, name, points: numeric, id: optional(name), iconId: optional(name), artworkId: optional(name),
  artwork: optional(artwork), stackedName: optional(text), effect: optional(value => effects.some(check => check(value))),
  selectedVariant: optional(text), applied: optional(flag), pendingReveal: optional(flag),
  compatibility: optional(compatibility), rerolled: optional(flag),
})
const result = fields({
  game: name, attempts: count, score: amount, streak: count, modifiers: list(modifier),
  stageBonuses: list(fields({ name, percent: numeric })),
  outcomes: list(fields({
    objective, passed: flag, earned: amount, milestone: optional(count), bonuses: list(fields({ name, label: text })),
  }), 32),
})
const interlude = fields({
  chest: optional(fields({ gold: count, relic: optional(name), consumable: optional(name), modifiers: list(fields({ kind })) })),
  shop: optional(fields({ purchases: list(fields({ name, gold: count })), rerolls: count })),
})
const entryFields = fields({
  finished: value => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 8.64e15,
  length: oneOf(3, 4, 5), ascension: oneOf(...levels), strippedMode: optional(flag),
  score: fields({ stages: amount, bonus: amount, total: amount }), objectives: count, results: list(result, 5),
  retries: count, ticketRetries: count, gold: count, relics: list(name), leftoverItems: optional(list(name)),
  usedItems: list(fields({ name, stage: count, attempt: count })),
  discardedItems: optional(list(fields({ name, stage: count, attempt: optional(count), phase: oneOf('stage', 'chest', 'shop') }))),
  interludes: optional(value => object(value) && Object.entries(value).every(([stage, data]) =>
    /^[1-4]$/.test(stage) && interlude(data))),
  stats: optional(fields({
    relics: list(name), goldSpent: count, modifiers: fields({ blessing: count, curse: count }),
    objectiveEvents: list(fields({ objective, result: oneOf('completed', 'failed', 'rerolled') }), 1024),
  })),
})
function validEntry(value: unknown): value is Entry {
  if (!entryFields(value)) return false
  const entry = value as Entry
  return entry.results.length === entry.length &&
    entry.results.every(stage => stage.outcomes.filter(o => o.objective.category === 'primary').length === 1) &&
    entry.objectives === entry.results.reduce((sum, stage) => sum + stage.outcomes.length, 0)
}

const backup = fields({ format: oneOf(format), version: oneOf(version), history: list(validEntry, 10000) })

function checkSize(file: Blob) {
  if (file.size > maxBytes) throw new Error('History backups can be up to 10 MB.')
}

export async function readHistoryBackup(file: Blob): Promise<Entry[]> {
  checkSize(file)
  const data: unknown = JSON.parse(await file.text())
  if (!object(data) || !backup(data) || !Array.isArray(data.history) || !data.history.length)
    throw new Error('Invalid or unsupported Gaming Gauntlet history backup.')
  return data.history
}

export function createHistoryBackup(history: Entry[]) {
  const data = { format, version, history }
  if (!history.length || !backup(data)) throw new Error('Cannot back up invalid or empty history.')
  const file = new Blob([JSON.stringify(data)], { type: 'application/json' })
  checkSize(file)
  return file
}
