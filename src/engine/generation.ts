import { rules, type Ascension } from '../data/ascensions.ts'
import type { Objective, Game, RunLength, Stage } from '../types/run'

export function replacements(stage: Stage, targetId: string) {
  const active = [stage.primary, ...stage.secondary]
  const target = active.find(o => o.id === targetId)
  if (!target) return []
  return unusedObjectives(stage, target.category)
}

export function unusedObjectives(stage: Stage, category: 'primary' | 'secondary') {
  const active = [stage.primary, ...stage.secondary]
  return stage.game.objectives.filter(o => o.gameId === stage.game.id &&
    o.category === category &&
    !active.some(current => current.id === o.id || (o.family && current.family === o.family) || current.description === o.description))
}

export function draw<T>(pool: T[], count: number, random: () => number): T[] {
  if (pool.length < count) throw new Error('Insufficient eligible choices.')
  const remaining = [...pool]
  return Array.from({ length: count }, () => remaining.splice(Math.floor(random() * remaining.length), 1)[0]!)
}

export function drawObjective(pool: Objective[], level: Ascension, random = Math.random) {
  const weights = rules(level).weights
  const tiers = (['easy', 'normal', 'hard'] as const).filter(t => pool.some(o => o.difficulty === t))
  const total = tiers.reduce((sum, t) => sum + weights[t], 0)
  const roll = random()
  let limit = 0
  const tier = tiers.find(t => {
    limit += weights[t]
    return roll < limit / total
  })
  return draw(pool.filter(o => o.difficulty === tier), 1, random)[0]!
}

export function generateStages(pool: Game[], length: RunLength, random = Math.random, level: Ascension = 0): Stage[] {
  const distinct = [...new Map(pool.map(game => [game.id, game])).values()]
  return draw(distinct, length, random).map(game => generateStage(game, random, level))
}

export function generateStage(game: Game, random = Math.random, level: Ascension = 0): Stage {
  const eligible = game.objectives.filter(o => o.gameId === game.id && o.category === 'primary')
  const stage: Stage = { game, modifiers: [], primary: drawObjective(eligible, level, random), secondary: [] }
  for (let i = 0; i < 2; i++) {
    stage.secondary.push(drawObjective(unusedObjectives(stage, 'secondary'), level, random))
  }
  return stage
}
