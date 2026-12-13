const assetFiles = import.meta.glob<string>([
  '../../public/assets/games/*/{logo,icon,background}.{webp,png,jpg,jpeg,avif,gif,svg}',
  '../../public/assets/games/*/objectives/*',
], {
  eager: true,
  query: '?url',
  import: 'default',
})

// Vite discovers files on disk. The app indexes them by their public URL paths.
const assets = new Map(Object.entries(assetFiles).map(([path, url]) => [path.slice('../../public'.length), url]))
const artwork = new Map<string, string>()
for (const [path, url] of assets) {
  const filenameStart = path.lastIndexOf('/') + 1
  const extensionStart = path.lastIndexOf('.')
  const key = extensionStart >= filenameStart ? path.slice(0, extensionStart) : path
  if (!artwork.has(key) || path.endsWith('.webp')) artwork.set(key, url)
}

function gameDirectory(gameId: string) {
  return `/assets/games/${gameId === 'sts2' ? 'slaythespire2' : gameId}`
}

export function gameIcon(gameId: string, iconId?: string) {
  if (!iconId) return undefined
  return artwork.get(`${gameDirectory(gameId)}/objectives/${iconId}`)
}

export function gameAssets(gameId: string) {
  const directory = gameDirectory(gameId)
  return {
    logo: artwork.get(`${directory}/logo`),
    icon: artwork.get(`${directory}/icon`),
    background: artwork.get(`${directory}/background`),
  }
}
