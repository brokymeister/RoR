import sharp from 'sharp'
import { existsSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../public/assets/', import.meta.url))
const dryRun = process.argv.includes('--dry-run')
const KiB = 1024

// Longest edge. Allow for the stage's 1.8x branding, CSS logo transforms,
// transparent padding, and the visible bounds used by PixelSprite.
function limit(path) {
  if (/^icons\/chest\./.test(path)) return 576
  if (/^icons\//.test(path)) return 128
  if (/^items\//.test(path)) return 160
  if (/^relics\//.test(path)) return 224
  if (!path.startsWith('games/')) return
  if (/\/logo\./.test(path)) return 896
  if (/\/icon\./.test(path)) return path.startsWith('games/riskofrain2/') ? 576 : 384
  if (/\/card\./.test(path)) return 80
  if (/\/(objectives|difficulties|characters|survivors|kings|stakes|decks|gungeoneers)\//.test(path)) return 224
}

async function optimize(path) {
  const source = join(root, path)
  const input = readFileSync(source)
  if (input.length < 8 * KiB) return
  const image = sharp(input)
  const meta = await image.metadata()
  // libvips can report APNG as a single frame.
  if (meta.pages > 1 || (meta.format === 'png' && input.includes('acTL'))) return
  const edge = limit(path)
  const resize = edge && Math.max(meta.width, meta.height) > edge
  const background = /(^rorbg|\/(background|bg\d+))\.png$/i.test(path)
  if (!edge && !background) return
  if (!resize && meta.format !== 'png') return
  const output = source.replace(/\.[^.]+$/, '.webp')
  if (source !== output && existsSync(output)) {
    console.warn('Skipped existing WebP sibling:', path)
    return
  }

  image.autoOrient()
  if (resize) {
    const pixelSprite = /^(items|relics|icons)\//.test(path)
    image.resize(edge, edge, {
      fit: 'inside', withoutEnlargement: true,
      kernel: pixelSprite ? sharp.kernel.nearest : sharp.kernel.lanczos3,
    })
  }
  const data = await image.webp({ lossless: true, effort: 5 }).toBuffer()
  const saved = input.length - data.length
  if (saved < Math.max(512, input.length * 0.05)) return
  const result = await sharp(data).metadata()
  if (meta.hasAlpha && !result.hasAlpha) {
    const { isOpaque } = await sharp(input).stats()
    if (!isOpaque) return
  }
  if (!dryRun) {
    // Stage the complete output beside its destination before replacing anything.
    const temp = output + '.tmp'
    writeFileSync(temp, data, { flag: 'wx' })
    renameSync(temp, output)
    if (output !== source) unlinkSync(source)
  }
  console.log(path, meta.width + 'x' + meta.height, '->', result.width + 'x' + result.height, '-' + Math.round(saved / KiB) + ' KiB')
  return saved
}

let count = 0
let total = 0
for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !/\.(png|webp|jpe?g)$/.test(entry.name)) continue
  const path = join(entry.parentPath, entry.name).slice(root.length).replaceAll('\\', '/')
  const saved = await optimize(path)
  if (saved) {
    count++
    total += saved
  }
}
console.log(dryRun ? 'Would optimize' : 'Optimized', count, 'files, saving', Math.round(total / KiB), 'KiB')
