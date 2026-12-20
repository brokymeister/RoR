import type { Game } from '../types/run'

const catalogs = import.meta.glob<string>('../../game-design/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
})

const gameRules = new Map<string, string>()
for (const [path, catalog] of Object.entries(catalogs)) {
  const name = path.slice(path.lastIndexOf('/') + 1, -3).toLowerCase()
  const rules = catalog.match(/^Game Rules:(.*)$/m)?.[1]?.trim()
  if (rules) gameRules.set(name, rules)
}

export function rulesForGame(game: Game) {
  const name = game.id === 'sts2' ? 'slaythespire2' : game.id.replaceAll('-', '')
  return gameRules.get(name)
}
