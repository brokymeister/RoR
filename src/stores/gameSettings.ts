import { primaryVariants } from '../engine/blessings.ts'
import type { Game } from '../types/run'

export type GameSettings = Record<string, string[]>
export const gameSettingsKey = 'ror.gameSettings'

export function readGameSettings(storage: Pick<Storage, 'getItem'>, games: Game[]): GameSettings {
  const saved: unknown = JSON.parse(storage.getItem(gameSettingsKey) ?? 'null')
  if (!saved || typeof saved !== 'object') return {}
  const settings: GameSettings = {}
  for (const game of games) {
    const disabled = (saved as Record<string, unknown>)[game.id]
    if (!Array.isArray(disabled)) continue
    const variants = primaryVariants(game)
    settings[game.id] = variants.filter(variant => disabled.includes(variant)).slice(0, Math.max(0, variants.length - 1))
  }
  return settings
}

export function applyGameSettings(game: Game, disabled: string[] = []): Game {
  if (!disabled.length) return game
  return {
    ...game,
    objectives: game.objectives.filter(objective =>
      objective.category !== 'primary' || !objective.variant || !disabled.includes(objective.variant)),
  }
}
