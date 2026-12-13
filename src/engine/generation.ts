import { rules, type Ascension } from '../data/ascensions.ts'
import type { Objective, Game, NormalObjectiveChances, RunLength, Stage } from '../types/run'
import { compatible } from './compatibility.ts'
import { presentedPrimary } from './blessings.ts'
import { primaryAdjustmentsFit } from './primaryAdjustments.ts'

export function replacements(stage: Stage, targetId: string) {
  const active = [stage.primary, ...stage.secondary]
  const target = active.find(o => o.id === targetId)
  if (!target) return []
  const eligible = unusedObjectives(stage, target.category, targetId)
  if (target.category !== 'primary' || !stage.modifiers.some(m => m.selectedVariant !== undefined)) return eligible
  const descriptions = new Set([presentedPrimary(stage).description])
  return eligible.filter(primary => {
    const { description } = presentedPrimary({ ...stage, primary })
    if (descriptions.has(description)) return false
    descriptions.add(description)
    return true
  })
}

export function unusedObjectives(stage: Stage, category: 'primary' | 'secondary', targetId?: string) {
  const active = [stage.primary, ...stage.secondary]
  const selectedVariant = stage.modifiers.find(m => m.selectedVariant)?.selectedVariant
  return stage.game.objectives.filter(o => o.gameId === stage.game.id &&
    o.category === category &&
    !(selectedVariant && o.compatibility?.excludesPrimaryVariant?.includes(selectedVariant)) &&
    !active.some(current => current.id === o.id || (o.family && current.family === o.family) || current.description === o.description) &&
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

export function drawObjective(pool: Objective[], level: Ascension, random = Math.random, chances?: NormalObjectiveChances) {
  const weights = rules(level).weights
  const tiers = (['easy', 'normal', 'hard'] as const).filter(t => pool.some(o => o.difficulty === t))
  const total = tiers.reduce((sum, t) => sum + weights[t], 0)
  const roll = random()
  let limit = 0
  const tier = tiers.find(t => {
    limit += weights[t]
    return roll < limit / total
  })
  return drawWithinDifficulty(pool.filter(o => o.difficulty === tier), random, chances)
}

export function drawWithinDifficulty(eligible: Objective[], random: () => number, chances?: NormalObjectiveChances) {
  if (chances && eligible[0]?.difficulty === 'normal' && eligible[0].category === 'secondary') {
    const roll = random() * 100
    const kind = roll < chances.timed ? 'timed' : roll < chances.timed + chances.stretch ? 'stretch' : 'normal'
    const matching = eligible.filter(o => o.category === 'secondary' && o.kind === kind)
    if (matching.length) return draw(matching, 1, random)[0]!
    const standard = eligible.filter(o => o.category === 'secondary' && o.kind === 'normal')
    if (standard.length) return draw(standard, 1, random)[0]!
  }
  return draw(eligible, 1, random)[0]!
}

export function generateStages(pool: Game[], length: RunLength, random = Math.random, level: Ascension = 0): Stage[] {
  const distinct = [...new Map(pool.map(game => [game.id, game])).values()]
  const selected = pool.length === 1 ? Array<Game>(length).fill(pool[0]!) : draw(distinct, length, random)
  return selected.map((game, index) => generateStage(game, random, level, index === length - 1))
}

export function generateStage(game: Game, random = Math.random, level: Ascension = 0, finalStage = false): Stage {
  const eligible = game.objectives.filter(o => o.gameId === game.id && o.category === 'primary')
  const stage: Stage = { game, modifiers: [], primary: drawObjective(eligible, level, random), secondary: [] }
  for (let i = 0; i < 2; i++) {
    stage.secondary.push(drawObjective(unusedObjectives(stage, 'secondary'), level, random, game.normalObjectiveChances))
  }
  const objectives = [stage.primary, ...stage.secondary]
  if (finalStage && rules(level).finalStageHard && objectives.every(o => o.difficulty !== 'hard')) {
    const choices = objectives.flatMap(target => replacements(stage, target.id)
      .filter(objective => objective.difficulty === 'hard')
      .map(objective => ({ target, objective })))
    const { target, objective } = draw(choices, 1, random)[0]!
    if (target.category === 'primary') stage.primary = objective
    else stage.secondary = stage.secondary.map(current => current.id === target.id ? objective : current)
  }
  return stage
}
