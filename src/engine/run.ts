import { rules, startingRetries, type Ascension } from '../data/ascensions.ts'
import { offerStarters, owns, curseScore, eraserPoints } from './relics.ts'
import type { Game, Modifier, Objective, ObjectiveBoost, ObjectiveMark, RunLength, Stage } from '../types/run'
import type { Wallet, Offer } from './shop'
import type { Item } from '../data/items'
import { generateStages } from './generation.ts'
import { presentedPrimary } from './blessings.ts'
import { queueStageModifiers } from './modifierDraw.ts'
import { createRunStats, recordModifiers, type RunStats } from './runStats.ts'

export const snowballPercent = 3
export function roundPointsUp(value: number) {
  const cents = value * 100
  return Math.ceil(cents - Math.abs(cents) * Number.EPSILON) / 100
}


export type Phase =
  | { kind: 'starter'; choices: Item[] }
  | { kind: 'stage' | 'chest' | 'finished' }
  | { kind: 'loot'; gold: number; relic?: Item; consumable?: Item; overflow: boolean }
  | { kind: 'shop'; stock: Offer[]; rerolls?: number; freeRerollUsed?: boolean }

export function stretchPoints(milestone: number) {
  return milestone * 20
}

export function basePoints(objective: Objective, milestone?: number) {
  return Math.max(naturalBasePoints(objective, milestone), objective.preservedPoints ?? 0)
}

function naturalBasePoints(objective: Objective, milestone?: number) {
  const options = primaryResultOptions(objective)
  if (options) {
    return options[(milestone ?? 1) - 1]?.points ?? 0
  }
  if (objective.category === 'secondary' && objective.kind === 'stretch') {
    return stretchPoints(milestone ?? objective.thresholds.length)
  }
  const base = { easy: 50, normal: 100, hard: 150 }[objective.difficulty]
  return objective.category === 'primary' ? base : base / 2
}

export function objectiveBoosts(objective: Objective): ObjectiveBoost[] {
  return objective.boosts ?? []
}

export function objectiveBoostBonuses(objective: Objective) {
  const counts = new Map<ObjectiveBoost, number>()
  for (const boost of objectiveBoosts(objective)) counts.set(boost, (counts.get(boost) ?? 0) + 1)
  return Array.from(counts, ([name, count]) => {
    const percent = (name === 'Small Dice' || String(name) === 'Dice' ? 50 : 100) * count
    const label = (count > 1 ? '(x' + count + ') ' : '') + '+' + percent + '%'
    return { name, label, percent }
  })
}

type ScoreBonus = { name: string; label: string }
type StageBonus = { name: string; percent: number }
const flawlessDiamond = { name: 'Master Round', percent: 15 }
const checkeredFlag = { name: 'Silver Bullet', percent: 10 }

function objectiveScore(objective: Objective, wallet?: Wallet, streak = 0, milestone?: number, curses: Modifier[] = []) {
  const base = naturalBasePoints(objective, milestone)
  const bonuses: ScoreBonus[] = []
  let flat = basePoints(objective, milestone)
  const preserved = flat - base
  if (preserved > 0) {
    const source = objective.category === 'secondary' && objective.blessing ? objective.blessing : 'Staircase'
    const count = objective.transmutations ?? 1
    bonuses.push({ name: source, label: (count > 1 ? '(x' + count + ') ' : '') + '+' + preserved + ' pts' })
  }
  const difficulty = objective.originalDifficulty ?? objective.difficulty
  const flatBonuses = [
    { relic: 'Black Belt', applies: difficulty === 'hard', amount: 10 },
    { relic: 'Textbook', applies: difficulty === 'normal', amount: 5 },
    { relic: 'Yoga Mat', applies: objective.category === 'secondary' && objective.kind === 'stretch', amount: 5 },
    { relic: 'Grindstone', applies: objective.rerolled, amount: eraserPoints },
  ]
  for (const { relic, applies, amount } of flatBonuses) {
    if (wallet && applies && owns(wallet, relic)) {
      flat += amount
      bonuses.push({ name: relic, label: '+' + amount + ' pts' })
    }
  }
  for (const curse of curses) {
    flat += curse.points
    bonuses.push({ name: 'Curse', label: '+' + curse.points + ' pts' })
  }
  const percentStart = bonuses.length
  let percent = 100
  for (const boost of objectiveBoostBonuses(objective)) {
    percent += boost.percent
    bonuses.push({ name: boost.name, label: boost.label })
  }
  if (streak) bonuses.push({ name: 'Snowball', label: '+' + streak * snowballPercent + '%' })
  return { base, bonuses, percentStart, preview: flat * percent / 100,
    total: flat * (percent + streak * snowballPercent) / 100 }
}

