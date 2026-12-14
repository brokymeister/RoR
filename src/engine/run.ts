import { rules, startingRetries, type Ascension } from '../data/ascensions.ts'
import { offerStarters, owns, curseValue } from './relics.ts'
import type { Game, Modifier, Objective, ObjectiveMark, RunLength, Stage } from '../types/run'
import type { Wallet, Offer } from './shop'
import type { Item } from '../data/items'
import { generateStages } from './generation.ts'
import { presentedPrimary } from './blessings.ts'

export const stageRelicPercent = 15
export const snowballPercent = 3


export type Phase =
  | { kind: 'starter'; choices: Item[] }
  | { kind: 'stage' | 'chest' | 'finished' }
  | { kind: 'loot'; gold: number; relic?: Item; gift?: Item; consumable?: Item; overflow: boolean }
  | { kind: 'shop'; stock: Offer[] }

export function stretchPoints(milestone: number) {
  return milestone * 20
}

export function basePoints(objective: Objective, milestone?: number) {
  if (objective.preservedPoints !== undefined) return objective.preservedPoints
  if (objective.category === 'secondary' && objective.kind === 'stretch') {
    return stretchPoints(milestone ?? objective.thresholds.length)
  }
  const base = { easy: 50, normal: 100, hard: 150 }[objective.difficulty]
  return objective.category === 'primary' ? base : base / 2
}

function objectiveScore(objective: Objective, wallet?: Wallet, streak = 0, milestone?: number) {
  const base = basePoints(objective, milestone)
  const bonuses: string[] = []
  let flat = base
  const difficulty = objective.originalDifficulty ?? objective.difficulty
  const flatBonuses = [
    { relic: 'Black Belt', applies: difficulty === 'hard', amount: 10 },
    { relic: 'Textbook', applies: difficulty === 'normal', amount: 5 },
    { relic: 'Yoga Mat', applies: objective.category === 'secondary' && objective.kind === 'stretch', amount: 5 },
    { relic: 'Stopwatch', applies: objective.category === 'secondary' && objective.kind === 'timed', amount: 5 },
    { relic: 'Eraser', applies: objective.rerolled, amount: 10 },
  ]
  for (const { relic, applies, amount } of flatBonuses) {
    if (wallet && applies && owns(wallet, relic)) {
      flat += amount
      bonuses.push(relic + ' +' + amount + ' pts')
    }
  }
  let percent = 100
  if (objective.boost) {
    const boost = objective.boost === 'Dice' ? 50 : 100
    percent += boost
    bonuses.push(objective.boost + ' +' + boost + '%')
  }
  if (streak) bonuses.push('Snowball +' + streak * snowballPercent + '%')
  return { base, bonuses, total: flat * (percent + streak * snowballPercent) / 100 }
}

export function points(objective: Objective, wallet?: Wallet, streak = 0, milestone?: number) {
  return objectiveScore(objective, wallet, streak, milestone).total
}

type Attempt = {
  number: number
  marks: Record<string, ObjectiveMark>
}

interface Result {
  modifiers: Modifier[]
  streak: number
  stageBonus: number
  game: string
  attempts: number
  outcomes: { objective: Objective; passed: boolean; earned: number; milestone?: number }[]
  score: number
}

export interface Run {
  usedItems: { stage: number; attempt: number; name: string }[]
  wildcardOffers?: { slot: number; targetId: string; choices: string[] }[]
  ascension: Ascension
  pendingGift?: Item
  length: RunLength
  phase: Phase
  wallet: Wallet
  stages: Stage[]
  remoteRerollUsed?: boolean
  guaranteedBlessing?: boolean
  reserve?: Game
  selectedGames?: Game[]
  rerolledGameIds?: string[]
  retries: number
  ticketRetries: number
  attempt: Attempt
  results: Result[]
}

export function createRun(pool: Game[], length: RunLength, fallback: Game, random = Math.random, ascension: Ascension = 0) {
  const stages = generateStages(pool, length, random, ascension)
  const unused = pool.filter(game => !stages.some(stage => stage.game.id === game.id))
  const reserve = unused.length ? unused[Math.floor(random() * unused.length)] : fallback
  const run = startRun(stages, reserve, ascension)
  run.selectedGames = [...new Map(pool.map(game => [game.id, game])).values()]
  offerStarters(run, random)
  return run
}

export const startingGold = 50

