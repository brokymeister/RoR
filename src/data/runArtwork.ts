import { levels, rules } from './ascensions.ts'
import type { Item } from './items.ts'

export const setupIcons = {
  length: '/assets/icons/run%20length.webp',
  ascension: '/assets/icons/ascension.webp',
  multiplier: '/assets/icons/multiplier.webp',
  standard: '/assets/icons/standard.webp',
  stripped: '/assets/icons/stripped.png',
  gold: '/assets/icons/gold.png',
  retry: '/assets/icons/retry-token.png',
}

export function multiplierIcon(scorePercent: number) {
  return '/assets/icons/x' + scorePercent / 100 + '.png'
}

export const setupArtwork = [
  ...Object.values(setupIcons),
  ...levels.map(level => multiplierIcon(rules(level).scorePercent)),
]

const webpRelics = new Set(['Band-Aid', 'Pillow', 'Spare Parts', 'Catalogue'])

export function itemSprite(item: Item) {
  const filename = item.name.toLowerCase().replace(/[’']/g, '').replaceAll(' ', '-')
  const folder = item.kind === 'consumable' ? 'items' : 'relics'
  const extension = item.kind === 'relic' && webpRelics.has(item.name) ? '.webp' : '.png'
  return folder + '/' + filename + extension
}
