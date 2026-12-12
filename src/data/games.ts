import type { Game, Objective } from '../types/run'

// Placeholder tiers share a family so a stage cannot draw two versions of one goal.
function sample(id: string, name: string, emblem: Game['emblem'], color: string,
  sampleModifiers: Game['sampleModifiers'], alternate: string, easyPrimary: string, easyWin: string,
  hardWin: string, hardAdvance: string, extras: Record<string, [string, string, string]>): Game {
  function tiers(key: string, easy: string, normal: string, hard: string, primary = false): Objective[] {
    const family = id + '-' + key
    const base = { gameId: id, family, ...(primary
      ? { category: 'primary' as const }
      : { category: 'secondary' as const, kind: 'normal' as const }) }
    return [
      { ...base, id: family + '-easy', difficulty: 'easy', description: easy },
      { ...base, id: family, difficulty: 'normal', description: normal, easier: easy },
      { ...base, id: family + '-hard', difficulty: 'hard', description: hard, easier: normal, easiest: easy }
    ]
  }
  return {
    id, name, emblem, color, sampleModifiers,
    objectives: [
      ...tiers('win', easyWin, 'Win a run.', hardWin, true),
      ...tiers('advance', easyPrimary, alternate, hardAdvance, true),
      ...Object.entries(extras).flatMap(([key, tasks]) => tiers(key, ...tasks))
    ]
  }
}

export const reserveGame = sample('reserve', 'Placeholder Arena', 'gem', '#ffd276',
  {
      blessing: ["Second Chance", "Quick Recovery", "Arena Favor", "Extra Shield", "Coin Rush"],
      curse: ["Skip the first upgrade.", "Skip the first chest.", "Skip the first shop.", "Skip the second upgrade.", "Skip the first heal."]
    }, 'Clear wave 6.', 'Clear wave 3.', 'Clear wave 8.',
    'Clear wave 10 without a revive.', 'Clear wave 9.', {
    coins: ['Collect 20 coins.', 'Collect 10 coins.', 'Collect 40 coins.'],
    combo: ['Reach a combo of 10.', 'Reach a combo of 5.', 'Reach a combo of 20.'],
    hits: ['Clear two waves without taking damage.', 'Clear one wave without taking damage.', 'Clear four waves without taking damage.'],
    upgrades: ['Buy three upgrades.', 'Buy one upgrade.', 'Buy five upgrades.']
  })

