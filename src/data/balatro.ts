import type { Game, Objective, ObjectiveDifficulty } from '../types/run'

const gameId = 'balatro'
const objectiveArtwork = '/favicon.svg'

const decks = [
  'Red', 'Blue', 'Yellow', 'Green', 'Black', 'Magic', 'Nebula', 'Ghost',
  'Abandoned', 'Checkered', 'Zodiac', 'Painted', 'Anaglyph', 'Plasma', 'Erratic',
]

const stakes = { easy: 'White', normal: 'Black', hard: 'Orange' } as const
const stakeRequirement = (stake: string) => `${stake} Stake`
const stakeLevels = ['White', 'Red', 'Green', 'Black', 'Blue', 'Purple', 'Orange', 'Gold']
  .map(stakeRequirement)
const primaryDescription = (stake: string, deck: string) =>
  `Beat Ante 8 on ${stakeRequirement(stake)} using the ${deck} Deck.`

function secondary(iconId: string, id: string, difficulty: ObjectiveDifficulty, description: string,
  compatibility?: Objective['compatibility']): Objective {
  return {
    id: `balatro-${id}`, iconId, gameId, category: 'secondary', kind: 'normal',
    difficulty, description, artwork: objectiveArtwork, compatibility,
  }
}

function stretch(iconId: string, id: string, description: string, thresholds: number[], milestoneUnit: { prefix?: string; suffix?: string }): Objective {
  return { id: `balatro-${id}`, iconId, gameId, category: 'secondary', kind: 'stretch',
    difficulty: 'normal', description, thresholds, milestoneUnit, artwork: objectiveArtwork }
}

const blessings: NonNullable<Game['modifiers']>['blessing'] = [
  {
    id: 'balatro-ante-seven-primary',
    iconId: 'b1',
    artworkId: 'b3',
    name: 'Decrease the primary objective’s Ante requirement by 1 Ante.',
    effect: { kind: 'adjust-primary-number', prefix: 'Beat Ante ', delta: -1, min: 1 },
  },
  { id: 'balatro-choose-starting-deck', iconId: 'b2', name: 'Choose any starting deck.', effect: { kind: 'choose-primary-variant' } },
  {
    id: 'balatro-reduce-stake',
    iconId: 'b3',
    artworkId: 'b1',
    name: 'Decrease the primary objective’s Stake requirement by 1 level.',
    effect: { kind: 'adjust-primary-option', prefix: ' on ', options: stakeLevels, delta: -1 },
  },
  {
    id: 'balatro-first-blind-restart',
    iconId: 'b4',
    name: 'You may restart the run once for free during Ante 1.',
  },
]

const modifiers = {
  blessing: blessings.map(definition => ({ ...definition, artwork: '/assets/icons/blessing.png' })),
  curse: ([
    {
      id: 'balatro-ante-ten-primary',
      iconId: 'c1',
      artworkId: 'c4',
      name: 'Increase the primary objective’s Ante requirement by 1 Ante.',
      effect: { kind: 'adjust-primary-number', prefix: 'Beat Ante ', delta: 1 },
    },
    {
      id: 'balatro-buy-and-keep-first-joker',
      iconId: 'c2',
      name: 'Purchase the first affordable Joker you encounter. You may not sell it before reaching Ante 6.',
    },
    { id: 'balatro-empty-joker-slot', iconId: 'c3', name: 'Keep at least 1 Joker slot empty until reaching Ante 7.' },
    {
      id: 'balatro-increase-stake',
      iconId: 'c4',
      artworkId: 'c1',
      name: 'Increase the primary objective’s Stake requirement by 1 level.',
      effect: { kind: 'adjust-primary-option', prefix: ' on ', options: stakeLevels, delta: 1 },
    },
    { id: 'balatro-maximize-early-shop-spending', iconId: 'c5', name: 'Spend as much money as possible in every shop before reaching Ante 3.' },
    { id: 'balatro-skip-blind-each-ante', iconId: 'c6', name: 'Skip at least 1 Blind during each Ante.' },
  ] satisfies NonNullable<Game['modifiers']>['curse']).map(definition => ({ ...definition, artwork: '/assets/icons/curse.png' })),
} satisfies NonNullable<Game['modifiers']>

