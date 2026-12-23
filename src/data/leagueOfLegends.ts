import type { Game, Objective, ObjectiveDifficulty } from '../types/run'

const gameId = 'league-of-legends'

function secondary(iconId: string, difficulty: ObjectiveDifficulty, description: string, excludesIconId?: string): Objective {
  return {
    id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'normal', difficulty, description,
    ...(excludesIconId && { compatibility: { excludesObjectives: [`${gameId}-${excludesIconId}`] } }),
  }
}

const modifiers: NonNullable<Game['modifiers']> = {
  blessing: [
    { id: 'league-of-legends-b1', iconId: 'b1', name: 'You may reroll 1 secondary objective.', effect: { kind: 'reroll-secondary' } },
  ],
  curse: [
    {
      id: 'league-of-legends-c1', iconId: 'c1', name: 'You must randomly select your first augment without rerolling.',
      stackedName: 'You must randomly select your first {count} augments without rerolling.',
    },
    { id: 'league-of-legends-c2', iconId: 'c2', name: 'You may not use any augment rerolls.' },
    { id: 'league-of-legends-c3', iconId: 'c3', name: 'You may not use any summoner spells other than Mark (Snowball).' },
  ],
}

export const leagueOfLegends: Game = {
  hasStretchObjectives: false,
  hasTimedObjectives: false,
  nonFailablePrimary: true,
  id: gameId,
  name: 'League of Legends',
  emblem: 'banner',
  color: '#087EAB',
  normalObjectiveChances: { timed: 0, stretch: 0 },
  modifiers,
  sampleModifiers: {
    blessing: modifiers.blessing.map(({ name }) => name),
    curse: modifiers.curse.map(({ name }) => name),
  },
  objectives: [
    {
      id: 'league-of-legends-p1', iconId: 'p1', gameId, category: 'primary', difficulty: 'normal',
      description: 'Play a game of ARAM Mayhem. Earn bonus points if you win.',
      matchResults: [
        { label: 'Win', points: 125, tone: 'win' },
        { label: 'Loss', points: 25, tone: 'lose' },
      ],
    },
    secondary('e1', 'easy', 'Purchase 3 Cappa Juices.'),
    secondary('e2', 'easy', 'Reach 25 kill participation.'),
    secondary('e3', 'easy', 'Build at least 1 tank item.'),
    secondary('e4', 'easy', 'Build 2 separate items that grant AP and AD, respectively.'),
    secondary('n1', 'normal', 'Land and recast Snowball on enemy champions at least 5 times.'),
    secondary('n2', 'normal', 'Reach 50 CS.'),
    secondary('n3', 'normal', 'Reach 50 Ability Haste.'),
    secondary('n4', 'normal', 'Reach 1000 Bonus Health.'),
    secondary('h1', 'hard', 'Use the enemy team’s gate or Catapult.'),
    secondary('h2', 'hard', 'Purchase Heartsteel and reach 200 stacks. (300 if melee)', 'e3'),
    secondary('h3', 'hard', 'Build at least 3 items with active abilities.'),
    secondary('h4', 'hard', 'Reach 800 Ability Power.'),
  ],
}