export const games = [
  sample('balatro', 'Balatro', 'cards', '#ff907a',
    {
      blessing: ["Lucky Shuffle", "Lucky Draw", "Foil Fortune", "Free Shuffle", "Joker Favor"],
      curse: ["No shop rerolls during Ante 1.", "Skip the first booster pack.", "Do not sell Jokers during Ante 1.", "No discards on the first blind.", "Skip the first voucher."]
    }, 'Clear Ante 6.', 'Clear Ante 3.', 'Clear Ante 7.',
    'Win without skipping a blind.', 'Clear Ante 7 without skipping a blind.', {
    jokers: ['Hold five Jokers at once.', 'Hold three Jokers at once.', 'Hold five Jokers by Ante 3.'],
    savings: ['Hold at least $25 at once.', 'Hold at least $15 at once.', 'Hold at least $50 at once.'],
    flush: ['Play a Flush in two different rounds.', 'Play a Flush.', 'Play a Flush in five different rounds.'],
    shop: ['Buy a voucher.', 'Buy a card from the shop.', 'Buy three vouchers.']
  }),
  sample('sts2', 'Slay the Spire 2', 'spire', '#78e4d7',
    {
      blessing: ["Second Wind", "Iron Will", "Restful Fire", "Potion Cache", "Card Trick"],
      curse: ["Skip the first card reward.", "Skip the first shop.", "Skip the first treasure chest.", "Do not rest at the first campfire.", "No potions in the first combat."]
    }, 'Clear Act 2.', 'Clear Act 1.', 'Reach the Act 3 boss.',
    'Win without resting.', 'Clear Act 2 without resting.', {
    potion: ['Use two potions in one combat.', 'Use a potion.', 'Use three potions in one combat.'],
    elite: ['Defeat two elites.', 'Defeat one elite.', 'Defeat four elites.'],
    deck: ['Upgrade three cards.', 'Upgrade one card.', 'Upgrade six cards.'],
    defense: ['Finish a combat without losing HP.', 'Finish a combat with at least half your HP.', 'Finish three combats without losing HP.']
  }),
  sample('tiny-rogues', 'Tiny Rogues', 'gem', '#c39aff',
    {
      blessing: ["Fortune’s Favor", "Heroic Spirit", "Gem Cache", "Hidden Stash", "Royal Favor"],
      curse: ["Skip all shops on the first floor.", "Skip the first potion.", "Skip the first chest.", "Do not change weapons on floor 1.", "Skip the first healing pickup."]
    }, 'Clear floor 8.', 'Clear floor 4.', 'Clear floor 9.',
    'Win without reviving.', 'Clear floor 10.', {
    weapons: ['Defeat two bosses with different weapons.', 'Use two weapons in one boss fight.', 'Defeat four bosses with different weapons.'],
    boss: ['Defeat a boss without taking damage.', 'Defeat a boss while taking at most one hit.', 'Defeat three bosses without taking damage.'],
    shop: ['Buy an item from a shop.', 'Visit a shop.', 'Buy four items from shops.'],
    gear: ['Equip three different weapons during the run.', 'Equip two different weapons during the run.', 'Equip six different weapons during the run.']
  }),
  sample('guildrun', 'Guildrun', 'banner', '#94e69a',
    {
      blessing: ['Guild Favor', 'Rallying Cry', 'Shared Supplies', 'Veteran’s Luck', 'Early Reinforcements'],
      curse: ['Skip the first upgrade.', 'Skip the first shop.', 'Pass on the first optional reward.', 'Skip the first heal.', 'Save your gold until the third battle.']
    }, 'Win eight battles.', 'Win four battles.', 'Reach the final battle.',
    'Win without losing an ally.', 'Win twelve battles.', {
    team: ['Recruit three allies.', 'Recruit one ally.', 'Recruit five allies.'],
    upgrades: ['Upgrade two different allies.', 'Upgrade an ally.', 'Upgrade four different allies.'],
    streak: ['Win three battles without losing an ally.', 'Win one battle without losing an ally.', 'Win six battles without losing an ally.'],
    savings: ['Hold 30 gold at once.', 'Hold 15 gold at once.', 'Hold 60 gold at once.']
  }),
  sample('risk-of-rain-2', 'Risk of Rain 2', 'rain', '#79caff',
    {
      blessing: ['Clear Skies', 'Lunar Gift', 'Supply Drop', 'Storm Shield', 'Lucky Landing'],
      curse: ['Skip the first chest you find.', 'Avoid shrines on stage 1.', 'No drones on stage 1.', 'Skip the first multishop.', 'No equipment on stage 1.']
    }, 'Clear four stages.', 'Clear two stages.', 'Reach the moon.',
    'Win without reviving.', 'Clear eight stages.', {
    drone: ['Repair three drones.', 'Repair one drone.', 'Repair six drones.'],
    printer: ['Use the same 3D printer five times.', 'Use a 3D printer once.', 'Use the same 3D printer ten times.'],
    shrine: ['Activate three different shrines.', 'Activate one shrine.', 'Activate six different shrines.'],
    stacks: ['Collect five copies of one item.', 'Collect three copies of one item.', 'Collect ten copies of one item.']
  }),
  sample('9kings', '9Kings', 'crown', '#ffd36b',
    {
      blessing: ['Royal Treasury', 'Bountiful Harvest', 'Castle Guard', 'Golden Decree', 'Crown Jewel'],
      curse: ['Skip the first shop.', 'No rerolls for three years.', 'Skip the first optional upgrade.', 'Do not sell cards for five years.', 'Skip the first optional expansion.']
    }, 'Survive 20 years.', 'Survive 10 years.', 'Survive 25 years.',
    'Win without taking castle damage.', 'Survive 30 years.', {
    royal: ['Upgrade your castle twice.', 'Upgrade your castle once.', 'Upgrade your castle three times.'],
    units: ['Field three different unit types.', 'Field two different unit types.', 'Field five different unit types.'],
    building: ['Build four different buildings.', 'Build two different buildings.', 'Build eight different buildings.'],
    defense: ['Win five battles without castle damage.', 'Win one battle without castle damage.', 'Win ten battles without castle damage.']
  })
]
