import type { Game, RunLength, Stage } from '../types/run'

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
    !active.some(current => current.id === o.id || current.description === o.description))
}

function draw<T>(pool: T[], count: number, random: () => number): T[] {
  if (pool.length < count) throw new Error('Insufficient eligible choices.')
  const remaining = [...pool]
  return Array.from({ length: count }, () => remaining.splice(Math.floor(random() * remaining.length), 1)[0]!)
}

export function generateStages(pool: Game[], length: RunLength, random = Math.random): Stage[] {
  const distinct = [...new Map(pool.map(game => [game.id, game])).values()]
  return draw(distinct, length, random).map(game => generateStage(game, random))
}

export function generateStage(game: Game, random = Math.random): Stage {
  const eligible = game.objectives.filter(item => item.gameId === game.id)
  return {
    game, modifiers: [],
    primary: draw(eligible.filter(item => item.category === 'primary'), 1, random)[0]!,
    secondary: draw(eligible.filter(item => item.category === 'secondary'), 2, random)
  }
}
