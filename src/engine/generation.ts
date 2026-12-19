import { rules, type Ascension } from '../data/ascensions.ts'
import type { Objective, Game, NormalObjectiveChances, RunLength, Stage } from '../types/run'
import { compatible } from './compatibility.ts'
import { presentedPrimary } from './blessings.ts'
import { primaryAdjustmentsFit } from './primaryAdjustments.ts'

function objectiveKey(objective: Objective) {
  return objective.gameId + ':' + objective.id
}

export function preferUnseenObjectives(stage: Pick<Stage, 'replacedObjectiveIds'>, eligible: Objective[]) {
  const seen = new Set(stage.replacedObjectiveIds)
  const unseen = eligible.filter(objective => !seen.has(objectiveKey(objective)))
  return unseen.length ? unseen : eligible
}

export function replaceObjective(stage: Stage, target: Objective, replacement: Objective) {
  stage.replacedObjectiveIds = [...new Set([...stage.replacedObjectiveIds ?? [], objectiveKey(target)])]
  if (target.category === 'primary') stage.primary = replacement
  else stage.secondary = stage.secondary.map(objective => objective.id === target.id ? replacement : objective)
}

export function replacements(stage: Stage, targetId: string, allowTargetFamily = false) {
  const active = [stage.primary, ...stage.secondary]
  const target = active.find(o => o.id === targetId)
  if (!target) return []
  const eligible = unusedObjectives(stage, target.category, targetId, allowTargetFamily)
  if (target.category !== 'primary') return eligible
  if (!stage.modifiers.some(m => m.selectedVariant !== undefined)) {
    if (!stage.modifiers.some(m => m.effect?.kind === 'replace-primary-text')) return eligible
    const current = presentedPrimary(stage).description
    return eligible.filter(primary => presentedPrimary({ ...stage, primary }).description !== current)
  }
  const descriptions = new Set([presentedPrimary(stage).description])
  return eligible.filter(primary => {
    const { description } = presentedPrimary({ ...stage, primary })
    if (descriptions.has(description)) return false
    descriptions.add(description)
    return true
  })
}

export function unusedObjectives(stage: Stage, category: 'primary' | 'secondary', targetId?: string, allowTargetFamily = false) {
  const active = [stage.primary, ...stage.secondary]
  const selectedVariant = stage.modifiers.find(m => m.selectedVariant)?.selectedVariant
  return stage.game.objectives.filter(o => o.gameId === stage.game.id &&
    o.category === category &&
    !(selectedVariant && o.compatibility?.excludesPrimaryVariant?.includes(selectedVariant)) &&
    !active.some(current => current.id === o.id || current.description === o.description ||
      (o.family && current.family === o.family && !(allowTargetFamily && current.id === targetId))) &&
    (o.category !== 'primary' || primaryAdjustmentsFit({ ...stage, primary: o })) &&
    compatible(o.category === 'primary' ? { ...stage, primary: o } : {
      ...stage,
      secondary: targetId === undefined ? [...stage.secondary, o] :
        stage.secondary.map(current => current.id === targetId ? o : current),
    }))
}

export function draw<T>(pool: T[], count: number, random: () => number): T[] {
  if (pool.length < count) throw new Error('Insufficient eligible choices.')
  const remaining = [...pool]
  return Array.from({ length: count }, () => remaining.splice(Math.floor(random() * remaining.length), 1)[0]!)
}

export type ObjectiveBias = Partial<Record<'easy' | 'stretch' | 'timed', boolean>>
type ObjectiveWeights = ReturnType<typeof rules>['weights']
export function strippedWeights(level: Ascension): ObjectiveWeights {
  return level < 2 ? { easy: 33, normal: 34, hard: 33 } : rules(level).weights
}