export function points(objective: Objective, wallet?: Wallet, streak = 0, milestone?: number) {
  return roundPointsUp(objectiveScore(objective, wallet, streak, milestone).total)
}

export function primaryResultOptions(objective: Objective) {
  return objective.category === 'primary' ? objective.placements ?? objective.matchResults : undefined
}

function objectiveMilestone(objective: Objective, mark: ObjectiveMark) {
  const count = objective.category === 'primary' ? primaryResultOptions(objective)?.length :
    objective.kind === 'stretch' ? objective.thresholds.length : undefined
  return count !== undefined && typeof mark === 'number' && Number.isInteger(mark) &&
    mark > 0 && mark <= count ? mark : undefined
}

type Attempt = {
  number: number
  marks: Record<string, ObjectiveMark>
}

interface Result {
  modifiers: Modifier[]
  streak: number
  stageBonuses: StageBonus[]
  game: string
  attempts: number
  outcomes: { objective: Objective; passed: boolean; earned: number; milestone?: number; bonuses: ScoreBonus[] }[]
  score: number
}

interface StageInterlude {
  chest?: { gold: number; relic?: string; consumable?: string; modifiers: { kind: Modifier['kind'] }[] }
  shop?: { purchases: { name: string; gold: number }[]; rerolls: number }
}

export interface Run {
  stats?: RunStats
  strippedMode?: boolean
  interludes?: Record<number, StageInterlude>
  discardedItems?: { stage: number; phase: 'stage' | 'chest' | 'shop'; attempt?: number; name: string }[]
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
  guaranteedEasyObjective?: boolean
  selectedGames: Game[]
  rerolledGameIds?: string[]
  retries: number
  ticketRetries: number
  attempt: Attempt
  results: Result[]
}

export function stageInterlude(run: Run) {
  run.interludes ??= {}
  return run.interludes[run.results.length] ??= {}
}

export function recordDiscard(run: Run, item: Item) {
  const kind = run.phase.kind
  const phase = kind === 'shop' ? 'shop' : kind === 'chest' || kind === 'loot' ? 'chest' : 'stage'
  const stage = run.results.length + (phase === 'stage' ? 1 : 0)
  const attempt = phase === 'stage' ? run.attempt.number : undefined
  run.discardedItems ??= []
  run.discardedItems.push({ stage, phase, name: item.name, ...(attempt !== undefined && { attempt }) })
}

export function createRun(pool: Game[], length: RunLength, random = Math.random, ascension: Ascension = 0,
  strippedMode = false) {
  const stages = generateStages(pool, length, random, ascension, strippedMode)
  const run = startRun(stages, ascension, strippedMode)
  run.selectedGames = [...new Map(pool.map(game => [game.id, game])).values()]
  if (!strippedMode) offerStarters(run, random)
  return run
}

export const startingGold = 50

export function startRun(stages: Stage[], ascension: Ascension = 0, strippedMode = false): Run {
  const length = stages.length
  if (length !== 3 && length !== 4 && length !== 5) throw new Error('Invalid run length')
  const wallet = { baseSlots: strippedMode ? 0 : rules(ascension).slots, gold: strippedMode ? 0 : startingGold,
    inventory: [], relics: [] }
  const selectedGames = [...new Map(stages.map(({ game }) => [game.id, game])).values()]
  return { stats: createRunStats(), usedItems: [], ascension, length, stages, selectedGames, phase: { kind: 'stage' }, wallet,
    ...(strippedMode && { strippedMode }),
    retries: startingRetries(length), ticketRetries: 0, attempt: { number: 1, marks: {} }, results: [] }
}

