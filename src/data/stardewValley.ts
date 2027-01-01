import type { Game, Objective, ObjectiveDifficulty } from '../types/run'

const gameId = 'stardew-valley'

function primary(iconId: string, difficulty: ObjectiveDifficulty, description: string): Objective {
  return { id: `${gameId}-${iconId}`, iconId, gameId, category: 'primary', difficulty, description }
}

function secondary(iconId: string, difficulty: ObjectiveDifficulty, description: string): Objective {
  return { id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'normal', difficulty, description }
}

const modifiers: NonNullable<Game['modifiers']> = {
  blessing: [
    { id: 'stardew-valley-b1', iconId: 'b1', name: 'Gain 1 additional day to complete objectives.' },
  ],
  curse: [
    { id: 'stardew-valley-c1', iconId: 'c1', name: 'You must go to bed before 12:00 AM.' },
    { id: 'stardew-valley-c2', iconId: 'c2', name: 'You must check all 8 trash cans every day.' },
    { id: 'stardew-valley-c3', iconId: 'c3', name: 'You must play on the Standard Farm.' },
  ],
}

export const stardewValley: Game = {
  hasStretchObjectives: true,
  hasTimedObjectives: false,
  id: gameId,
  name: 'Stardew Valley',
  emblem: 'banner',
  color: '#E9B44C',
  normalObjectiveChances: { timed: 0, stretch: 10 },
  modifiers,
  sampleModifiers: {
    blessing: modifiers.blessing.map(({ name }) => name),
    curse: modifiers.curse.map(({ name }) => name),
  },
  objectives: [
    primary('pe1', 'easy', 'Give a “Liked” or better gift to 8 unique villagers.'),
    primary('pe2', 'easy', 'Reach Floor 15 of the Mines.'),
    primary('pe3', 'easy', 'Unlock 10 entries in your Fish collection.'),
    primary('pn1', 'normal', 'Give a “Liked” or better gift to 10 unique villagers.'),
    primary('pn2', 'normal', 'Reach Floor 20 of the Mines.'),
    primary('pn3', 'normal', 'Unlock 14 entries in your Fish collection.'),
    primary('ph1', 'hard', 'Give a “Liked” or better gift to 12 unique villagers.'),
    primary('ph2', 'hard', 'Reach Floor 25 of the Mines.'),
    primary('ph3', 'hard', 'Unlock 18 entries in your Fish collection.'),
    secondary('e1', 'easy', 'Collect at least 10 forageable items. (Excluding Sap)'),
    secondary('e2', 'easy', 'Catch a fish from the Ocean, River, and Mountain Lake in a single day.'),
    secondary('e3', 'easy', 'Chop at least 15 trees.'),
    secondary('n1', 'normal', 'Open at least 5 geodes.'),
    secondary('n2', 'normal', 'Catch at least 5 gold-quality fish.'),
    secondary('n3', 'normal', 'Plant and water at least 2 of each crop available at Pierre’s General Store.'),
    secondary('h1', 'hard', 'Purchase the first backpack upgrade.'),
    secondary('h2', 'hard', 'Donate 7 items to the Museum.'),
    secondary('h3', 'hard', 'Sell at least 20 unique items in one day.'),
    {
      id: 'stardew-valley-s1', iconId: 's1', gameId, category: 'secondary', kind: 'stretch',
      difficulty: 'normal', description: 'Earn at least X gold.',
      thresholds: [1000, 1500, 2000, 2500], milestoneUnit: { suffix: 'g' },
    },
  ],
}
