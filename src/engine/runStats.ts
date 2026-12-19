import type { Modifier, Objective } from '../types/run'
import type { Run } from './run'

export interface RunStats {
  relics: string[]
  goldSpent: number
  modifiers: Record<Modifier['kind'], number>
  objectiveEvents: { objective: Objective; result: 'completed' | 'failed' | 'rerolled' }[]
}

export function createRunStats(): RunStats {
  return { relics: [], goldSpent: 0, modifiers: { blessing: 0, curse: 0 }, objectiveEvents: [] }
}

export function recordObjectiveReroll(run: Run, objective: Objective) {
  run.stats?.objectiveEvents.push({ objective, result: 'rerolled' })
}

export function recordModifiers(stats: RunStats | undefined, modifiers: readonly Modifier[]) {
  if (!stats) return
  for (const { kind } of modifiers) stats.modifiers[kind]++
}
