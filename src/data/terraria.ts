import type { Game, Objective, ObjectiveDifficulty } from '../types/run'

const gameId = 'terraria'
const enemyDifficulty = { easy: 'Journey', normal: 'Classic', hard: 'Expert' }

function primary(iconId: string, difficulty: ObjectiveDifficulty, goal: string): Objective {
  return {
    id: `${gameId}-${iconId}`, iconId, gameId, category: 'primary', difficulty,
    description: `Set enemy difficulty to ${enemyDifficulty[difficulty]}. ${goal}`,
  }
}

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
    { id: 'terraria-b1', iconId: 'b1', name: 'You may continue the run 1 time after dying.' },
  ],
  curse: [
    { id: 'terraria-c1', iconId: 'c1', name: 'You must increase the enemy spawnrate by 1x.' },
    {
      id: 'terraria-c2', iconId: 'c2', name: 'You must increase the enemy difficulty to Master.',
      effect: {
        kind: 'replace-primary-text',
        replacements: Object.fromEntries(Object.values(enemyDifficulty).map(difficulty =>
          [`Set enemy difficulty to ${difficulty}.`, 'Set enemy difficulty to Master.'])),
      },
    },
  ],
}

export const terraria: Game = {
  hasStretchObjectives: true,
  hasTimedObjectives: true,
  primaryDifficultyLabels: enemyDifficulty,
  id: gameId,
  name: 'Terraria',
  emblem: 'gem',
  color: '#32A653',
  normalObjectiveChances: { timed: 5, stretch: 10 },
  modifiers,
  sampleModifiers: {
    blessing: modifiers.blessing.map(({ name }) => name),
    curse: modifiers.curse.map(({ name }) => name),
  },
  objectives: [
    primary('pe1', 'easy', 'Equip 5 unique accessories simultaneously.'),
    primary('pe2', 'easy', 'Explore the entire surface of the world.'),
    primary('pe3', 'easy', 'Break 2 Shadow Orbs or Crimson Hearts.'),
    primary('pn1', 'normal', 'Consume 10 Life Crystals.'),
    primary('pn2', 'normal', 'Defeat King Slime.'),
    primary('pn3', 'normal', 'Obtain at least 1 of each gem.'),
    primary('ph1', 'hard', 'Consume the Torch God’s Favor.'),
    primary('ph2', 'hard', 'Defeat the Eye of Cthulhu.'),
    primary('ph3', 'hard', 'Defeat a Goblin Army.'),
    secondary('e1', 'easy', 'Jump into Shimmer.'),
    secondary('e2', 'easy', 'Claim a functional enemy banner.'),
    secondary('e3', 'easy', 'Craft at least 4 metal shortswords.'),
    secondary('e4', 'easy', 'Catch at least 10 unique critters.'),
    secondary('e5', 'easy', 'Fish up at least 5 crates.'),
    secondary('n1', 'normal', 'Equip any mount.'),
    secondary('n2', 'normal', 'Obtain at least 7 different statues.'),
    secondary('n3', 'normal', 'Obtain a Bast Statue.'),
    secondary('n4', 'normal', 'Loot at least 4 different types of naturally generated chests.'),
    secondary('n5', 'normal', 'Obtain at least 10 different potions.'),
    secondary('h1', 'hard', 'Obtain at least 1 of every mushroom type.'),
    secondary('h2', 'hard', 'Equip a Rainbow String.'),
    secondary('h3', 'hard', 'Craft a Blade of Grass.'),
    secondary('h4', 'hard', 'Craft a Sandgun.'),
    secondary('h5', 'hard', 'Have the Dryad purify a Joja Cola.'),
    stretch('s1', 'Research X unique items.', [30, 40, 50, 60], ' items'),
    stretch('s2', 'House X unique NPCs.', [3, 5, 7, 9], ' NPCs'),
    stretch('s3', 'Unlock X Bestiary entries.', [20, 30, 40, 50], ' entries'),
    {
      id: 'terraria-t1', iconId: 't1', gameId, category: 'secondary', kind: 'timed', difficulty: 'normal',
      description: 'Complete the primary objective within 30 minutes.',
    },
  ],
}
