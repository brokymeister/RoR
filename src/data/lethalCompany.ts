import type { Game, Objective, ObjectiveDifficulty } from '../types/run'

const gameId = 'lethal-company'
const sales = { kind: 'adjust-primary-number', prefix: 'at least $', min: 0 } as const
const exclusive = ['n5', 'h2', 'h3']

const targets = { easy: 500, normal: 800, hard: 1200 }

function primary(difficulty: ObjectiveDifficulty): Objective {
  return {
    id: `${gameId}-${difficulty}`, gameId, category: 'primary', difficulty,
    description: `Complete 2 quotas and sell at least $${targets[difficulty]} worth of scrap in total.`,
  }
}

function secondary(iconId: string, difficulty: ObjectiveDifficulty, description: string): Objective {
  return {
    id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'normal', difficulty, description,
    compatibility: exclusive.includes(iconId) ? {
      excludesObjectives: exclusive.filter(id => id !== iconId).map(id => `${gameId}-${id}`),
    } : undefined,
  }
}

const modifiers: NonNullable<Game['modifiers']> = {
  blessing: [
    { id: 'lethal-company-b1', iconId: 'b1', name: 'Reduce the primary objective’s sales requirement by $150.',
      effect: { ...sales, delta: -150 } },
    { id: 'lethal-company-b2', iconId: 'b2', name: 'You may reroll 1 secondary objective.', effect: { kind: 'reroll-secondary' } },
    { id: 'lethal-company-b3', iconId: 'b3', name: 'You may restart once for free. Restarting resets all objective progress.' },
  ],
  curse: [
    { id: 'lethal-company-c1', iconId: 'c1', name: 'Increase the primary objective’s sales requirement by $150.',
      effect: { ...sales, delta: 150 } },
    { id: 'lethal-company-c2', iconId: 'c2', name: 'You cannot visit Easy moons.' },
    { id: 'lethal-company-c3', iconId: 'c3', name: 'You must only enter facilities through Fire Exits.' },
    { id: 'lethal-company-c4', iconId: 'c4', name: 'You must visit a moon with a weather condition whenever possible.' },
    { id: 'lethal-company-c5', iconId: 'c5', name: 'You must leave every moon before 7 PM.',
      compatibility: { excludesObjectives: ['lethal-company-n1'] } },
  ],
}

export const lethalCompany: Game = {
  id: gameId,
  name: 'Lethal Company',
  emblem: 'gem',
  color: '#FF781F',
  primaryDifficultyScale: { prefix: sales.prefix, defaults: targets, label: 'Scrap Sales Requirement ($)', min: 1, input: 'number' },
  hasStretchObjectives: true,
  hasTimedObjectives: false,
  normalObjectiveChances: { timed: 0, stretch: 10 },
  modifiers,
  sampleModifiers: {
    blessing: modifiers.blessing.map(({ name }) => name),
    curse: modifiers.curse.map(({ name }) => name),
  },
  objectives: [
    primary('easy'),
    primary('normal'),
    primary('hard'),
    secondary('e1', 'easy', 'Kill a Hoarding Bug.'),
    secondary('e2', 'easy', 'Unlock at least 2 doors with a Lockpicker.'),
    secondary('e3', 'easy', 'Purchase and equip a new suit.'),
    secondary('e4', 'easy', 'Enter Offense’s Fire Exit using an Extension Ladder.'),
    secondary('e5', 'easy', 'Lure a Hygrodere to a playing Boombox.'),
    secondary('n1', 'normal', 'Transport scrap from a facility to the ship after 10 PM.'),
    secondary('n2', 'normal', 'Retrieve a Beehive.'),
    secondary('n3', 'normal', 'Enter all 3 Fire Exits on March.'),
    secondary('n4', 'normal', 'Visit all 3 interior types (Factory, Mansion, Mineshaft).'),
    secondary('n5', 'normal', 'Visit a paid moon. (Excluding Embrion)'),
    secondary('h1', 'hard', 'Stun and kill at least 3 enemies.'),
    secondary('h2', 'hard', 'Fly from the ship to a facility entrance using a Jetpack without touching the ground.'),
    secondary('h3', 'hard', 'Enter a facility using the Inverse Teleporter at least 3 times.'),
    secondary('h4', 'hard', 'Kill at least 2 Thumpers or Spiders.'),
    secondary('h5', 'hard', 'Retrieve an Apparatus from Embrion.'),
    {
      id: 'lethal-company-s1', iconId: 's1', gameId, category: 'secondary', kind: 'stretch', difficulty: 'normal',
      description: 'Retrieve at least X two-handed scrap items.', thresholds: [6, 8, 10, 12],
      milestoneUnit: { suffix: ' items' },
    },
  ],
}
