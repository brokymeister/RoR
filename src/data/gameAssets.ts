import assetPaths from 'virtual:public-game-assets'
import type { Game, ObjectiveDifficulty } from '../types/run'

// Vite discovers files on disk. The app indexes them by their public URL paths.
const artwork = new Map<string, string>()
for (const path of assetPaths) {
  const extensionStart = path.lastIndexOf('.')
  const key = path.slice(0, extensionStart)
  if (!artwork.has(key) || path.endsWith('.webp')) artwork.set(key, path)
}

function gameDirectory(gameId: string) {
  return `/assets/games/${gameFolders[gameId] ?? gameId}`
}

const gameFolders: Record<string, string> = {
  'dungeons-and-degenerate-gamblers': 'dungeons&degenerategamblers',
  'slay-the-spire': 'slaythespire',
  sts2: 'slaythespire2',
  'tiny-rogues': 'tinyrogues',
  'risk-of-rain-2': 'riskofrain2',
  'luck-be-a-landlord': 'luckbealandlord',
  'stardew-valley': 'stardewvalley',
  'league-of-legends': 'leagueoflegends',
}

export function gameIcon(gameId: string, iconId?: string) {
  if (!iconId) return undefined
  return artwork.get(`${gameDirectory(gameId)}/objectives/${iconId}`)
}

export function difficultyIcon(gameId: string, difficulty: ObjectiveDifficulty) {
  return artwork.get(`${gameDirectory(gameId)}/difficulties/${difficulty}`)
}

export function primaryArtworkFor(game: Game) {
  if (game.id !== '9kings') return game.primaryArtwork
  const kings = new Set(game.objectives.flatMap(objective =>
    objective.category === 'primary' && objective.variant ? [objective.variant] : []))
  return Object.fromEntries([...kings].flatMap(king => {
    const filename = king.replace(/^King of /, '').toLowerCase()
    const url = artwork.get(`${gameDirectory(game.id)}/kings/${filename}`)
    return url ? [[king, url]] : []
  }))
}

export function gameAssets(gameId: string) {
  const directory = gameDirectory(gameId)
  const prefix = `${directory}/bg`
  const backgrounds = [...artwork].flatMap(([path, url]) => {
    const suffix = path.slice(prefix.length)
    return path.startsWith(prefix) && /^\d+$/.test(suffix) ? [{ number: Number(suffix), url }] : []
  }).sort((a, b) => a.number - b.number).map(({ url }) => url)
  return {
    logo: artwork.get(`${directory}/logo`),
    icon: artwork.get(`${directory}/icon`),
    background: artwork.get(`${directory}/background`),
    backgrounds,
  }
}
