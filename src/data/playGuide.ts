import { items } from './items'
import { itemSprite } from './runArtwork'

const relic = items.find(item => item.name === 'Black Belt')!
const consumable = items.find(item => item.name === 'Dice')!

export const rewardGuide = [
  {
    name: 'Gold', icon: 'icons/gold.png',
    description: 'Earned from chests and can be spent in the Shop between stages.',
  },
  {
    name: 'Relics', icon: itemSprite(relic),
    description: 'Give passive bonuses that last for the remainder of your run.',
  },
  {
    name: 'Items', icon: itemSprite(consumable),
    description: 'Consumables that can reroll objectives, remove curses, and more.',
  },
  {
    name: 'Retry Tokens', icon: 'icons/retry-token.png',
    description: 'Restart a stage to try and complete more objectives.',
  },
  {
    name: 'Blessings', icon: 'icons/blessing.png',
    description: 'Gain game-specific advantages that make your next stage easier.',
  },
  {
    name: 'Curses', icon: 'icons/curse.png',
    description: 'Face game-specific restrictions that make your next stage harder.',
  },
]
