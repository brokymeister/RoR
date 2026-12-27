import type { Game, Objective, ObjectiveDifficulty } from '../types/run'

const gameId = 'clash-royale'

function secondary(iconId: string, difficulty: ObjectiveDifficulty, description: string): Objective {
  return {
    id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'normal', difficulty, description,
  }
}

const modifiers: NonNullable<Game['modifiers']> = {
  blessing: [
    {
      id: 'clash-royale-b1', iconId: 'b1', name: 'You may play 1 additional battle that counts toward your win total and secondary objectives.',
      stackedName: 'You may play {count} additional battles that count toward your win total and secondary objectives.',
    },
    { id: 'clash-royale-b2', iconId: 'b2', name: 'You may reroll 1 secondary objective.', effect: { kind: 'reroll-secondary' } },
  ],
  curse: [
    {
      id: 'clash-royale-c1', iconId: 'c1', name: 'You must use a randomly generated deck for your first battle. Regenerate your deck if it violates another curse.',
      stackedName: 'You must use a randomly generated deck for each of your first {count} battles. Regenerate your deck if it violates another curse.',
    },
    ...[
      { iconId: 'c2', name: 'You cannot use Evolutions.' },
      { iconId: 'c3', name: 'You cannot use Heroes.' },
      { iconId: 'c4', name: 'You cannot use Champions.' },
      { iconId: 'c5', name: 'You cannot use Legendary cards.' },
    ].map(({ iconId, name }) => ({
      id: `${gameId}-${iconId}`, iconId, name,
      compatibility: { excludesObjectives: [`${gameId}-n2`] },
    })),
  ],
}

export const clashRoyale: Game = {
  id: gameId,
  name: 'Clash Royale',
  emblem: 'banner',
  color: '#419DFF',
  hasStretchObjectives: true,
  hasTimedObjectives: false,
  nonFailablePrimary: true,
  normalObjectiveChances: { timed: 0, stretch: 10 },
  modifiers,
  sampleModifiers: {
    blessing: modifiers.blessing.map(({ name }) => name),
    curse: modifiers.curse.map(({ name }) => name),
  },
  objectives: [
    {
      id: 'clash-royale-p1', iconId: 'p1', gameId, category: 'primary', difficulty: 'normal',
      description: 'Play 3 Classic 1v1 battles. Earn bonus points for each victory.',
      matchResults: [
        { label: '3 wins', points: 150, tone: 'win' },
        { label: '2 wins', points: 100, tone: 'win' },
        { label: '1 win', points: 50, tone: 'win' },
        { label: '0 wins', points: 0, tone: 'lose' },
      ],
    },
    secondary('e1', 'easy', 'Destroy a Crown Tower before Double Elixir.'),
    secondary('e2', 'easy', 'Win a battle without losing a Crown Tower.'),
    secondary('e3', 'easy', 'Use a deck containing at least 4 flying Troops.'),
    secondary('e4', 'easy', 'Use a deck containing at least 3 Troops that cost 1 Elixir.'),
    secondary('e5', 'easy', 'Use a deck containing at least 3 Troops that exclusively target Buildings.'),
    secondary('n1', 'normal', 'Activate your King Tower before losing a Princess Tower.'),
    secondary('n2', 'normal', 'Win a battle using your previous opponent’s deck. You may substitute any cards you do not own.'),
    secondary('n3', 'normal', 'Win a battle using a deck with an average Elixir cost of 3.0 or less.'),
    secondary('n4', 'normal', 'Win a battle using a deck containing at least 4 Goblin cards.'),
    secondary('n5', 'normal', 'Win a battle using a deck containing at least 4 Skeleton cards.'),
    secondary('h1', 'hard', 'Win a battle using a deck containing only 1 air-targeting card. (Excluding spells)'),
    secondary('h2', 'hard', 'Win a battle using a deck containing 8 different Elixir costs.'),
    secondary('h3', 'hard', 'Win a battle using a deck with an average Elixir cost of 5.0 or more.'),
    secondary('h4', 'hard', 'Win a battle using a deck containing at least 5 Spells.'),
    secondary('h5', 'hard', 'Win a battle using a deck containing at least 4 Buildings.'),
    {
      id: 'clash-royale-s1', iconId: 's1', gameId, category: 'secondary', kind: 'stretch', difficulty: 'normal',
      description: 'Destroy at least X Crown Towers.', thresholds: [3, 5, 7, 9],
      milestoneUnit: { suffix: ' Towers' },
    },
  ],
}