export function drawObjective(pool: Objective[], level: Ascension, random = Math.random, chances?: NormalObjectiveChances,
  bias?: ObjectiveBias, tierWeights = rules(level).weights) {
  const weights = { ...tierWeights }
  const tiers = (['easy', 'normal', 'hard'] as const).filter(t => pool.some(o => o.difficulty === t))
  const total = tiers.reduce((sum, t) => sum + weights[t], 0)
  if (bias?.easy && tiers.includes('easy') && tiers.includes('normal')) {
    const bonus = Math.min(total * 0.1, weights.normal)
    weights.easy += bonus
    weights.normal -= bonus
  }
  const roll = random()
  let limit = 0
  const tier = tiers.find(t => {
    limit += weights[t]
    return roll < limit / total
  })
  return drawWithinDifficulty(pool.filter(o => o.difficulty === tier), random, chances, bias)
}

export function drawWithinDifficulty(eligible: Objective[], random: () => number, chances?: NormalObjectiveChances, bias?: ObjectiveBias) {
  const normalSecondary = eligible[0]?.difficulty === 'normal' && eligible[0].category === 'secondary'
  if (normalSecondary && (chances || eligible.some(o => o.category === 'secondary' && o.kind !== 'normal'))) {
    const baseTimed = chances?.timed ?? 5
    const timed = baseTimed + (baseTimed > 0 && bias?.timed ? 10 : 0)
    const stretch = (chances?.stretch ?? 10) + (bias?.stretch ? 10 : 0)
    const roll = random() * 100
    const kind = roll < timed ? 'timed' : roll < timed + stretch ? 'stretch' : 'normal'
    const matching = eligible.filter(o => o.category === 'secondary' && o.kind === kind)
    if (matching.length) return draw(matching, 1, random)[0]!
    const standard = eligible.filter(o => o.category === 'secondary' && o.kind === 'normal')
    if (standard.length) return draw(standard, 1, random)[0]!
  }
  return draw(eligible, 1, random)[0]!
}

export function generateStages(pool: Game[], length: RunLength, random = Math.random, level: Ascension = 0,
  strippedMode = false): Stage[] {
  const distinct = [...new Map(pool.map(game => [game.id, game])).values()]
  if (!distinct.length) throw new Error('Select at least one game.')
  const selected: Game[] = []
  while (selected.length < length) {
    const count = Math.min(distinct.length, length - selected.length)
    selected.push(...(distinct.length === 1 ? distinct : draw(distinct, count, random)))
  }
  const weights = strippedMode ? strippedWeights(level) : undefined
  return selected.map((game, index) => generateStage(game, random, level, index === length - 1, undefined, undefined, weights))
}

export function generateStage(game: Game, random = Math.random, level: Ascension = 0, finalStage = false, bias?: ObjectiveBias,
  replacedObjectives?: { history?: string[]; active: Objective[] }, weights?: ObjectiveWeights): Stage {
  const eligible = game.objectives.filter(o => o.gameId === game.id && o.category === 'primary')
  const history = replacedObjectives
    ? [...new Set([...replacedObjectives.history ?? [], ...replacedObjectives.active.map(objectiveKey)])] : undefined
  const objectiveHistory = history ? { replacedObjectiveIds: history } : {}
  const primary = drawObjective(preferUnseenObjectives(objectiveHistory, eligible), level, random, undefined, bias, weights)
  const stage: Stage = { game, modifiers: [], primary, secondary: [], ...objectiveHistory }
  for (let i = 0; i < 2; i++) {
    const pool = preferUnseenObjectives(stage, unusedObjectives(stage, 'secondary'))
    stage.secondary.push(drawObjective(pool, level, random, game.normalObjectiveChances, bias, weights))
  }
  const objectives = [stage.primary, ...stage.secondary]
  if (finalStage && rules(level).finalStageHard && objectives.every(o => o.difficulty !== 'hard')) {
    const choices = objectives.flatMap(target => replacements(stage, target.id)
      .filter(objective => objective.difficulty === 'hard')
      .map(objective => ({ target, objective })))
    const preferred = new Set(preferUnseenObjectives(stage, choices.map(choice => choice.objective)))
    const { target, objective } = draw(choices.filter(choice => preferred.has(choice.objective)), 1, random)[0]!
    if (target.category === 'primary') stage.primary = objective
    else stage.secondary = stage.secondary.map(current => current.id === target.id ? objective : current)
  }
  return stage
}
