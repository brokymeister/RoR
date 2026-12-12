import type { Game, Modifier, Objective, RunLength, Stage } from '../types/run'
import type { Wallet, Offer } from './shop'
import type { Item } from '../data/items'
import { generateStages } from './generation.ts'

export type Phase =
  | { kind: 'stage' | 'chest' | 'finished' }
  | { kind: 'loot'; gold: number; relic: Item; consumable?: Item; overflow: boolean }
  | { kind: 'shop'; stock: Offer[] }

export const startingRetries: Record<RunLength, number> = { 3: 2, 4: 2, 5: 3 }

export function basePoints(objective: Objective) {
  if (objective.preservedPoints !== undefined) return objective.preservedPoints
  const base = { easy: 50, normal: 100, hard: 150 }[objective.difficulty]
  return objective.category === 'primary' ? base : base / 2
}

export function points(objective: Objective) {
  const multiplier = objective.boost === 'Dice' ? 1.5 : objective.boost ? 2 : 1
  return basePoints(objective) * multiplier
}

type Attempt = {
  number: number
  marks: Record<string, boolean | undefined>
}

interface Result {
  modifiers: Modifier[]
  cursePoints: number
  game: string
  attempts: number
  outcomes: { objective: Objective; passed: boolean; earned: number }[]
  score: number
}

export interface Run {
  length: RunLength
  phase: Phase
  wallet: Wallet
  stages: Stage[]
  guaranteedBlessing?: boolean
  reserve?: Game
  retries: number
  ticketRetries: number
  attempt: Attempt
  results: Result[]
}

export function createRun(pool: Game[], length: RunLength, fallback: Game, random = Math.random) {
  const stages = generateStages(pool, length, random)
  const unused = pool.filter(game => !stages.some(stage => stage.game.id === game.id))
  const reserve = unused.length ? unused[Math.floor(random() * unused.length)] : fallback
  return startRun(stages, reserve)
}

export function startRun(stages: Stage[], reserve?: Game): Run {
  const length = stages.length
  if (length !== 3 && length !== 4 && length !== 5) throw new Error('Invalid run length')
  return { length, stages, reserve, phase: { kind: 'stage' }, wallet: { gold: 50, inventory: [], relics: [] },
    retries: startingRetries[length], ticketRetries: 0, attempt: { number: 1, marks: {} }, results: [] }
}

export function review(run: Run) {
  if (run.phase.kind !== 'stage') return null
  const stage = run.stages[run.results.length]
  if (!stage) return null
  const objectives = [stage.primary, ...stage.secondary]
  const marks = run.attempt.marks
  const ready = objectives.every(o => typeof marks[o.id] === 'boolean')
  const primaryPassed = marks[stage.primary.id] === true
  const outcomes = objectives.map(objective => {
    const passed = marks[objective.id] === true
    return { objective, passed, earned: primaryPassed && passed ? points(objective) : 0 }
  })
  const cursePoints = primaryPassed ? stage.modifiers.reduce((total, m) => total + m.points, 0) : 0
  const score = outcomes.reduce((sum, o) => sum + o.earned, cursePoints)
  const result: Result | null = ready
    ? { game: stage.game.name, attempts: run.attempt.number, outcomes, score,
        modifiers: [...stage.modifiers], cursePoints }
    : null
  return { stage, objectives, result, score,
    canRetry: ready && run.retries + run.ticketRetries > 0 && outcomes.some(o => !o.passed) }
}

export function retry(run: Run): Run {
  if (!review(run)?.canRetry) return run
  const tokens = run.ticketRetries > 0
    ? { ticketRetries: run.ticketRetries - 1 }
    : { retries: run.retries - 1 }
  return { ...run, ...tokens, attempt: { number: run.attempt.number + 1, marks: {} } }
}

export function finalize(run: Run): Run {
  const result = review(run)?.result
  if (!result) return run
  const results = [...run.results, result]
  return { ...run, results, phase: { kind: results.length === run.length ? 'finished' : 'chest' },
    attempt: { number: 1, marks: {} } }
}

export function totals(run: Run) {
  const stages = run.results.reduce((sum, result) => sum + result.score, 0)
  const bonus = run.results.length === run.stages.length ? run.retries * 10 : 0
  return { stages, bonus, total: stages + bonus }
}
