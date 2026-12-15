import { balatro } from './balatro.ts'
import { guildrun } from './guildrun.ts'
import { riskOfRain2 } from './riskOfRain2.ts'
import { slayTheSpire2 } from './slayTheSpire2.ts'
import { tinyRogues } from './tinyRogues.ts'
import type { Game, Objective } from '../types/run'

// Placeholder tiers share a family so a stage cannot draw two versions of one goal.
function tiers(gameId: string, key: string, easy: string, normal: string, hard: string, primary = false): Objective[] {
  const family = gameId + '-' + key
  const base = { gameId, family, ...(primary
    ? { category: 'primary' as const }
    : { category: 'secondary' as const, kind: 'normal' as const }) }
  return [
    { ...base, id: family + '-easy', difficulty: 'easy', description: easy },
    { ...base, id: family, difficulty: 'normal', description: normal, easier: easy },
    { ...base, id: family + '-hard', difficulty: 'hard', description: hard, easier: normal, easiest: easy }
  ]
}

function sample(id: string, name: string, emblem: Game['emblem'], color: string,
  sampleModifiers: Game['sampleModifiers'], alternate: string, easyPrimary: string, easyWin: string,
  hardWin: string, hardAdvance: string, extras: Record<string, [string, string, string]>): Game {
  return {
    id, name, emblem, color, sampleModifiers,
    objectives: [
      ...tiers(id, 'win', easyWin, 'Win a run.', hardWin, true),
      ...tiers(id, 'advance', easyPrimary, alternate, hardAdvance, true),
      ...Object.entries(extras).flatMap(([key, tasks]) => tiers(id, key, ...tasks))
    ]
  }
}

function placeholder(id: string, name: string, emblem: Game['emblem'], color: string): Game {
  return {
    id, name, emblem, color,
    sampleModifiers: {
      blessing: [
        'You may take one practice attempt before starting the challenge.',
        'You may use a guide while playing.',
        'You may start from an existing save if the game supports it.',
        'You may adjust your target once before recording any results.',
        'You may pause to plan your approach.',
      ],
      curse: [
        'Choose your target before opening the game.',
        'Do not look up a walkthrough during the challenge.',
        'Stick to your first choice of approach for the opening five minutes.',
        'Write down your plan before starting.',
        'Play the first five minutes without changing gameplay settings.',
      ],
    },
    objectives: [
      ...tiers(id, 'milestone', 'Choose and reach an early milestone.', 'Choose and reach a midgame milestone.',
        'Choose and reach a late-game milestone.', true),
      ...tiers(id, 'targets', 'Meet one target you set before playing.', 'Meet two targets you set before playing.',
        'Meet three targets you set before playing.', true),
      ...tiers(id, 'techniques', 'Try one unfamiliar tactic.', 'Try two unfamiliar tactics.', 'Try three unfamiliar tactics.'),
      ...tiers(id, 'timing', 'Play for 10 minutes.', 'Play for 20 minutes.', 'Play for 30 minutes.'),
      ...tiers(id, 'optional', 'Complete one optional challenge.', 'Complete two optional challenges.',
        'Complete three optional challenges.'),
      ...tiers(id, 'progress', 'Record one progress checkpoint.', 'Record two progress checkpoints.',
        'Record three progress checkpoints.'),
    ],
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
  balatro,
  slayTheSpire2,
  tinyRogues,
  guildrun,
  riskOfRain2,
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
  }),
  placeholder('minecraft', 'Minecraft', 'gem', '#83cf73'),
  placeholder('stardew-valley', 'Stardew Valley', 'banner', '#f1b36d'),
  placeholder('cloverpit', 'CloverPit', 'cards', '#a1d663'),
  placeholder('luck-be-a-landlord', 'Luck be a Landlord', 'crown', '#efcb6d'),
  placeholder('dungeons-and-degenerate-gamblers', 'Dungeons & Degenerate Gamblers (D&DG)', 'cards', '#e17e89'),
  placeholder('bingle-bingle', 'Bingle Bingle', 'gem', '#e893cb'),
  placeholder('muck', 'Muck', 'gem', '#aed477'),
  placeholder('super-auto-pets', 'Super Auto Pets', 'banner', '#83dbdc'),
  placeholder('terraria', 'Terraria', 'gem', '#8ebaf5'),
  placeholder('slay-the-spire', 'Slay the Spire', 'spire', '#e8a476'),
]
