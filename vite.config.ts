import { readdirSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig, normalizePath, type Plugin } from 'vite'

function publicGameAssets(): Plugin {
  const moduleId = 'virtual:public-game-assets'
  const resolvedId = '\0' + moduleId
  const artwork = /^[^/]+\/(?:(?:logo|icon|background|bg\d+)|(?:decks|difficulties|objectives|kings)\/[^/]+)\.(?:webp|png|jpe?g|avif|gif|svg)$/i
  let directory: string

  return {
    name: 'public-game-assets',
    configResolved(config) {
      directory = resolve(config.publicDir, 'assets/games')
    },
    resolveId(id) {
      if (id === moduleId) return resolvedId
    },
    load(id) {
      if (id !== resolvedId) return
      const files = readdirSync(directory, { recursive: true, withFileTypes: true })
        .filter(entry => entry.isFile())
        .map(entry => normalizePath(relative(directory, resolve(entry.parentPath, entry.name))))
        .filter(path => artwork.test(path))
        .sort()
      return `export default ${JSON.stringify(files.map(path => `/assets/games/${path}`))}`
    },
    configureServer(server) {
      server.watcher.add(directory)
      const refresh = (file: string) => {
        if (!artwork.test(normalizePath(relative(directory, file)))) return
        const manifest = server.moduleGraph.getModuleById(resolvedId)
        if (!manifest) return
        server.moduleGraph.invalidateModule(manifest)
        server.ws.send({ type: 'full-reload', path: '*' })
      }
      server.watcher.on('add', refresh).on('unlink', refresh)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [svelte(), publicGameAssets()],
})