export function review(run: Run, { includeUnmarked = false } = {}) {
  if (run.phase.kind !== 'stage') return null
  const stage = run.stages[run.results.length]
  if (!stage) return null
  const objectives = [presentedPrimary(stage), ...stage.secondary]
  const marks = run.attempt.marks
  const options = primaryResultOptions(stage.primary)
  const storedPrimary = marks[stage.primary.id]
  const primaryMark = options
    ? objectiveMilestone(stage.primary, storedPrimary) ?? (includeUnmarked ? options.length : undefined)
    : storedPrimary
  const primaryPassed = options
    ? typeof primaryMark === 'number' && (stage.game.nonFailablePrimary || options[primaryMark - 1]?.tone !== 'lose')
    : primaryMark === true
  const { wallet } = run
  const secondaryPenalty = (!options || !stage.game.nonFailablePrimary) &&
    !stage.game.noPrimaryFailurePenalty && !primaryPassed && !owns(wallet, 'Valuable Junk')
    ? rules(run.ascension).secondaryPenaltyPercent : 0
  const bandAid = owns(wallet, 'Band-Aid')
  const scoredModifiers = stage.modifiers.map(modifier => {
    const curse = modifier.kind === 'curse' ? curseScore(wallet, modifier) : undefined
    return { modifier: { ...modifier, points: curse?.total ?? 0 }, curse, bonuses: curse?.bonuses ?? [] }
  })
  const modifiers = scoredModifiers.map(({ modifier }) => modifier)
  const curses = modifiers.filter(modifier => modifier.kind === 'curse')
  const curseBonus = curses.reduce((sum, curse) => sum + curse.points, 0)
  const snowball = owns(wallet, 'Snowball')
  let streak = snowball ? run.results.at(-1)?.streak ?? 0 : 0
  const objectiveScores = objectives.map(objective => {
    const primary = objective.category === 'primary'
    const stored = primary ? primaryMark : marks[objective.id]
    const stretch = !primary && objective.kind === 'stretch'
    const resultOptions = primaryResultOptions(objective)
    const milestone = objectiveMilestone(objective, stored)
    const mark = milestone ?? (!resultOptions && (stored === false || (!stretch && stored === true)) ? stored : undefined)
    const passed = primary ? primaryPassed : mark === true || milestone !== undefined
    const objectiveCurses = primary ? curses : []
    const stretchRange = !passed && stretch ? [1, objective.thresholds.length].map(level =>
      Math.ceil(objectiveScore(objective, wallet, 0, level).preview)) : undefined
    const rankedValues = resultOptions && resultOptions.length > 2 && mark === undefined
      ? resultOptions.map((option, index) => option.tone === 'lose' && !stage.game.nonFailablePrimary
        ? 0 : Math.ceil(objectiveScore(objective, wallet, 0, index + 1, objectiveCurses).preview))
      : undefined
    const cardRange = rankedValues ? [Math.min(...rankedValues), Math.max(...rankedValues)] : stretchRange
    if (snowball) streak = passed ? streak + 1 : 0
    const { base, bonuses, total, preview, percentStart } = objectiveScore(objective, wallet, streak, milestone, objectiveCurses)
    const failureBonus = bandAid && !passed && (mark !== undefined || includeUnmarked)
    const scoreBonuses: ScoreBonus[] = passed ? bonuses : []
    const penalty = passed && !primary ? secondaryPenalty : 0
    if (failureBonus) scoreBonuses.push({ name: 'Band-Aid', label: '+5 pts' })
    // Keep the live calculation separate from the flattened, persisted recap labels.
    const breakdown = {
      flat: passed ? bonuses.slice(0, percentStart).filter(b => b.name !== 'Curse') : scoreBonuses,
      curses: primary && passed ? scoredModifiers.flatMap(m => m.curse ? [m.curse] : []) : [],
      percentages: passed ? bonuses.slice(percentStart) : [],
      penalty,
    }
    if (penalty) scoreBonuses.push({ name: 'Primary objective penalty', label: `−${penalty}%` })
    const earned = passed ? total * (1 - penalty / 100) : failureBonus ? 5 : 0
    const recapBonuses = primary && passed
      ? [...scoreBonuses.filter(bonus => bonus.name !== 'Curse'), ...scoredModifiers.flatMap(entry => entry.bonuses)]
      : scoreBonuses
    return { objective, mark, passed, milestone, base, recapBonuses, stretchRange, cardRange, breakdown,
      bonuses: (failureBonus ? scoreBonuses : bonuses).map(bonus => bonus.name + ' ' + bonus.label),
      cardPoints: resultOptions && milestone !== undefined && !passed ? 0 : Math.ceil(preview),
      earned: roundPointsUp(earned) }
  })
  const ready = objectiveScores.every(o => o.mark !== undefined)
  const outcomes = objectiveScores.map(({ objective, passed, earned, milestone, recapBonuses }) =>
    ({ objective, passed, earned, bonuses: recapBonuses, ...(milestone !== undefined && { milestone }) }))
  const subtotal = roundPointsUp(outcomes.reduce((sum, o) => sum + o.earned, 0))
  const perfect = owns(wallet, flawlessDiamond.name) && outcomes.every(o => o.passed)
  const last = owns(wallet, checkeredFlag.name) && run.results.length === run.length - 1
  const stageBonuses = [
    ...(perfect ? [flawlessDiamond] : []),
    ...(last ? [checkeredFlag] : []),
  ]
  const stageBonusRows = stageBonuses.map(bonus => ({
    ...bonus, points: roundPointsUp(subtotal * bonus.percent / 100),
  }))
  const bonusPoints = stageBonusRows.reduce((sum, bonus) => sum + bonus.points, 0)
  const score = Math.round(roundPointsUp(subtotal + bonusPoints))
  const result: Result | null = ready || includeUnmarked
    ? { game: stage.game.name, attempts: run.attempt.number, outcomes, score,
        modifiers, streak, stageBonuses }
    : null
  return { stage, objectives, result, score, streak, objectiveScores, curseBonus, secondaryPenalty, primaryPassed, subtotal, stageBonuses,
    stageBonusRows, bonusPoints: roundPointsUp(bonusPoints), canRetry: remainingRetries(run) > 0 }
}

