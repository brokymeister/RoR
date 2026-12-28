import type { Game, Objective, ObjectiveDifficulty } from '../types/run'

const gameId = 'plateup'
const day = { kind: 'adjust-primary-number', prefix: 'Complete Day ', min: 1 } as const

const recipes = {
  easy: { target: 9, choices: ['Pizza', 'Black Coffee', 'Turkey', 'Cakes', 'Breakfast', 'Tacos'] },
  normal: { target: 12, choices: ['Steak', 'Salad', 'Burgers', 'Fish', 'Hot Dogs', 'Sundaes'] },
  hard: { target: 15, choices: ['Dumplings', 'Sandwiches', 'Pies', 'Spaghetti', 'Fajitas', 'Stir Fry'] },
}

function recipeSlug(recipe: string) {
  return recipe.toLowerCase().replaceAll(' ', '-')
}

function primaries(difficulty: ObjectiveDifficulty): Objective[] {
  const { target, choices } = recipes[difficulty]
  return choices.map(recipe => ({
    id: `${gameId}-${difficulty}-${recipeSlug(recipe)}`,
    gameId, category: 'primary', difficulty, variant: recipe,
    description: `Complete Day ${target} serving ${recipe}.`,
  }))
}

function secondary(iconId: string, difficulty: ObjectiveDifficulty, description: string): Objective {
  return {
    id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'normal', difficulty, description,
    compatibility: iconId === 'h4' ? { excludesPrimaryDifficulty: ['easy'] } : undefined,
  }
}

const modifiers: NonNullable<Game['modifiers']> = {
  blessing: [
    { id: 'plateup-b1', iconId: 'b1', name: 'Reduce the primary objective’s Day requirement by 1 day.',
      effect: { ...day, delta: -1 } },
    { id: 'plateup-b2', iconId: 'b2', name: 'You may choose up to 2 starter appliances to start the run with.' },
    { id: 'plateup-b3', iconId: 'b3', name: 'You may use the OXFORD seed.' },
    { id: 'plateup-b4', iconId: 'b4', name: 'You may play with any unlocked recipe instead.',
      effect: { kind: 'choose-primary-variant' } },
  ],
  curse: [
    { id: 'plateup-c1', iconId: 'c1', name: 'You cannot spend any coins on Day 1.',
      stackedName: 'You cannot spend any coins during the first {count} days.' },
    { id: 'plateup-c2', iconId: 'c2', name: 'You cannot reroll blueprints.',
      compatibility: { excludesObjectives: ['plateup-s2'] } },
    { id: 'plateup-c3', iconId: 'c3', name: 'You cannot manually clean floor messes.' },
    { id: 'plateup-c4', iconId: 'c4', name: 'Increase the primary objective’s Day requirement by 1 day.',
      effect: { ...day, delta: 1 }, compatibility: { excludesPrimaryDifficulty: ['hard'] } },
  ],
}

export const plateUp: Game = {
  id: gameId,
  name: 'PlateUp!',
  emblem: 'gem',
  color: '#FFA63D',
  primaryVariantLabel: 'recipe',
  groupVariantsByDifficulty: true,
  primaryDifficultyScale: {
    prefix: day.prefix, label: 'Day', min: day.min, max: 15,
    defaults: { easy: recipes.easy.target, normal: recipes.normal.target, hard: recipes.hard.target },
  },
  primaryArtwork: Object.fromEntries(Object.entries(recipes).flatMap(([tier, { choices }]) =>
    choices.map(recipe => {
      const sprite = recipe === 'Turkey' ? 'roasts' : recipeSlug(recipe)
      return [recipe, `/assets/games/plateup/difficulties/${tier}/${sprite}.png`]
    }))),
  hasStretchObjectives: true,
  hasTimedObjectives: false,
  normalObjectiveChances: { timed: 0, stretch: 10 },
  modifiers,
  sampleModifiers: {
    blessing: modifiers.blessing.map(({ name }) => name),
    curse: modifiers.curse.map(({ name }) => name),
  },
  objectives: [
    ...primaries('easy'),
    ...primaries('normal'),
    ...primaries('hard'),
    secondary('e1', 'easy', 'Acquire any upgraded Bin.'),
    secondary('e2', 'easy', 'Acquire any upgraded Sink.'),
    secondary('e3', 'easy', 'Acquire any upgraded Hob.'),
    secondary('e4', 'easy', 'Store food in a Freezer overnight.'),
    secondary('e5', 'easy', 'Keep the same Blueprint in a Blueprint Cabinet for 3 consecutive days.'),
    secondary('n1', 'normal', 'Completely fill a Prep Station or Frozen Prep Station.'),
    secondary('n2', 'normal', 'Use at least 2 upgraded Dining Tables during service.'),
    secondary('n3', 'normal', 'Deplete an entire supply of table consumables in a single day.'),
    secondary('n4', 'normal', 'Acquire a Robot Mop or Robot Buffer.'),
    secondary('n5', 'normal', 'Use a Grabber to automatically transfer an item between 2 Appliances.'),
    secondary('h1', 'hard', 'Upgrade 2 Blueprints in a single day.'),
    secondary('h2', 'hard', 'Use the Booking Desk at least twice every day.'),
    secondary('h3', 'hard', 'Complete a day after Day 4 with only 1 active Dining Table.'),
    secondary('h4', 'hard', 'Reach Level 3 (9 points) in your restaurant’s Theme.'),
    secondary('h5', 'hard', 'Select at least 3 Food cards.'),
    {
      id: 'plateup-s1', iconId: 's1', gameId, category: 'secondary', kind: 'stretch', difficulty: 'normal',
      description: 'Have at least X coins.', thresholds: [100, 125, 150, 175],
      milestoneUnit: { suffix: ' coins' },
    },
    {
      id: 'plateup-s2', iconId: 's2', gameId, category: 'secondary', kind: 'stretch', difficulty: 'normal',
      description: 'Reroll Blueprints at least X times.', thresholds: [2, 3, 4, 5],
      milestoneUnit: { suffix: ' times' },
    },
  ],
}
