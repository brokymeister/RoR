import assetPaths from 'virtual:public-game-assets'
import type { Game, Objective, ObjectiveDifficulty } from '../types/run'

// Vite discovers files on disk. The app indexes them by their public URL paths.
const artwork = new Map<string, string>()
for (const path of assetPaths) {
  const extensionStart = path.lastIndexOf('.')
  const key = path.slice(0, extensionStart)
  if (!artwork.has(key) || path.endsWith('.webp') || artwork.get(key)?.endsWith('.ico')) {
    artwork.set(key, path)
  }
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
  'clash-royale': 'clashroyale',
  'lethal-company': 'lethalcompany',
  'league-of-legends': 'leagueoflegends',
}

export function gameIcon(gameId: string, iconId?: string) {
  if (!iconId) return undefined
  return artwork.get(`${gameDirectory(gameId)}/objectives/${iconId}`)
}

export function difficultyIcon(gameId: string, difficulty: ObjectiveDifficulty) {
  return artwork.get(`${gameDirectory(gameId)}/difficulties/${difficulty}`)
}

export function objectiveArtwork(game: Game) {
  const directory = gameDirectory(game.id)
  const paths = [...artwork].flatMap(([key, path]) =>
    key.startsWith(directory + '/objectives/') || key.startsWith(directory + '/difficulties/') ? [path] : [])
  return [...paths, ...Object.values(primaryArtworkFor(game) ?? {})]
}

export function primaryArtworkFor(game: Game) {
  const decks = game.id === 'dungeons-and-degenerate-gamblers'
  if (!decks && game.id !== '9kings') return game.primaryArtwork
  const variants = new Set(game.objectives.flatMap(objective =>
    objective.category === 'primary' && objective.variant ? [objective.variant] : []))
  const folder = decks ? 'decks' : 'kings'
  return Object.fromEntries([...variants].flatMap(variant => {
    const filename = (decks ? variant.replaceAll('’', "'") : variant.replace(/^King of /, '')).toLowerCase()
    const url = artwork.get(`${gameDirectory(game.id)}/${folder}/${filename}`)
    return url ? [[variant, url]] : []
  }))
}

export function primaryImages(objective: Objective, artwork?: Record<string, string>): [string, string][] {
  if (objective.category !== 'primary' || !artwork) return []
  if (objective.gameId === 'dungeons-and-degenerate-gamblers') {
    const variant = objective.variant
    return variant && artwork[variant] ? [[variant, artwork[variant]]] : []
  }
  return Object.entries(artwork).filter(([label, src]) =>
    !src.endsWith('.gif') && objective.description.includes(label))
}

export function objectiveStatsIcon(objective: Objective, artwork?: Record<string, string>, entry?: Objective) {
  const icon = gameIcon(objective.gameId, entry?.iconId ?? objective.iconId)
  if (objective.category === 'secondary' || icon) return icon
  // A stage can show a difficulty badge before its character or deck.
  const variant = objective.variant ?? entry?.variant
  return (variant ? artwork?.[variant] : undefined)
    ?? primaryImages(objective, artwork).at(-1)?.[1]
    ?? (entry ? primaryImages(entry, artwork).at(-1)?.[1] : undefined)
    ?? primaryRequirementArtwork(objective)?.src
    ?? difficultyIcon(objective.gameId, objective.difficulty)
}

export function primaryRequirementArtwork(objective: Objective) {
  if (objective.category !== 'primary' || objective.gameId !== 'dungeons-and-degenerate-gamblers') return
  const label = objective.description.match(/ Deck on (.+) difficulty\.$/)?.[1]
  if (!label) return
  const filename = label.toLowerCase().replace(/!$/, '').replaceAll(' ', '-')
  const src = artwork.get(`${gameDirectory(objective.gameId)}/difficulties/${filename}`)
  if (src) return { label, src }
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
    card: artwork.get(`${directory}/card`),
    background: artwork.get(`${directory}/background`),
    backgrounds,
  }
}
