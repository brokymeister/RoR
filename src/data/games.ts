import { balatro } from './balatro.ts'
import { cloverPit } from './cloverPit.ts'
import { guildrun } from './guildrun.ts'
import { leagueOfLegends } from './leagueOfLegends.ts'
import { luckBeALandlord } from './luckBeALandlord.ts'
import { minecraft } from './minecraft.ts'
import { muck } from './muck.ts'
import { nineKings } from './nineKings.ts'
import { riskOfRain2 } from './riskOfRain2.ts'
import { slayTheSpire } from './slayTheSpire.ts'
import { slayTheSpire2 } from './slayTheSpire2.ts'
import { stardewValley } from './stardewValley.ts'
import { terraria } from './terraria.ts'
import { valorant } from './valorant.ts'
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

function placeholder(id: string, name: string, emblem: Game['emblem'], color: string): Game {
  return {
    id, name, emblem, color,
    hasStretchObjectives: false,
    hasTimedObjectives: false,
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

export const games = [
  balatro,
  slayTheSpire2,
  slayTheSpire,
  guildrun,
  tinyRogues,
  riskOfRain2,
  nineKings,
  luckBeALandlord,
  cloverPit,
  placeholder('dungeons-and-degenerate-gamblers', 'Dungeons & Degenerate Gamblers (D&DG)', 'cards', '#e17e89'),
  placeholder('bingle-bingle', 'Bingle Bingle', 'gem', '#e893cb'),
  placeholder('super-auto-pets', 'Super Auto Pets', 'banner', '#83dbdc'),
  minecraft,
  stardewValley,
  terraria,
  muck,
  leagueOfLegends,
  valorant,
]
