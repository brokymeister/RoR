const assets = import.meta.glob<string>([
  '/public/assets/games/*/{logo.png,icon.webp,background.jpeg}',
  '/public/assets/games/*/objectives/*',
], {
  eager: true,
  query: '?url',
  import: 'default',
})

const icons = new Map<string, string>()
for (const [path, url] of Object.entries(assets)) {
  const filenameStart = path.lastIndexOf('/') + 1
  const extensionStart = path.lastIndexOf('.')
  const key = extensionStart >= filenameStart ? path.slice(0, extensionStart) : path
  if (!icons.has(key) || path.endsWith('.webp')) icons.set(key, url)
}

export function gameIcon(gameId: string, iconId?: string) {
  if (!iconId) return undefined
  return icons.get(`/public/assets/games/${gameId}/objectives/${iconId}`)
}

export function gameAssets(gameId: string) {
  const directory = `/public/assets/games/${gameId}`
  return {
    logo: assets[`${directory}/logo.png`],
    icon: assets[`${directory}/icon.webp`],
    background: assets[`${directory}/background.jpeg`],
  }
}
