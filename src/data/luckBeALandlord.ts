import type { Game, Objective, ObjectiveDifficulty } from '../types/run'

const gameId = 'luck-be-a-landlord'
const floors = { easy: 3, normal: 10, hard: 17 }
const floorAdjustment = { kind: 'adjust-primary-number', prefix: ' on Floor ', min: 1, max: 20 } as const

function secondary(iconId: string, difficulty: ObjectiveDifficulty, description: string): Objective {
  return { id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'normal', difficulty, description }
}

function stretch(iconId: string, description: string, thresholds: number[], suffix: string): Objective {
  return {
    id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'stretch',
    difficulty: 'normal', description, thresholds, milestoneUnit: { suffix },
  }
}

const modifiers: NonNullable<Game['modifiers']> = {
  blessing: [
    {
      id: `${gameId}-b1`, iconId: 'b1', name: 'Decrease the primary objective’s difficulty requirement by 1 Floor.',
      effect: { ...floorAdjustment, delta: -1 },
    },
    { id: `${gameId}-b2`, iconId: 'b2', name: 'You may restart the run once for free before Rent 3.' },
  ],
  curse: [
    {
      id: `${gameId}-c1`, iconId: 'c1', name: 'Increase the primary objective’s difficulty requirement by 1 Floor.',
      effect: { ...floorAdjustment, delta: 1 },
    },
    { id: `${gameId}-c2`, iconId: 'c2', name: 'You may not use Reroll Tokens.' },
    { id: `${gameId}-c3`, iconId: 'c3', name: 'You must take the first 3 Hexes offered to you.' },
  ],
}

export const luckBeALandlord: Game = {
  hasStretchObjectives: true,
  hasTimedObjectives: false,
  primaryDifficultyScale: { ...floorAdjustment, label: 'Floor', defaults: floors },
  id: gameId,
  name: 'Luck be a Landlord',
  emblem: 'crown',
  color: '#F4D35E',
  normalObjectiveChances: { timed: 0, stretch: 10 },
  modifiers,
  sampleModifiers: {
    blessing: modifiers.blessing.map(({ name }) => name),
    curse: modifiers.curse.map(({ name }) => name),
  },
  objectives: [
    ...(Object.keys(floors) as ObjectiveDifficulty[]).map((difficulty): Objective => ({
      id: `${gameId}-defeat-${difficulty}`, gameId, category: 'primary', difficulty,
      description: `Defeat the Landlord on Floor ${floors[difficulty]}.`,
    })),
    secondary('e1', 'easy', 'Finish the run with at least 10 common symbols.'),
    secondary('e2', 'easy', 'Finish the run with at least 5 animal symbols.'),
    secondary('e3', 'easy', 'Finish the run with at least 5 human symbols.'),
    secondary('e4', 'easy', 'Finish the run with at least 5 food symbols.'),
    secondary('e5', 'easy', 'Destroy at least 1 Gambler.'),
    secondary('n1', 'normal', 'Destroy at least 10 capsules.'),
    secondary('n2', 'normal', 'Destroy at least 4 Ore or Big Ore symbols.'),
    secondary('n3', 'normal', 'Fully transform a Coal or a Matryoshka Doll.'),
    secondary('n4', 'normal', 'Add at least 5 card suit symbols during the run.'),
    secondary('n5', 'normal', 'Add at least 6 beverage symbols during the run.'),
    secondary('h1', 'hard', 'Destroy at least 4 chest symbols (Lockbox, Safe, Treasure Chest, Mega Chest).'),
    secondary('h2', 'hard', 'Have at least 40 symbols in your deck simultaneously.'),
    secondary('h3', 'hard', 'Finish the run with at least 25 different symbols.'),
    secondary('h4', 'hard', 'Finish the run with no more than 3 Rare symbols.'),
    secondary('h5', 'hard', 'Finish the run with at least 3 different Hexes.'),
    stretch('s1', 'Destroy at least X symbols.', [20, 30, 40, 50], ' symbols'),
    stretch('s2', 'Earn at least X Coins from a single spin.', [100, 200, 300, 400], ' Coins'),
  ],
}
