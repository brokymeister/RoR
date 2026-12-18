import type { Entry } from '../stores/saves'
import type { Game } from '../types/run'
import { primaryResultOptions } from './run.ts'

export type GameStats = { played: number; wins: number; losses: number }
export const gameSorts = ['alphabetical', 'catalog', 'most-played', 'highest-winrate'] as const
export type GameSort = typeof gameSorts[number]

export function summarizeGameStats(games: readonly Game[], history: readonly Entry[]) {
  const idsByName = new Map(games.map(game => [game.name, game.id]))
  const stats = new Map<string, GameStats>()
  for (const run of history) {
    for (const stage of run.results) {
      const primary = stage.outcomes.find(outcome => outcome.objective.category === 'primary')
      const id = primary?.objective.gameId || idsByName.get(stage.game)
      if (!id) continue

      const totals = stats.get(id) ?? { played: 0, wins: 0, losses: 0 }
      stats.set(id, totals)
      totals.played++
      if (!primary) continue

      const options = primaryResultOptions(primary.objective)
      const won = primary.passed && (!options ||
        (primary.milestone !== undefined && primary.milestone < options.length))
      if (won) totals.wins++
      else totals.losses++
    }
  }
  return stats
}

export function winRate(stats?: GameStats) {
  const decided = stats ? stats.wins + stats.losses : 0
  return stats && decided ? stats.wins / decided : undefined
}

export function sortGames(games: readonly Game[], stats: ReadonlyMap<string, GameStats>, sort: GameSort, reversed: boolean) {
  const sorted = [...games]
  if (sort !== 'catalog') {
    sorted.sort((a, b) => {
      const aStats = stats.get(a.id)
      const bStats = stats.get(b.id)
      if (sort === 'most-played') {
        const difference = (bStats?.played ?? 0) - (aStats?.played ?? 0)
        if (difference) return difference
      }
      if (sort === 'highest-winrate') {
        const difference = (winRate(bStats) ?? -1) - (winRate(aStats) ?? -1)
        if (difference) return difference
      }
      return a.name.localeCompare(b.name)
    })
  }
  return reversed ? sorted.reverse() : sorted
}