export function startRun(stages: Stage[], reserve?: Game, ascension: Ascension = 0): Run {
  const length = stages.length
  if (length !== 3 && length !== 4 && length !== 5) throw new Error('Invalid run length')
  return { usedItems: [], ascension, length, stages, reserve, phase: { kind: 'stage' }, wallet: { baseSlots: rules(ascension).slots, gold: startingGold, inventory: [], relics: [] },
    retries: startingRetries(length), ticketRetries: 0, attempt: { number: 1, marks: {} }, results: [] }
}

export function review(run: Run) {
  if (run.phase.kind !== 'stage') return null
  const stage = run.stages[run.results.length]
  if (!stage) return null
  const objectives = [presentedPrimary(stage), ...stage.secondary]
  const marks = run.attempt.marks
  const primaryPassed = marks[stage.primary.id] === true
  const { wallet } = run
  const modifiers = stage.modifiers.map(m => ({ ...m, points: curseValue(wallet, m) }))
  const curses = modifiers.filter(modifier => modifier.kind === 'curse')
  const curseBonus = curses.reduce((sum, curse) => sum + curse.points, 0)
  let streak = run.results.at(-1)?.streak ?? 0
  const snowball = owns(wallet, 'Snowball')
  const objectiveScores = objectives.map(objective => {
    const stored = marks[objective.id]
    const stretch = objective.category === 'secondary' && objective.kind === 'stretch'
    const milestone = stretch && typeof stored === 'number' && Number.isInteger(stored) &&
      stored > 0 && stored <= objective.thresholds.length ? stored : undefined
    const mark = milestone ?? (stored === false || (!stretch && stored === true) ? stored : undefined)
    const passed = mark === true || milestone !== undefined
    if (snowball) streak = passed ? streak + 1 : 0
    const { base, bonuses, total } = objectiveScore(objective, wallet, streak, stretch ? milestone ?? 0 : undefined)
    const primaryBonus = objective.category === 'primary' ? curseBonus : 0
    if (primaryBonus) bonuses.push(...curses.map(curse => 'Curse +' + curse.points + ' pts'))
    return { objective, mark, passed, milestone, base, bonuses, earned: primaryPassed && passed ? total + primaryBonus : 0 }
  })
  const ready = objectiveScores.every(o => o.mark !== undefined)
  const outcomes = objectiveScores.map(({ objective, passed, earned, milestone }) =>
    ({ objective, passed, earned, ...(milestone !== undefined && { milestone }) }))
  const subtotal = outcomes.reduce((sum, o) => sum + o.earned, 0)
  const perfect = owns(wallet, 'Flawless Diamond') && outcomes.every(o => o.passed)
  const last = owns(wallet, 'Checkered Flag') && run.results.length === run.length - 1
  const stageBonuses = [
    ...(perfect ? ['Flawless Diamond'] : []),
    ...(last ? ['Checkered Flag'] : []),
  ]
  const stageBonus = stageBonuses.length * stageRelicPercent
  const score = subtotal * (100 + stageBonus) / 100
  const result: Result | null = ready
    ? { game: stage.game.name, attempts: run.attempt.number, outcomes, score,
        modifiers, streak, stageBonus }
    : null
  return { stage, objectives, result, score, streak, stageBonus, objectiveScores, curseBonus, primaryPassed, subtotal, stageBonuses,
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
  const wallet = owns(run.wallet, 'Money Tree')
    ? { ...run.wallet, gold: run.wallet.gold + 25 } : run.wallet
  return { ...run, wallet, results, remoteRerollUsed: undefined, wildcardOffers: undefined, phase: { kind: results.length === run.length ? 'finished' : 'chest' },
    attempt: { number: 1, marks: {} } }
}

export const retryValue = (run: Run) => owns(run.wallet, '1-Up Mushroom') ? 20 : 10
export const greedBonus = (run: Run) => run.phase.kind === 'finished' &&
  owns(run.wallet, 'Piggy Bank') ? run.wallet.gold / 4 : 0

export function totals(run: Run) {
  const stages = run.results.reduce((sum, result) => sum + result.score, 0)
  const bonus = run.results.length === run.stages.length ? run.retries * retryValue(run) : 0
  const subtotal = stages + bonus + greedBonus(run)
  const total = run.phase.kind === 'finished'
    ? Math.round(subtotal * rules(run.ascension).scorePercent / 100) : stages
  return { stages, bonus, total }
}
