import type { Game, Objective, ObjectiveDifficulty } from '../types/run'

const gameId = 'minecraft'

function primary(iconId: string, difficulty: ObjectiveDifficulty, description: string): Objective {
  return { id: `${gameId}-${iconId}`, iconId, gameId, category: 'primary', difficulty, description }
}

function secondary(iconId: string, difficulty: ObjectiveDifficulty, description: string): Objective {
  return { id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'normal', difficulty, description }
}

function stretch(iconId: string, description: string, thresholds: number[],
  milestoneUnit: { prefix?: string; suffix?: string }): Objective {
  return {
    id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'stretch',
    difficulty: 'normal', description, thresholds, milestoneUnit,
  }
}

const modifiers: NonNullable<Game['modifiers']> = {
  blessing: [
    { id: 'minecraft-b1', iconId: 'b1', name: 'Start the run with 1 Totem of Undying.' },
    { id: 'minecraft-b2', iconId: 'b2', name: 'You may enable the Bonus Chest when creating your world.' },
  ],
  curse: [
    { id: 'minecraft-c1', iconId: 'c1', name: 'Reduce your maximum health by 1 Heart.' },
    { id: 'minecraft-c2', iconId: 'c2', name: 'You cannot use a shield.' },
    { id: 'minecraft-c3', iconId: 'c3', name: 'You cannot sleep in a bed.' },
    { id: 'minecraft-c4', iconId: 'c4', name: 'You cannot loot naturally generated chests.' },
    { id: 'minecraft-c5', iconId: 'c5', name: 'You cannot equip more than 2 pieces of armor at once.' },
    { id: 'minecraft-c6', iconId: 'c6', name: 'You cannot eat meat.' },
    { id: 'minecraft-c7', iconId: 'c7', name: 'You must play in third-person perspective.' },
    { id: 'minecraft-c8', iconId: 'c8', name: 'You must keep your FOV set to 30.' },
  ],
}

export const minecraft: Game = {
  hasStretchObjectives: true,
  hasTimedObjectives: true,
  id: gameId,
  name: 'Minecraft',
  emblem: 'gem',
  color: '#1B6535',
  normalObjectiveChances: { timed: 5, stretch: 10 },
  modifiers,
  sampleModifiers: {
    blessing: modifiers.blessing.map(({ name }) => name),
    curse: modifiers.curse.map(({ name }) => name),
  },
  objectives: [
    primary('pe1', 'easy', 'Craft a Cake.'),
    primary('pe2', 'easy', 'Plant 7 different types of crops.'),
    primary('pn1', 'normal', 'Discover 5 different types of naturally generated structures.'),
    primary('pn2', 'normal', 'Create an Iron Golem.'),
    primary('ph1', 'hard', 'Enter the Nether.'),
    primary('ph2', 'hard', 'Obtain a Diamond.'),
    secondary('e1', 'easy', 'Collect a Honey Bottle without angering any Bees.'),
    secondary('e2', 'easy', 'Tame and ride a Horse or Donkey.'),
    secondary('e3', 'easy', 'Sign a Book and Quill.'),
    secondary('e4', 'easy', 'Obtain a treasure item from fishing.'),
    secondary('e5', 'easy', 'Level up a Villager to Apprentice.'),
    secondary('n1', 'normal', 'Obtain a Water Bucket, Lava Bucket, and Milk Bucket.'),
    secondary('n2', 'normal', 'Obtain at least 10 different types of food.'),
    secondary('n3', 'normal', 'Breed 5 different mob types.'),
    secondary('n4', 'normal', 'Kill a hostile mob with a bow.'),
    secondary('n5', 'normal', 'Obtain an Emerald.'),
    secondary('h1', 'hard', 'Obtain a music disc.'),
    secondary('h2', 'hard', 'Craft a Golden Apple.'),
    secondary('h3', 'hard', 'Save yourself from a fall of at least 50 blocks using a Water Bucket.'),
    secondary('h4', 'hard', 'Break a spawner.'),
    secondary('h5', 'hard', 'Obtain at least 6 different minerals from ores.'),
    stretch('s1', 'Reach XP level X.', [5, 10, 15, 20], { prefix: 'Level ' }),
    stretch('s2', 'Obtain at least X unique dye colors.', [8, 10, 12, 14], { suffix: ' colors' }),
    stretch('s3', 'Obtain at least X unique wood types.', [5, 6, 7, 8], { suffix: ' types' }),
    {
      id: 'minecraft-t1', iconId: 't1', gameId, category: 'secondary', kind: 'timed', difficulty: 'normal',
      description: 'Finish the primary objective within 20 minutes.',
    },
  ],
}
