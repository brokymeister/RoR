import type { Entry } from '../stores/saves'
import type { Game, Objective } from '../types/run'
import { startingGold } from './run.ts'

type StageResult = Entry['results'][number]
type Outcome = StageResult['outcomes'][number]
type Count = { attempted: number; completed: number }
type ObjectiveRow = Count & { objective: Objective; rerolled: number }

export function stageGameId(stage: StageResult, catalog: readonly Game[]) {
  return stage.outcomes.find(o => o.objective.category === 'primary')?.objective.gameId ||
    catalog.find(game => game.name === stage.game)?.id
}

export function completion({ attempted, completed }: Count) {
  return attempted ? completed / attempted : undefined
}

export function outcomeCounts(outcomes: readonly Outcome[]) {
  return { attempted: outcomes.length, completed: outcomes.filter(o => o.passed).length }
}

const perfectStage = (stage: StageResult) =>
  stage.outcomes.length > 0 && stage.outcomes.every(o => o.passed)

export const perfectRun = (run: Entry) => run.results.every(perfectStage)

function scoreSummary(scores: number[]) {
  return {
    average: scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : undefined,
    highest: scores.reduce<number | undefined>((best, score) => Math.max(best ?? score, score), undefined),
  }
}

export function summarizeOverview(runs: Entry[], stages: StageResult[]) {
  return {
    scores: scoreSummary(runs.map(run => run.score.total)),
    highestLevel: scoreSummary(runs.map(run => run.ascension)).highest,
    completion: completion(outcomeCounts(stages.flatMap(stage => stage.outcomes))),
    perfectStages: stages.filter(perfectStage).length,
    perfectRuns: runs.filter(perfectRun).length,
    recent: [...runs].sort((a, b) => a.finished - b.finished).slice(-20),
  }
}

export function summarizeGames(catalog: readonly Game[], stages: StageResult[]) {
  const byGame = new Map<string, StageResult[]>()
  for (const stage of stages) {
    const id = stageGameId(stage, catalog)
    if (!id) continue
    const list = byGame.get(id)
    if (list) list.push(stage)
    else byGame.set(id, [stage])
  }
  return catalog.map(game => {
    const results = byGame.get(game.id) ?? []
    const outcomes = results.flatMap(stage => stage.outcomes)
    return {
      game, played: results.length, ...scoreSummary(results.map(stage => stage.score)),
      primary: completion(outcomeCounts(outcomes.filter(o => o.objective.category === 'primary'))),
      secondary: completion(outcomeCounts(outcomes.filter(o => o.objective.category === 'secondary'))),
    }
  })
}

export function objectiveType(objective: Objective) {
  if (objective.category === 'primary') return 'primary'
  return objective.kind === 'normal' ? 'secondary' : objective.kind
}

export function summarizeObjectives(runs: Entry[], gameId: string) {
  const rows = new Map<string, ObjectiveRow>()
  function count(objective: Objective, result: 'completed' | 'failed' | 'rerolled') {
    if (gameId && objective.gameId !== gameId) return
    const key = JSON.stringify([objective.gameId, objective.id, objective.difficulty])
    const row = rows.get(key) ?? { objective, attempted: 0, completed: 0, rerolled: 0 }
    rows.set(key, row)
    if (result === 'rerolled') row.rerolled++
    else {
      row.attempted++
      if (result === 'completed') row.completed++
    }
  }
  for (const run of runs) {
    for (const stage of run.results) {
      for (const { objective, passed } of stage.outcomes) count(objective, passed ? 'completed' : 'failed')
    }
    for (const { objective, result } of run.stats?.objectiveEvents ?? []) count(objective, result)
  }
  return [...rows.values()].sort((a, b) => b.attempted - a.attempted ||
    a.objective.description.localeCompare(b.objective.description))
}

export function groupCompletion(rows: Count[]) {
  return {
    attempted: rows.reduce((sum, row) => sum + row.attempted, 0),
    completed: rows.reduce((sum, row) => sum + row.completed, 0),
  }
}

function mostFrequent(names: string[]) {
  const counts = new Map<string, number>()
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1)
  return [...counts].sort(([a, x], [b, y]) => y - x || a.localeCompare(b))
}

function spent(run: Entry) {
  if (run.strippedMode) return 0
  if (run.stats) return run.stats.goldSpent
  const shops = Object.values(run.interludes ?? {}).flatMap(entry => entry.shop ? [entry.shop] : [])
  if (shops.length !== run.length - 1 || shops.some(shop => shop.rerolls !== 0)) return undefined
  return shops.flatMap(shop => shop.purchases).reduce((sum, purchase) => sum + purchase.gold, 0)
}

export function summarizeItems(runs: Entry[]) {
  const tracked = runs.flatMap(run => run.stats ? [run.stats] : [])
  const economy = runs.flatMap(run => {
    const cost = spent(run)
    return cost === undefined ? [] : [{ spent: cost, earned: run.strippedMode ? 0 : run.gold + cost - startingGold }]
  })
  return {
    tracked: tracked.length,
    economy: economy.length,
    relics: mostFrequent(tracked.flatMap(stats => stats.relics)),
    consumables: mostFrequent(runs.flatMap(run => run.usedItems.map(item => item.name))),
    earned: economy.length ? economy.reduce((sum, run) => sum + run.earned, 0) : undefined,
    spent: economy.length ? economy.reduce((sum, run) => sum + run.spent, 0) : undefined,
    chests: runs.reduce((sum, run) => sum + (run.strippedMode ? 0 : run.length - 1), 0),
    retries: runs.reduce((sum, run) => sum + run.results.reduce((n, stage) => n + stage.attempts - 1, 0), 0),
    blessings: tracked.length ? tracked.reduce((sum, run) => sum + run.modifiers.blessing, 0) : undefined,
    curses: tracked.length ? tracked.reduce((sum, run) => sum + run.modifiers.curse, 0) : undefined,
    rerolls: tracked.length ? tracked.reduce((sum, run) =>
      sum + run.objectiveEvents.filter(event => event.result === 'rerolled').length, 0) : undefined,
  }
}
