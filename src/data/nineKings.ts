import type { Game, Objective, ObjectiveDifficulty } from '../types/run'

const gameId = '9kings'
const kings = ['Nothing', 'Spells', 'Greed', 'Blood', 'Nature', 'Nomads', 'Stone', 'Progress', 'Time']
const tiers = { easy: 'Squire', normal: 'Count', hard: 'King' } as const
const kingRanks = ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX']
const primaryTier = (tier: string) => tier + ' difficulty'
const difficultyOrder = [
  'Peasant', 'Squire', 'Knight', 'Lord', 'Baron', 'Count', 'Duke', 'Prince', 'King',
  ...kingRanks.map(rank => `King ${rank}`),
  ...kingRanks.map(rank => `King IX ${rank}`),
].map(primaryTier)
const primaryPrefix = ' on '
const primaryDescription = (variant: string, tier: string) =>
  `Beat year 33 as ${variant}${primaryPrefix}${tier} difficulty.`

function secondary(iconId: string, difficulty: ObjectiveDifficulty, description: string,
  compatibility?: Objective['compatibility']) {
  return { id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'normal', difficulty, description, compatibility } as const
}

function stretch(iconId: string, description: string, thresholds: number[], milestoneUnit: { prefix?: string; suffix?: string }): Objective {
  return {
    id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'stretch',
    difficulty: 'normal', description, thresholds, milestoneUnit,
  }
}

const modifiers: NonNullable<Game['modifiers']> = {
  blessing: [
    {
      id: '9kings-b1', iconId: 'b1', name: 'Decrease the primary objective’s difficulty requirement by 1 tier.',
      effect: { kind: 'adjust-primary-option', prefix: primaryPrefix, options: difficultyOrder, delta: -1 },
    },
    {
      id: '9kings-b2', iconId: 'b2', name: 'You may choose to play as any King.',
      effect: { kind: 'choose-primary-variant' },
    },
    { id: '9kings-b3', iconId: 'b3', name: 'You may restart the run once for free after viewing the opposing Kings.' },
  ],
  curse: [
    {
      id: '9kings-c1', iconId: 'c1', name: 'Increase the primary objective’s difficulty requirement by 1 tier.',
      effect: { kind: 'adjust-primary-option', prefix: primaryPrefix, options: difficultyOrder, delta: 1 },
    },
    {
      id: '9kings-c2', iconId: 'c2', name: 'You must leave at least 1 perk slot empty.',
      compatibility: { excludesObjectives: ['9kings-h4'] },
    },
    { id: '9kings-c3', iconId: 'c3', name: 'You may not use any rerolls.' },
    { id: '9kings-c4', iconId: 'c4', name: 'You must have at least 2 empty plots at all times.' },
  ],
}

export const nineKings: Game = {
  hasStretchObjectives: true,
  hasTimedObjectives: true,
  primaryDifficultyScale: { prefix: primaryPrefix, options: difficultyOrder, defaults: { easy: primaryTier(tiers.easy), normal: primaryTier(tiers.normal), hard: primaryTier(tiers.hard) } },
  id: gameId,
  name: '9Kings',
  emblem: 'crown',
  color: '#4E9D98',
  primaryVariantLabel: 'King',
  normalObjectiveChances: { timed: 5, stretch: 10 },
  modifiers,
  sampleModifiers: {
    blessing: modifiers.blessing.map(({ name }) => name),
    curse: modifiers.curse.map(({ name }) => name),
  },
  objectives: [
    ...(Object.keys(tiers) as ObjectiveDifficulty[]).flatMap(difficulty =>
      kings.map((king): Objective => {
        const variant = `King of ${king}`
        return {
          id: `${gameId}-year-33-${difficulty}-${king.toLowerCase()}`, gameId, category: 'primary',
          difficulty, variant, description: primaryDescription(variant, tiers[difficulty]),
        }
      })),
    secondary('e1', 'easy', 'Discard at least 5 cards into the Pit.'),
    secondary('e2', 'easy', 'Upgrade at least 4 plots to level 3 or higher.'),
    secondary('e3', 'easy', 'Surround one plot with 4 adjacent support Buildings.'),
    secondary('e4', 'easy', 'Apply the same Enchantment at least 4 times to a single plot.'),
    secondary('e5', 'easy', 'Use at least 8 tomes.'),
    secondary('n1', 'normal', 'Destroy at least 6 occupied plots.'),
    secondary('n2', 'normal', 'Have at least 4 copies of the same card on different plots.'),
    secondary('n3', 'normal', 'Fill all 9 original plots with different cards.'),
    secondary('n4', 'normal', 'Prevent your Prophet’s blessing from granting any benefits.'),
    secondary('n5', 'normal', 'Have cards from at least 5 different Kings in your Kingdom.'),
    secondary('h1', 'hard', 'Never place any Troops cards. (Excluding your base)',
      { excludesObjectives: ['9kings-e4', '9kings-s2', '9kings-s3'] }),
    secondary('h2', 'hard', 'Use only one plot to deal damage at any time. (Excluding your base)'),
    secondary('h3', 'hard', 'Win the run without losing a single life.'),
    secondary('h4', 'hard', 'Equip Lunatic as your only perk.'),
    secondary('h5', 'hard', 'Upgrade all 9 original plots to level 3 or higher.'),
    stretch('s1', 'Reach year X in Endless mode.', [40, 50, 60, 70], { prefix: 'Year ' }),
    stretch('s2', 'Have at least X units in a single plot.', [60, 80, 100, 120], { suffix: ' units' }),
    stretch('s3', 'Have at least X different Enchantments on a single plot.', [3, 5, 7, 9], { suffix: ' Enchantments' }),
    { ...secondary('t1', 'normal', 'Win the run within 30 minutes.'), kind: 'timed' },
  ],
}
