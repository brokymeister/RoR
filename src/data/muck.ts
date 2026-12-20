import type { Game, Objective, ObjectiveDifficulty } from '../types/run'

const gameId = 'muck'
const tiers = { easy: 'Easy', normal: 'Normal', hard: 'Gamer' } as const
const tierOptions = Object.values(tiers)
const primaryPrefix = 'Defeat Bob on '

function secondary(iconId: string, difficulty: ObjectiveDifficulty, description: string): Objective {
  return { id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'normal', difficulty, description }
}

const modifiers: NonNullable<Game['modifiers']> = {
  blessing: [
    {
      id: 'muck-b1', iconId: 'b1', name: 'Decrease the primary objective’s difficulty requirement by 1 tier.',
      effect: { kind: 'adjust-primary-option', prefix: primaryPrefix, options: tierOptions, delta: -1 },
    },
    { id: 'muck-b2', iconId: 'b2', name: 'You may restart the run once for free before the first day ends.' },
  ],
  curse: [
    {
      id: 'muck-c1', iconId: 'c1', name: 'Increase the primary objective’s difficulty requirement by 1 tier.',
      effect: { kind: 'adjust-primary-option', prefix: primaryPrefix, options: tierOptions, delta: 1 },
    },
    { id: 'muck-c2', iconId: 'c2', name: 'You may not open free powerup chests.' },
    { id: 'muck-c3', iconId: 'c3', name: 'You may take no more than 1 item from each loot chest.' },
  ],
}

export const muck: Game = {
  hasStretchObjectives: true,
  hasTimedObjectives: false,
  primaryDifficultyLabels: tiers,
  id: gameId,
  name: 'Muck',
  emblem: 'gem',
  color: '#B58A60',
  primaryArtwork: Object.fromEntries(tierOptions.map(tier =>
    [`${primaryPrefix}${tier} difficulty`, `/assets/games/muck/difficulties/${tier.toLowerCase()}.webp`])),
  normalObjectiveChances: { timed: 0, stretch: 10 },
  modifiers,
  sampleModifiers: {
    blessing: modifiers.blessing.map(({ name }) => name),
    curse: modifiers.curse.map(({ name }) => name),
  },
  objectives: [
    ...(Object.keys(tiers) as ObjectiveDifficulty[]).map((difficulty): Objective => ({
      id: `${gameId}-bob-${difficulty}`, gameId, category: 'primary', difficulty,
      description: `${primaryPrefix}${tiers[difficulty]} difficulty.`,
    })),
    secondary('e1', 'easy', 'Obtain a full set of Wolfskin Armor.'),
    secondary('e2', 'easy', 'Obtain a full set of Obamium Armor.'),
    secondary('e3', 'easy', 'Open 5 Rare Chests.'),
    secondary('e4', 'easy', 'Purchase at least 5 items from Woodmen.'),
    secondary('e5', 'easy', 'Obtain 1 of each type of metal bar.'),
    secondary('n1', 'normal', "Craft at least 2 of the following: Night Blade, Gronk's Sword, Chunky Hammer, and Chief's Spear."),
    secondary('n2', 'normal', 'Obtain a full set of Chunkium Armor.'),
    secondary('n3', 'normal', 'Craft all 3 types of Elemental Arrows. (Water, Fire, Lightning)'),
    secondary('n4', 'normal', 'Complete 10 Battle Totems within the first 2 days.'),
    secondary('n5', 'normal', 'Defeat a boss without taking damage.'),
    secondary('h1', 'hard', 'Defeat Bob using only melee attacks.'),
    secondary('h2', 'hard', 'Defeat a boss within the first day.'),
    secondary('h3', 'hard', 'Craft the Wyvern dagger.'),
    secondary('h4', 'hard', 'Consume at least 1 of every food item.'),
    secondary('h5', 'hard', 'Repair the shipwreck by Day 9.'),
    {
      id: 'muck-s1', iconId: 's1', gameId, category: 'secondary', kind: 'stretch', difficulty: 'normal',
      description: 'Obtain X powerups.', thresholds: [30, 40, 50, 60],
      milestoneUnit: { suffix: ' powerups' },
    },
    {
      id: 'muck-s2', iconId: 's2', gameId, category: 'secondary', kind: 'stretch', difficulty: 'normal',
      description: 'Complete at least X Battle Totem challenges.', thresholds: [30, 35, 40, 45],
      milestoneUnit: { suffix: ' challenges' },
    },
  ],
}