export const balatro: Game = {
  hasStretchObjectives: true,
  hasTimedObjectives: true,
  primaryDifficultyScale: {
    prefix: ' on ', options: stakeLevels,
    defaults: { easy: stakeRequirement(stakes.easy), normal: stakeRequirement(stakes.normal), hard: stakeRequirement(stakes.hard) },
  },
  id: gameId,
  name: 'Balatro',
  emblem: 'cards',
  color: '#ff907a',
  normalObjectiveChances: { timed: 5, stretch: 10 },
  primaryArtwork: Object.fromEntries([
    ...stakeLevels.map(stake => [stake, `/assets/games/balatro/stakes/${stake.toLowerCase().replace(' ', '-')}.webp`]),
    ...decks.map(deck => [`${deck} Deck`, `/assets/games/balatro/decks/${deck === 'Blue' ? 'blue-deckl' : `${deck.toLowerCase()}-deck`}.webp`]),
  ]),
  modifiers,
  sampleModifiers: {
    blessing: modifiers.blessing.map(({ name }) => name),
    curse: modifiers.curse.map(({ name }) => name),
  },
  objectives: [
    ...(Object.keys(stakes) as ObjectiveDifficulty[]).flatMap(difficulty =>
      decks.map((deck): Objective => ({
        id: `balatro-beat-ante-8-${stakes[difficulty].toLowerCase()}-stake-${deck.toLowerCase()}-deck`,
        gameId,
        category: 'primary',
        difficulty,
        variant: deck,
        description: primaryDescription(stakes[difficulty], deck),
        easier: difficulty === 'hard' ? primaryDescription(stakes.normal, deck) :
          difficulty === 'normal' ? primaryDescription(stakes.easy, deck) : undefined,
        easiest: difficulty === 'hard' ? primaryDescription(stakes.easy, deck) : undefined,
        artwork: objectiveArtwork,
      }))),
    secondary('e1', 'purchase-five-vouchers', 'easy', 'Purchase at least 5 Vouchers.'),
    secondary('e2', 'one-hand-boss-blind', 'easy', 'Defeat a Boss Blind using only 1 hand.'),
    secondary('e3', 'seven-poker-hand-types', 'easy', 'Play at least 7 different poker hand types.', {
      excludesObjectives: ['balatro-at-most-two-poker-hand-types'],
    }),
    secondary('e4', 'steel-gold-and-glass', 'easy', 'Have at least 1 Steel Card, 1 Gold Card, and 1 Glass Card in your deck simultaneously.'),
    secondary('n1', 'consume-food-joker', 'normal', 'Fully consume a food Joker.'),
    secondary('n2', 'two-level-five-poker-hands', 'normal', 'Level up at least 2 different poker hand types to level 5.'),
    secondary('n3', 'finish-with-three-edition-jokers', 'normal', 'Finish the run with at least 3 Jokers that have an Edition.'),
    secondary('n4', 'play-straight-flush', 'normal', 'Play a Straight Flush at least once.'),
    secondary('n5', 'million-chip-hand', 'normal', 'Score at least 1,000,000 Chips in a single hand.'),
    secondary('h1', 'play-secret-poker-hand', 'hard', 'Play a secret poker hand at least once. (Five of a Kind, Flush Five, or Flush House)'),
    secondary('h2', 'avoid-jokers-named-joker', 'hard', 'Never acquire a Joker with "Joker" in its name.'),
    secondary('h3', 'remove-a-starting-suit', 'hard', 'Completely remove at least 1 suit present in your starting deck.', {
      excludesPrimaryVariant: ['Checkered'],
    }),
    secondary('h4', 'destroy-three-glass-cards-through-scoring', 'hard', 'Destroy at least 3 glass cards through scoring.'),
    secondary('h5', 'at-most-two-poker-hand-types', 'hard', 'Play no more than 2 different poker hand types throughout the run.'),
    stretch('s1', 'hold-cash', 'Hold at least $X at any point during the run.', [50, 75, 100, 125], { prefix: '$' }),
    stretch('s2', 'finish-with-enhanced-cards', 'Finish the run with at least X enhanced cards in your deck.', [8, 12, 16, 20], { suffix: ' cards' }),
    stretch('s3', 'finish-with-additional-cards', 'Finish the run with at least X additional cards compared to your starting deck size.', [6, 10, 14, 18], { suffix: ' cards' }),
    {
      id: 'balatro-finish-within-thirty-minutes', iconId: 't1', gameId, category: 'secondary', kind: 'timed',
      difficulty: 'normal', description: 'Finish the run within 30 minutes.', artwork: objectiveArtwork,
    },
  ],
}
