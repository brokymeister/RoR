export interface Item {
  name: string
  kind: 'consumable' | 'relic'
  price: number
  description: string
}

export const items: Item[] = [
  { name: 'Primary Scroll', kind: 'consumable', price: 25, description: "Reroll the primary objective." },
  { name: 'Secondary Scroll', kind: 'consumable', price: 25, description: "Reroll a secondary objective." },
  { name: 'Cursed Scroll', kind: 'consumable', price: 25, description: "Reroll a blessing or curse." },
  { name: 'Chorus Fruit', kind: 'consumable', price: 50, description: 'Reroll the current game and all of its objectives.' },
  { name: 'Arcana Pack', kind: 'consumable', price: 50, description: 'Replace an objective with 1 of 3 choices.' },
  { name: 'Staircase', kind: 'consumable', price: 50, description: "Lower the difficulty of an objective without lowering its score." },
  { name: 'Purification Powder', kind: 'consumable', price: 75, description: "Remove a curse." },
  { name: 'Holy Water', kind: 'consumable', price: 100, description: "Convert a curse into a random blessing." },
  { name: 'Lucky Clover', kind: 'consumable', price: 50, description: "Generate a random blessing." },
  { name: 'Calling Bell', kind: 'consumable', price: 25, description: "Generate a random curse that gives 2x score." },
  { name: 'Double Tag', kind: 'consumable', price: 50, description: "Generate an additional secondary objective that gives 2x score." },
  { name: 'Small Dice', kind: 'consumable', price: 75, description: "Increase the score reward of a secondary objective by 50%." },
  { name: 'Large Dice', kind: 'consumable', price: 100, description: "Double the score reward of a secondary objective." },
  { name: 'Fairy in a Bottle', kind: 'consumable', price: 100, description: "Gain 1 retry." },
  { name: "Pandora's Box", kind: 'consumable', price: 125, description: "Fill your item slots with random items." },
  { name: 'Loyalty Card', kind: 'relic', price: 150, description: 'Gain a 20% discount in shops.' },
  { name: 'Utility Belt', kind: 'relic', price: 150, description: '+2 item slots.' },
  { name: 'Ghor’s Tome', kind: 'relic', price: 150, description: '+20 gold whenever you complete an objective.' },
  { name: 'Dio’s Best Friend', kind: 'relic', price: 150, description: 'Gain 1 retry. Unused retries are worth twice as many points.' },
  { name: 'Guardian Angel', kind: 'relic', price: 150, description: '+15% blessing probability.' },
  { name: 'Omamori', kind: 'relic', price: 150, description: '-15% curse probability.' },
  { name: 'Sixth Chamber', kind: 'relic', price: 150, description: '+20% curse and blessing probability.' },
  { name: 'Golden Idol', kind: 'relic', price: 150, description: '+50 gold whenever you reveal a curse.' },
  { name: 'Darkstone Periapt', kind: 'relic', price: 150, description: 'Curses give +10 score.' },
  { name: 'Gambling Chip', kind: 'relic', price: 150, description: 'Gain one free objective reroll each stage.' },
  { name: 'Master Round', kind: 'relic', price: 150, description: 'Perfect clearing a stage gives 15% more score.' },
  { name: 'Silver Bullet', kind: 'relic', price: 150, description: 'The final game gives 10% more score.' },
  { name: 'Black Belt', kind: 'relic', price: 150, description: 'Hard objectives give +10 score.' },
  { name: 'Textbook', kind: 'relic', price: 150, description: 'Normal objectives give +5 score.' },
  { name: 'White Flag', kind: 'relic', price: 150, description: 'Easy objectives are more common.' },
  { name: 'Yoga Mat', kind: 'relic', price: 150, description: 'Stretch objectives are more common and give +5 score.' },
  { name: 'Snowball', kind: 'relic', price: 150, description: 'Every consecutive objective completed gives 3% more score, resets on failed objective.' },
  { name: 'Grindstone', kind: 'relic', price: 150, description: 'Rerolled objectives and curses give +10 score.' },
  { name: 'Band-Aid', kind: 'relic', price: 150, description: 'Failed objectives give +5 score.' },
  { name: 'Regal Pillow', kind: 'relic', price: 150, description: 'Failing an objective guarantees an easy objective next stage.' },
  { name: 'Valuable Junk', kind: 'relic', price: 150, description: 'Secondary objectives give full score even if primary objective is failed.' },
  { name: 'Reroll Voucher', kind: 'relic', price: 150, description: 'Your first shop reroll each stage is free.' },
]
