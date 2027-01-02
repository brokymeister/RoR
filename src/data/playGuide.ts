import { items } from './items'
import { itemSprite } from './runArtwork'

const relic = items.find(item => item.name === 'Black Belt')!
const consumable = items.find(item => item.name === 'Small Dice')!

export const rewardGuide = [
  {
    name: 'Gold', icon: 'icons/gold.webp',
    description: 'Can be spent at the shop to buy items and relics.',
  },
  {
    name: 'Relics', icon: itemSprite(relic),
    description: 'Give passive bonuses to help you out throughout the run.',
  },
  {
    name: 'Items', icon: itemSprite(consumable),
    description: 'Consumables that can reroll objectives, remove curses, and more.',
  },
  {
    name: 'Retries', icon: 'icons/retry.webp',
    description: 'Restart a stage to try and complete more objectives.',
  },
  {
    name: 'Blessings', icon: 'icons/blessing.gif',
    description: 'Advantages that make your next stage easier.',
  },
  {
    name: 'Curses', icon: 'icons/curse.gif',
    description: 'Restrictions that make your next stage harder.',
  },
]
