import type { Game, Objective, ObjectiveDifficulty } from '../types/run'

const gameId = 'dungeons-and-degenerate-gamblers'
const decks = [
  'Hearts', 'Clubs', 'Spades', 'Diamonds', 'Nothings', 'Glitched', 'Random', 'Black', 'Red', 'Full',
  'Signature Hearts', 'Signature Clubs', 'Signature Spades', 'Signature Diamonds', 'Signature Glitched',
  'Wizard’s', 'Giant Rat’s', 'Fortune Teller’s', 'Birthday',
]
const difficultyPrefix = ' Deck on '
const difficultyLevels = ['Play it Safe', 'Double Down!', 'Triple Down!', 'Quadruple Down!', 'ALL IN!']
const tierRequirements = { easy: 'Play it Safe', normal: 'Triple Down!', hard: 'ALL IN!' }

function secondary(iconId: string, difficulty: ObjectiveDifficulty, description: string,
  compatibility?: Objective['compatibility']): Objective {
  return { id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'normal', difficulty, description, compatibility }
}

const modifiers: NonNullable<Game['modifiers']> = {
  blessing: [
    {
      id: `${gameId}-b1`, iconId: 'b1', name: 'Decrease the primary objective’s difficulty requirement by 1 level.',
      effect: { kind: 'adjust-primary-option', prefix: difficultyPrefix, options: difficultyLevels, delta: -1 },
    },
    {
      id: `${gameId}-b2`, iconId: 'b2', name: 'You may choose to play with any starting deck.',
      effect: { kind: 'choose-primary-variant' },
    },
    { id: `${gameId}-b3`, iconId: 'b3', name: 'You may restart the run once for free during Jack’s Tavern.' },
  ],
  curse: [
    {
      id: `${gameId}-c1`, iconId: 'c1', name: 'You must select the leftmost card in card rewards for the first encounter.',
      stackedName: 'You must select the leftmost card in card rewards for the first {count} encounters.',
    },
    { id: `${gameId}-c2`, iconId: 'c2', name: 'You must always reveal the 4th card in card rewards.' },
    { id: `${gameId}-c3`, iconId: 'c3', name: 'You can not skip card rewards until you reach Floor 3.' },
  ],
}

export const dungeonsAndDegenerateGamblers: Game = {
  id: gameId,
  name: 'Dungeons & Degenerate Gamblers',
  emblem: 'cards',
  color: '#B85D6B',
  primaryDifficultyScale: { prefix: difficultyPrefix, options: difficultyLevels, defaults: tierRequirements },
  hasStretchObjectives: true,
  hasTimedObjectives: true,
  normalObjectiveChances: { stretch: 10, timed: 5 },
  modifiers,
  sampleModifiers: {
    blessing: modifiers.blessing.map(({ name }) => name),
    curse: modifiers.curse.map(({ name }) => name),
  },
  objectives: [
    ...(Object.keys(tierRequirements) as ObjectiveDifficulty[]).flatMap(difficulty =>
      decks.map((variant): Objective => ({
        id: `${gameId}-win-${difficulty}-${variant.toLowerCase().replaceAll('’', '').replaceAll(' ', '-')}`,
        gameId, category: 'primary', difficulty, variant,
        description: `Win a run with ${variant}${difficultyPrefix}${tierRequirements[difficulty]} difficulty.`,
      }))),
    secondary('e1', 'easy', 'Have cards of all 4 standard suits in your deck.'),
    secondary('e2', 'easy', 'Have at least 4 Negative cards in your deck.'),
    secondary('e3', 'easy', 'Have at least 5 extra face cards in your deck.'),
    secondary('e4', 'easy', 'Have at least 4 cards of value 11 or more in your deck.'),
    secondary('e5', 'easy', 'Win an encounter without busting.'),
    secondary('n1', 'normal', 'Win 3 consecutive rounds with Blackjack.'),
    secondary('n2', 'normal', 'Win an encounter on Floor 2 or later without losing health.',
      { excludesObjectives: [`${gameId}-h2`] }),
    secondary('n3', 'normal', 'Win an encounter without hitting Blackjack.'),
    secondary('n4', 'normal', 'Accumulate at least 40 shield.'),
    secondary('n5', 'normal', 'Have at least 6 cards in your hand simultaneously.'),
    secondary('h1', 'hard', 'Deal at least 100 damage in a single hit.'),
    secondary('h2', 'hard', 'Defeat a boss without losing health.'),
    secondary('h3', 'hard', 'Swap your unique chip.'),
    secondary('h4', 'hard', 'Win a round with at least 10 cards in play.'),
    secondary('h5', 'hard', 'Have at least 10 advantage in a single round.'),
    {
      id: `${gameId}-s1`, iconId: 's1', gameId, category: 'secondary', kind: 'stretch', difficulty: 'normal',
      description: 'Have at least X more cards than your starting deck.',
      thresholds: [15, 20, 25, 30], milestoneUnit: { suffix: ' cards' },
    },
    {
      id: `${gameId}-s2`, iconId: 's2', gameId, category: 'secondary', kind: 'stretch', difficulty: 'normal',
      description: 'Hold at least X chips before the end of the run.',
      thresholds: [500, 1000, 1500, 2000], milestoneUnit: { suffix: ' chips' },
    },
    {
      id: `${gameId}-t1`, iconId: 't1', gameId, category: 'secondary', kind: 'timed', difficulty: 'normal',
      description: 'Win the run within 40 minutes.',
    },
  ],
}
