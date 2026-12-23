import { lstatSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig, normalizePath, type Plugin } from 'vite'

function publicGameAssets(): Plugin {
  const moduleId = 'virtual:public-game-assets'
  const resolvedId = '\0' + moduleId
  const artwork = /^[^/]+\/(?:(?:logo|icon|card|background|bg\d+)|(?:decks|difficulties|objectives|kings)\/[^/]+)\.(?:webp|png|jpe?g|avif|gif|svg|ico)$/i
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

function gameCatalogHeaders(): Plugin {
  const defaults = [
    'Timed objectives: Yes',
    'Stretch objectives: Yes',
    'Primary objective can fail: Yes',
    'Primary objective difficulties: Easy, Normal, Hard',
  ]
  return {
    name: 'game-catalog-headers',
    configureServer(server) {
      const directory = resolve(server.config.root, 'game-design')
      function initialize(file: string) {
        if (dirname(file) !== directory || !file.endsWith('.md') || !lstatSync(file, { throwIfNoEntry: false })?.isFile()) return
        const original = readFileSync(file, 'utf8')
        const bom = original.startsWith('\uFEFF') ? '\uFEFF' : ''
        const body = original.slice(bom.length)
        const newline = body.includes('\r\n') ? '\r\n' : '\n'
        const lines = body.split(/\r?\n/)
        const keys = defaults.map(line => line.split(':')[0] + ':')
        const flags = lines.filter(line => keys.some(key => line.startsWith(key)))
        if (keys.every(key => flags.some(line => line.startsWith(key)))) return
        const header = keys.map((key, i) => flags.find(line => line.startsWith(key)) ?? defaults[i])
        const rest = lines.filter(line => !flags.includes(line)).join(newline)
        writeFileSync(file, bom + header.join(newline) + newline + newline + rest)
      }
      for (const name of readdirSync(directory)) initialize(resolve(directory, name))
      server.watcher.on('add', file => initialize(resolve(file)))
    },
  }
}

export default defineConfig({
  plugins: [svelte(), publicGameAssets(), gameCatalogHeaders()],
})
