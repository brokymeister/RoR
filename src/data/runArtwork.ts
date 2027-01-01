import { levels, rules } from './ascensions.ts'
import type { Item } from './items.ts'

export const setupIcons = {
  length: '/assets/icons/run%20length.webp',
  ascension: '/assets/icons/ascension.webp',
  multiplier: '/assets/icons/multiplier.webp',
  standard: '/assets/icons/standard.webp',
  stripped: '/assets/icons/stripped.png',
  gold: '/assets/icons/gold.webp',
  retry: '/assets/icons/retry.webp',
}

export function multiplierIcon(scorePercent: number) {
  return '/assets/icons/x' + scorePercent / 100 + '.png'
}

export const setupArtwork = [
  ...Object.values(setupIcons),
  ...levels.map(level => multiplierIcon(rules(level).scorePercent)),
]

const relicSprites: Record<string, string> = {
  'Dio’s Best Friend': "relics/Dio's_Best_Friend.webp",
  'Ghor’s Tome': "relics/ghor's tome.webp",
  'Valuable Junk': 'relics/gold junk.webp',
  'Reroll Voucher': 'relics/reroll.webp',
  'Black Belt': 'relics/black belt.png',
  'Band-Aid': 'relics/band-aid.png',
  'Guardian Angel': 'relics/guardian angel.png',
  'Silver Bullet': 'relics/silver bullet.png',
  'White Flag': 'relics/white flag.png',
}

export function itemSprite(item: Item) {
  if (item.kind === 'consumable') {
    const name = item.name === 'Holy Water' ? item.name : item.name.toLowerCase()
    const png = item.name.endsWith(' Scroll') || item.name === 'Staircase' || item.name === 'Fairy in a Bottle'
    return 'items/' + name + (png ? '.png' : '.webp')
  }
  return relicSprites[item.name] ?? 'relics/' + item.name.toLowerCase() + '.webp'
}
