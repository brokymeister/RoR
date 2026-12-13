export interface Item {
  name: string
  kind: 'consumable' | 'relic'
  price: number
  description: string
}

export const items: Item[] = [
  { name: 'Primary Scroll', kind: 'consumable', price: 75, description: "Reroll the primary objective." },
  { name: 'Secondary Scroll', kind: 'consumable', price: 50, description: "Reroll one secondary objective." },
  { name: 'Unstable Scroll', kind: 'consumable', price: 50, description: "Reroll a blessing or curse." },
  { name: 'Broken Compass', kind: 'consumable', price: 100, description: "Reroll a game; also reroll secondary objectives and curses/blessings." },
  { name: 'Wildcard', kind: 'consumable', price: 100, description: 'Replace an objective with your choice of up to three randomly rolled objectives of the same difficulty.' },
  { name: 'Transmutation Stone', kind: 'consumable', price: 125, description: "Lower an objective's difficulty without lowering its score reward." },
  { name: 'Holy Water', kind: 'consumable', price: 75, description: "Remove a curse." },
  { name: 'Holy Chalice', kind: 'consumable', price: 150, description: "Convert a curse into a random blessing." },
  { name: 'Lucky Clover', kind: 'consumable', price: 100, description: "Guarantee a blessing from the next chest." },
  { name: 'Devil’s Contract', kind: 'consumable', price: 50, description: "Generate a random curse that gives 2× its score reward." },
  { name: 'Bounty Contract', kind: 'consumable', price: 75, description: "Generate an additional secondary objective that gives 2× its score reward." },
  { name: 'Dice', kind: 'consumable', price: 75, description: "Increase the score reward of a secondary objective by 50%." },
  { name: 'Golden Dice', kind: 'consumable', price: 150, description: "Double the score reward of a secondary objective." },
  { name: 'Retry Ticket', kind: 'consumable', price: 150, description: "Grant an extra retry token that does not contribute to the unused-token score bonus." },
  { name: 'Mystery Box', kind: 'consumable', price: 75, description: "Receive a random item." },
  { name: 'Traveling Merchant’s Tote', kind: 'relic', price: 200, description: "Immediately receive one random item and get a 20% shop discount." },
  { name: 'Golden Tooth', kind: 'relic', price: 200, description: "Immediately receive 50 🪙 and receive 50 🪙 after each stage." },
  { name: 'Crown of Greed', kind: 'relic', price: 200, description: "Gain 0.5 score per unspent gold at the end of the run." },
  { name: 'Phoenix Feather', kind: 'relic', price: 200, description: "Gain one retry token; unused-token score increased by 100%." },
  { name: 'Angel’s Feather', kind: 'relic', price: 200, description: "+15% blessing probability." },
  { name: 'Devil’s Horn', kind: 'relic', price: 200, description: "+15% curse probability." },
  { name: 'Pristine Tiara', kind: 'relic', price: 200, description: "Perfectly clearing a stage grants 25% more stage score." },
  { name: 'Silver Trophy', kind: 'relic', price: 200, description: "Secondary objectives grant +10 score." },
  { name: 'Excalibur', kind: 'relic', price: 200, description: "Hard objectives grant +20 score." },
  { name: 'Hunting Bow', kind: 'relic', price: 200, description: "Generate one additional secondary objective per game." },
  { name: 'Backpack', kind: 'relic', price: 200, description: "+1 item slot." },
  { name: 'Snowball', kind: 'relic', price: 200, description: "Every consecutive objective completed gives 5% more score; resets upon any objective failure." },
  { name: 'King’s Scepter', kind: 'relic', price: 200, description: "The final game awards 25% more score." },
  { name: 'Scholar’s Lens', kind: 'relic', price: 200, description: "Rerolled objectives and curses grant 10% more score." },
  { name: 'Black Heart', kind: 'relic', price: 200, description: "Receive 50 🪙 whenever a curse is acquired." },
  { name: 'Evil Tome', kind: 'relic', price: 200, description: "Curses grant +20 score." },
]
