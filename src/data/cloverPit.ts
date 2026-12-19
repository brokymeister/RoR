import type { Game, Objective, ObjectiveDifficulty } from '../types/run'

const gameId = 'cloverpit'
const deadlines = { easy: 8, normal: 10, hard: 12 }
const deadlineAdjustment = { kind: 'adjust-primary-number', prefix: 'Complete Deadline ', min: 1 } as const

function secondary(iconId: string, difficulty: ObjectiveDifficulty, description: string,
  compatibility?: Objective['compatibility']): Objective {
  return { id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'normal', difficulty, description, compatibility }
}

function stretch(iconId: string, description: string, thresholds: number[], suffix?: string): Objective {
  return {
    id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'stretch',
    difficulty: 'normal', description, thresholds, milestoneUnit: { suffix },
  }
}

const modifiers: NonNullable<Game['modifiers']> = {
  blessing: [
    {
      id: `${gameId}-b1`, iconId: 'b1', name: 'Decrease the primary objective’s Deadline requirement by 1 level.',
      effect: { ...deadlineAdjustment, delta: -1 },
    },
    { id: `${gameId}-b2`, iconId: 'b2', name: 'You may restart the run once for free before reaching Deadline 3.' },
  ],
  curse: [
    {
      id: `${gameId}-c1`, iconId: 'c1', name: 'Increase the primary objective’s Deadline requirement by 1 level.',
      effect: { ...deadlineAdjustment, delta: 1 },
    },
    { id: `${gameId}-c2`, iconId: 'c2', name: 'You must select Fewer Spins at least once per Deadline.' },
    { id: `${gameId}-c3`, iconId: 'c3', name: 'You cannot spend coins to restock the Store.' },
    { id: `${gameId}-c4`, iconId: 'c4', name: 'You must skip the first Phone Call.' },
  ],
}

export const cloverPit: Game = {
  hasStretchObjectives: true,
  hasTimedObjectives: false,
  primaryDifficultyScale: { ...deadlineAdjustment, max: 20, label: 'Deadline', defaults: deadlines },
  id: gameId,
  name: 'CloverPit',
  emblem: 'cards',
  color: '#8CAA47',
  normalObjectiveChances: { timed: 0, stretch: 10 },
  modifiers,
  sampleModifiers: {
    blessing: modifiers.blessing.map(({ name }) => name),
    curse: modifiers.curse.map(({ name }) => name),
  },
  objectives: [
    ...(Object.keys(deadlines) as ObjectiveDifficulty[]).map((difficulty): Objective => ({
      id: `${gameId}-deadline-${difficulty}`, gameId, category: 'primary', difficulty,
      description: `Complete Deadline ${deadlines[difficulty]}.`,
    })),
    secondary('e1', 'easy', 'Score a Jackpot.'),
    secondary('e2', 'easy', 'Equip 3 Lucky Charms with Traits simultaneously.'),
    secondary('e3', 'easy', 'Equip 3 Lucky Charms that benefit the same symbol simultaneously.'),
    secondary('e4', 'easy', 'Equip 3 Lucky Charms that increase Luck simultaneously.'),
    secondary('e5', 'easy', 'Purchase at least 3 Lucky Charms that do not take space.'),
    secondary('n1', 'normal', 'Complete a Deadline with at least 2 rounds remaining.',
      { excludesObjectives: [`${gameId}-h2`] }),
    secondary('n2', 'normal', 'Roll 666 at least 2 times in a single Deadline.'),
    secondary('n3', 'normal', 'Reach at least 40% probability on a single symbol.'),
    secondary('n4', 'normal', 'Trigger at least 3 different Lucky Charms from a single spin.'),
    secondary('n5', 'normal', 'Activate at least 3 different Lucky Charms with a single Red Button press.'),
    secondary('h1', 'hard', 'Enter Sacred Mode.'),
    secondary('h2', 'hard', 'Skip an entire Deadline and open a Memory Pack.'),
    secondary('h3', 'hard', 'Obtain all 5 Cadaver Pieces without starting the run with any in your drawers.'),
    secondary('h4', 'hard', 'Score an Ultra Jackpot or better.'),
    secondary('h5', 'hard', 'Have at least 4 different symbol modifiers on the board simultaneously.'),
    stretch('s1', 'Increase a symbol’s value to X.', [30, 60, 120, 240]),
    stretch('s2', 'Earn at least X coins in a single round.',
      [100_000, 10_000_000, 1_000_000_000], ' coins'),
  ],
}
