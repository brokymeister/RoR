export interface Item {
  name: string
  kind: 'consumable' | 'relic'
  price: number
  description: string
}

export const items: Item[] = [
  { name: 'Primary Scroll', kind: 'consumable', price: 25, description: "Reroll the primary objective." },
  { name: 'Secondary Scroll', kind: 'consumable', price: 25, description: "Reroll one secondary objective." },
  { name: 'Unstable Scroll', kind: 'consumable', price: 25, description: "Reroll a blessing or curse." },
  { name: 'Broken Compass', kind: 'consumable', price: 50, description: 'Reroll the game, objectives, and active modifiers. With one selected game, reroll that game’s objectives and modifiers.' },
  { name: 'Wildcard', kind: 'consumable', price: 50, description: 'Replace an objective with your choice of up to three randomly rolled objectives of any difficulty.' },
  { name: 'Transmutation Stone', kind: 'consumable', price: 50, description: "Lower an objective's difficulty without lowering its score reward." },
  { name: 'Holy Water', kind: 'consumable', price: 75, description: "Remove a curse." },
  { name: 'Holy Chalice', kind: 'consumable', price: 100, description: "Convert a curse into a random blessing." },
  { name: 'Lucky Clover', kind: 'consumable', price: 50, description: "Generate a random blessing." },
  { name: 'Devil’s Contract', kind: 'consumable', price: 25, description: "Generate a random curse that gives 2× its score reward." },
  { name: 'Bounty Contract', kind: 'consumable', price: 50, description: "Generate an additional secondary objective that gives 2× its score reward." },
  { name: 'Dice', kind: 'consumable', price: 75, description: "Increase the score reward of a secondary objective by 50%." },
  { name: 'Golden Dice', kind: 'consumable', price: 100, description: "Double the score reward of a secondary objective." },
  { name: 'Retry Ticket', kind: 'consumable', price: 100, description: "Gain an extra retry token that does not contribute to the unused-token score bonus." },
  { name: 'Mystery Box', kind: 'consumable', price: 50, description: "Receive a random consumable." },
  { name: 'Loyalty Card', kind: 'relic', price: 150, description: 'Gain a 20% discount in shops.' },
  { name: 'Utility Belt', kind: 'relic', price: 150, description: '+2 item slots.' },
  { name: 'Money Tree', kind: 'relic', price: 150, description: '+50 gold right now, +50 gold after each stage.' },
  { name: '1-Up Mushroom', kind: 'relic', price: 150, description: '+1 retry token, unused token score increased by 100%.' },
  { name: 'Angel’s Feather', kind: 'relic', price: 150, description: '+15% blessing probability.' },
  { name: 'Blessed Pendant', kind: 'relic', price: 150, description: '-15% curse probability.' },
  { name: 'Monkey’s Paw', kind: 'relic', price: 150, description: '+20% curse and blessing probability.' },
  { name: 'Blood Money', kind: 'relic', price: 150, description: '+100 gold whenever you reveal a curse.' },
  { name: 'Necronomicon', kind: 'relic', price: 150, description: 'Curses give +10 score.' },
  { name: 'Remote Control', kind: 'relic', price: 150, description: 'Gain one free objective reroll each stage.' },
  { name: 'Flawless Diamond', kind: 'relic', price: 150, description: 'Clearing all objectives in a stage gives 15% more score.' },
  { name: 'Checkered Flag', kind: 'relic', price: 150, description: 'The final stage gives 10% more score.' },
  { name: 'Black Belt', kind: 'relic', price: 150, description: 'Hard objectives give +10 score.' },
  { name: 'Textbook', kind: 'relic', price: 150, description: 'Normal objectives give +5 score.' },
  { name: 'Training Wheels', kind: 'relic', price: 150, description: 'Easy objectives are more common.' },
  { name: 'Yoga Mat', kind: 'relic', price: 150, description: 'Stretch objectives are more common and give +5 score.' },
  { name: 'Stopwatch', kind: 'relic', price: 150, description: 'Timed objectives are more common and give +5 score.' },
  { name: 'Snowball', kind: 'relic', price: 150, description: 'Every consecutive objective completed gives 3% more score, resets on failed objective.' },
  { name: 'Eraser', kind: 'relic', price: 150, description: 'Rerolled objectives and curses give +10 score.' },
  { name: 'Band-Aid', kind: 'relic', price: 150, description: 'Failed objectives give +5 score.' },
  { name: 'Pillow', kind: 'relic', price: 150, description: 'Failing an objective guarantees an easy objective next stage.' },
  { name: 'Spare Parts', kind: 'relic', price: 150, description: 'Completed secondary objectives give score even if the primary objective is failed.' },
  { name: 'Catalogue', kind: 'relic', price: 150, description: 'Your first shop reroll each stage is free.' },
]