export function retry(run: Run): Run {
  const attempt = review(run)
  if (!attempt?.canRetry) return run
  const tokens = run.ticketRetries > 0
    ? { ticketRetries: run.ticketRetries - 1 }
    : { retries: run.retries - 1 }
  const stats = run.stats && { ...run.stats, objectiveEvents: [...run.stats.objectiveEvents] }
  for (const { objective, mark, passed } of attempt.objectiveScores) {
    if (mark !== undefined) stats?.objectiveEvents.push({ objective, result: passed ? 'completed' : 'failed' })
  }
  return { ...run, ...tokens,
    ...(stats && { stats }),
    guaranteedEasyObjective: run.guaranteedEasyObjective ||
      (owns(run.wallet, 'Regal Pillow') && attempt.objectiveScores.some(({ mark, passed }) => mark !== undefined && !passed)) || undefined,
    attempt: { number: run.attempt.number + 1, marks: {} } }
}

export function finalize(run: Run, random = Math.random): Run {
  const result = review(run, { includeUnmarked: true })?.result
  if (!result) return run
  const results = [...run.results, result]
  const wallet = owns(run.wallet, 'Ghor’s Tome')
    ? { ...run.wallet, gold: run.wallet.gold + 20 * result.outcomes.filter(outcome => outcome.passed).length }
    : run.wallet
  const kind = results.length === run.length ? 'finished' : run.strippedMode ? 'stage' : 'chest'
  let stages = run.stages
  let stats = run.stats
  if (kind === 'stage') {
    const next = run.stages[results.length]!
    const stage = { ...next, modifiers: [...next.modifiers] }
    const { blessingPercent, cursePercent, cursePercentPerFailure } = rules(run.ascension)
    const failures = result.outcomes.filter(outcome => !outcome.passed).length
    const blessing = random() < blessingPercent / 100
    const curse = random() < (cursePercent + failures * cursePercentPerFailure) / 100
    queueStageModifiers(stage, blessing, curse, random)
    if (stats) {
      stats = { ...stats, modifiers: { ...stats.modifiers } }
      recordModifiers(stats, stage.modifiers.slice(next.modifiers.length))
    }
    stages = run.stages.with(results.length, stage)
  }
  const guaranteedEasyObjective = kind === 'chest' &&
    (run.guaranteedEasyObjective || (owns(wallet, 'Regal Pillow') && result.outcomes.some(o => !o.passed)))
  return { ...run, ...(stats && { stats }), wallet, results, stages, remoteRerollUsed: undefined, wildcardOffers: undefined, phase: { kind },
    guaranteedEasyObjective: guaranteedEasyObjective || undefined,
    attempt: { number: 1, marks: {} } }
}

export const remainingRetries = (run: Run) => run.retries + run.ticketRetries
export const retryValue = (run: Run) => owns(run.wallet, 'Dio’s Best Friend') ? 20 : 10
export function totals(run: Run) {
  const stages = run.results.reduce((sum, result) => sum + result.score, 0)
  const bonus = run.results.length === run.stages.length ? remainingRetries(run) * retryValue(run) : 0
  const subtotal = stages + bonus
  const total = run.phase.kind === 'finished'
    ? Math.round(subtotal * rules(run.ascension).scorePercent / 100) : stages
  return { stages, bonus, total }
}
