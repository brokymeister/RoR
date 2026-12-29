import assetPaths from 'virtual:public-game-assets'

// Saved artwork paths and sprite bounds retain the original filename.
const files = new Set(assetPaths)
export function resolveArtwork(path: string) {
  if (!/\.(png|jpe?g)$/i.test(path)) return path
  const webp = path.replace(/\.[^.]+$/, '.webp')
  return files.has(webp.replaceAll('%20', ' ')) ? webp : path
}

export function assetUrl(path: string) {
  return path.startsWith('/assets/') ? import.meta.env.BASE_URL + resolveArtwork(path).slice(1) : path
}
