import type { Game, Objective, ObjectiveDifficulty } from '../types/run'

const gameId = 'geometrydash'
export const requiredLevels = { easy: 3, normal: 4, hard: 5 }
const primaryAttemptDefaults = { easy: 75, normal: 100, hard: 125 }
const attempts = { kind: 'adjust-primary-number', prefix: 'within ', min: 0 } as const
const stars = { kind: 'adjust-primary-number', prefix: 'at least ', min: 1, max: 10 } as const

function primary(difficulty: ObjectiveDifficulty): Objective {
  const levels = requiredLevels[difficulty]
  const limit = primaryAttemptDefaults[difficulty]
  return {
    id: `${gameId}-${difficulty}`, gameId, category: 'primary', difficulty,
    description: `Complete ${levels} rated levels of at least 4 Stars within ${limit} total attempts.`,
  }
}

function secondary(iconId: string, difficulty: ObjectiveDifficulty, description: string): Objective {
  return { id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'normal', difficulty, description }
}

const modifiers: NonNullable<Game['modifiers']> = {
  blessing: [
    { id: `${gameId}-b1`, iconId: 'b1', name: 'Increase the total attempt allowance by 10.',
      effect: { ...attempts, delta: 10 } },
    { id: `${gameId}-b2`, iconId: 'b2', name: 'You may complete 1 previously completed level.' },
    { id: `${gameId}-b3`, iconId: 'b3', name: 'Decrease the primary objective’s minimum Star requirement by 1.',
      effect: { ...stars, delta: -1 } },
  ],
  curse: [
    { id: `${gameId}-c1`, iconId: 'c1', name: 'Reduce the total attempt allowance by 10.',
      effect: { ...attempts, delta: -10 } },
    { id: `${gameId}-c2`, iconId: 'c2', name: 'Once you attempt a level, you cannot switch levels until completing it.' },
    { id: `${gameId}-c3`, iconId: 'c3', name: 'Increase the primary objective’s minimum Star requirement by 1.',
      effect: { ...stars, delta: 1 } },
    { id: `${gameId}-c4`, iconId: 'c4', name: 'Each completed level must have a higher Star rating than the previous one.' },
  ],
}

export const geometryDash: Game = {
  id: gameId,
  name: 'Geometry Dash',
  emblem: 'gem',
  color: '#00E5EF',
  primaryAttemptDefaults,
  primaryDifficultyScale: { ...stars, label: 'Stars', defaults: { easy: 4, normal: 4, hard: 4 } },
  hasStretchObjectives: false,
  hasTimedObjectives: false,
  normalObjectiveChances: { timed: 0, stretch: 0 },
  modifiers,
  sampleModifiers: {
    blessing: modifiers.blessing.map(({ name }) => name),
    curse: modifiers.curse.map(({ name }) => name),
  },
  objectives: [
    primary('easy'),
    primary('normal'),
    primary('hard'),
    secondary('e1', 'easy', 'Complete a level from the Daily Safe.'),
    secondary('e2', 'easy', 'Complete a level from the Event Safe.'),
    secondary('e3', 'easy', 'Complete a level from the Trending tab.'),
    secondary('e4', 'easy', 'Complete a level released before Update 2.0.'),
    secondary('n1', 'normal', 'Collect at least 1 User Coin in every completed level.'),
    secondary('n2', 'normal', 'Complete a Platformer level.'),
    secondary('n3', 'normal', 'Complete a level within 15 attempts.'),
    secondary('n4', 'normal', 'Complete a level from the Recent Tab.'),
    secondary('h1', 'hard', 'Complete an Insane level.'),
    secondary('h2', 'hard', 'Collect 3 User Coins in a single level.'),
    secondary('h3', 'hard', 'Complete an XL level.'),
    secondary('h4', 'hard', 'Complete at least 2 Harder levels.'),
  ],
}
