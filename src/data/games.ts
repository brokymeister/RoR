import type { Game, Objective } from '../types/run'

// Prototype content only. All tasks are independent and use the same placeholder tier.
function sample(id: string, name: string, emblem: Game['emblem'], color: string,
  sampleModifiers: Game['sampleModifiers'], alternate: string, easyPrimary: string, easyWin: string,
  extras: Record<string, [string, string]>): Game {
  const base = { gameId: id, difficulty: 'normal' } as const
  return {
    id, name, emblem, color, sampleModifiers,
    objectives: [
      { ...base, id: id + '-win', category: 'primary', description: 'Win a run.', easier: easyWin },
      { ...base, id: id + '-advance', category: 'primary', description: alternate, easier: easyPrimary },
      ...Object.entries(extras).map(([key, [description, easier]]): Objective => ({
        ...base, id: id + '-' + key, category: 'secondary', kind: 'normal', description, easier
      }))
    ]
  }
}

export const reserveGame = sample('reserve', 'Placeholder Arena', 'gem', '#ffd276',
  {
      blessing: ["Second Chance", "Quick Recovery", "Arena Favor", "Extra Shield", "Coin Rush"],
      curse: ["Skip the first upgrade.", "Skip the first chest.", "Skip the first shop.", "Skip the second upgrade.", "Skip the first heal."]
    }, 'Clear wave 6.', 'Clear wave 3.', 'Clear wave 8.', {
    coins: ['Collect 20 coins.', 'Collect 10 coins.'],
    combo: ['Reach a combo of 10.', 'Reach a combo of 5.'],
    hits: ['Clear two waves without taking damage.', 'Clear one wave without taking damage.'],
    upgrades: ['Buy three upgrades.', 'Buy one upgrade.']
  })

export const games = [
  sample('balatro', 'Balatro', 'cards', '#ff907a',
    {
      blessing: ["Lucky Shuffle", "Lucky Draw", "Foil Fortune", "Free Shuffle", "Joker Favor"],
      curse: ["No shop rerolls during Ante 1.", "Skip the first booster pack.", "Do not sell Jokers during Ante 1.", "No discards on the first blind.", "Skip the first voucher."]
    }, 'Clear Ante 6.', 'Clear Ante 3.', 'Clear Ante 7.', {
    jokers: ['Hold five Jokers at once.', 'Hold three Jokers at once.'],
    savings: ['Hold at least $25 at once.', 'Hold at least $15 at once.'],
    flush: ['Play a Flush in two different rounds.', 'Play a Flush.'],
    shop: ['Buy a voucher.', 'Buy a card from the shop.']
  }),
  sample('sts2', 'Slay the Spire 2', 'spire', '#78e4d7',
    {
      blessing: ["Second Wind", "Iron Will", "Restful Fire", "Potion Cache", "Card Trick"],
      curse: ["Skip the first card reward.", "Skip the first shop.", "Skip the first treasure chest.", "Do not rest at the first campfire.", "No potions in the first combat."]
    }, 'Clear Act 2.', 'Clear Act 1.', 'Reach the Act 3 boss.', {
    potion: ['Use two potions in one combat.', 'Use a potion.'],
    elite: ['Defeat two elites.', 'Defeat one elite.'],
    deck: ['Upgrade three cards.', 'Upgrade one card.'],
    defense: ['Finish a combat without losing HP.', 'Finish a combat with at least half your HP.']
  }),
  sample('tiny-rogues', 'Tiny Rogues', 'gem', '#c39aff',
    {
      blessing: ["Fortune’s Favor", "Heroic Spirit", "Gem Cache", "Hidden Stash", "Royal Favor"],
      curse: ["Skip all shops on the first floor.", "Skip the first potion.", "Skip the first chest.", "Do not change weapons on floor 1.", "Skip the first healing pickup."]
    }, 'Clear floor 8.', 'Clear floor 4.', 'Clear floor 9.', {
    weapons: ['Defeat two bosses with different weapons.', 'Use two weapons in one boss fight.'],
    boss: ['Defeat a boss without taking damage.', 'Defeat a boss while taking at most one hit.'],
    shop: ['Buy an item from a shop.', 'Visit a shop.'],
    gear: ['Equip three different weapons during the run.', 'Equip two different weapons during the run.']
  }),
  sample('guildrun', 'Guildrun', 'banner', '#94e69a',
    {
      blessing: ['Guild Favor', 'Rallying Cry', 'Shared Supplies', 'Veteran’s Luck', 'Early Reinforcements'],
      curse: ['Skip the first upgrade.', 'Skip the first shop.', 'Pass on the first optional reward.', 'Skip the first heal.', 'Save your gold until the third battle.']
    }, 'Win eight battles.', 'Win four battles.', 'Reach the final battle.', {
    team: ['Recruit three allies.', 'Recruit one ally.'],
    upgrades: ['Upgrade two different allies.', 'Upgrade an ally.'],
    streak: ['Win three battles without losing an ally.', 'Win one battle without losing an ally.'],
    savings: ['Hold 30 gold at once.', 'Hold 15 gold at once.']
  }),
  sample('risk-of-rain-2', 'Risk of Rain 2', 'rain', '#79caff',
    {
      blessing: ['Clear Skies', 'Lunar Gift', 'Supply Drop', 'Storm Shield', 'Lucky Landing'],
      curse: ['Skip the first chest you find.', 'Avoid shrines on stage 1.', 'No drones on stage 1.', 'Skip the first multishop.', 'No equipment on stage 1.']
    }, 'Clear four stages.', 'Clear two stages.', 'Reach the moon.', {
    drone: ['Repair three drones.', 'Repair one drone.'],
    printer: ['Use the same 3D printer five times.', 'Use a 3D printer once.'],
    shrine: ['Activate three different shrines.', 'Activate one shrine.'],
    stacks: ['Collect five copies of one item.', 'Collect three copies of one item.']
  }),
  sample('9kings', '9Kings', 'crown', '#ffd36b',
    {
      blessing: ['Royal Treasury', 'Bountiful Harvest', 'Castle Guard', 'Golden Decree', 'Crown Jewel'],
      curse: ['Skip the first shop.', 'No rerolls for three years.', 'Skip the first optional upgrade.', 'Do not sell cards for five years.', 'Skip the first optional expansion.']
    }, 'Survive 20 years.', 'Survive 10 years.', 'Survive 25 years.', {
    royal: ['Upgrade your castle twice.', 'Upgrade your castle once.'],
    units: ['Field three different unit types.', 'Field two different unit types.'],
    building: ['Build four different buildings.', 'Build two different buildings.'],
    defense: ['Win five battles without castle damage.', 'Win one battle without castle damage.']
  })
]
