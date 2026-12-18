import type { Game, Objective, ObjectiveDifficulty } from '../types/run'

const gameId = 'guildrun'
const tiers = { easy: 'A-tier', normal: 'S-tier', hard: 'SS-tier' } as const
const primaryPrefix = 'Beat Act 2 on '
const tierOptions = ['None', 'C-tier', 'B-tier', 'A-tier', 'S-tier', 'SS-tier', 'SSS-tier']

function secondary(iconId: string, difficulty: ObjectiveDifficulty, description: string): Objective {
  return { id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'normal', difficulty, description }
}

function stretch(iconId: string, description: string, thresholds: number[], suffix: string): Objective {
  return {
    id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'stretch',
    difficulty: 'normal', description, thresholds, milestoneUnit: { suffix },
  }
}

const soloCombatConflict = { excludesObjectives: ['guildrun-h3'] }
const modifiers: NonNullable<Game['modifiers']> = {
  blessing: [
    {
      id: 'guildrun-b1', iconId: 'b1', name: 'Decrease the primary objective’s difficulty requirement by 1 tier.',
      effect: { kind: 'adjust-primary-option', prefix: primaryPrefix, options: tierOptions, delta: -1 },
    },
    { id: 'guildrun-b2', iconId: 'b2', name: 'You may restart the run once for free before the first Challenge Combat.' },
  ],
  curse: [
    {
      id: 'guildrun-c1', iconId: 'c1', name: 'Increase the primary objective’s difficulty requirement by 1 tier.',
      effect: { kind: 'adjust-primary-option', prefix: primaryPrefix, options: tierOptions, delta: 1 },
    },
    {
      id: 'guildrun-c2', iconId: 'c2', name: 'Have at least 1 C-rank Hero in your party at all times.',
      compatibility: soloCombatConflict,
    },
    {
      id: 'guildrun-c3', iconId: 'c3', name: 'Keep your starting Hero in your party until the Act 2 Boss.',
      compatibility: soloCombatConflict,
    },
    { id: 'guildrun-c4', iconId: 'c4', name: 'You may only reroll once per shop.' },
    { id: 'guildrun-c5', iconId: 'c5', name: 'You may only select “Your Heroes gain +10% basic stats next combat.” as a campfire reward.' },
  ],
}

export const guildrun: Game = {
  hasStretchObjectives: true,
  hasTimedObjectives: false,
  primaryDifficultyScale: { prefix: primaryPrefix, options: tierOptions, defaults: tiers },
  id: gameId,
  name: 'Guildrun',
  emblem: 'banner',
  color: '#72c99b',
  primaryArtwork: Object.fromEntries(tierOptions.map(tier =>
    [`${primaryPrefix}${tier} difficulty`, `/assets/games/guildrun/difficulties/${tier.replace('-tier', '').toLowerCase()}.webp`])),
  normalObjectiveChances: { timed: 0, stretch: 10 },
  modifiers,
  sampleModifiers: {
    blessing: modifiers.blessing.map(({ name }) => name),
    curse: modifiers.curse.map(({ name }) => name),
  },
  objectives: [
    ...(Object.keys(tiers) as ObjectiveDifficulty[]).map((difficulty): Objective => ({
      id: `${gameId}-act-2-${difficulty}`, gameId, category: 'primary', difficulty,
      description: `${primaryPrefix}${tiers[difficulty]} difficulty.`,
    })),
    secondary('e1', 'easy', 'Win 3 consecutive battles without losing a Hero.'),
    secondary('e2', 'easy', 'Win a combat with three Heroes of the same class in your party.'),
    secondary('e3', 'easy', 'Win a combat after the Rift Storm activates.'),
    secondary('e4', 'easy', 'Win a combat with at least 3 ranged Heroes in your party.'),
    secondary('e5', 'easy', 'Beat Act 2 with at least 4 Heroes in your party.'),
    secondary('n1', 'normal', 'Win 3 combats in Endless mode.'),
    secondary('n2', 'normal', 'Beat Act 2 with 3 Heroes with Backup abilities in reserve.'),
    secondary('n3', 'normal', 'Beat Act 2 with at least 25 Stall triggers or 25 Rush triggered.'),
    secondary('n4', 'normal', 'Beat Act 2 with at least 14 relics.'),
    secondary('n5', 'normal', 'Have a Hero count as at least 3 classes simultaneously.'),
    secondary('h1', 'hard', 'Fight both Challenge Combats.'),
    secondary('h2', 'hard', 'Reach the Act 2 boss without ever using your Emergency Rewind.'),
    secondary('h3', 'hard', 'Win a combat in Act 2 with only 1 hero in your party.'),
    secondary('h4', 'hard', 'Win a combat in Act 2 with at least 2 Mystics in your party.'),
    secondary('h5', 'hard', 'Defeat the Act 2 Boss with no more than 1 item equipped on each Hero in your party.'),
    stretch('s1', 'Obtain at least X S-Rank heroes simultaneously.', [1, 2, 3, 4], ' S-Rank heroes'),
    stretch('s2', 'Complete at least X item and relic quests combined.', [3, 4, 5, 6], ' quests'),
  ],
}
