// Keep catalog and sprite lookup keys unchanged until the image is rendered.
export function assetUrl(path: string) {
  return path.startsWith('/assets/') ? import.meta.env.BASE_URL + path.slice(1) : path
}
