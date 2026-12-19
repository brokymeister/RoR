import type { Game, Objective, ObjectiveDifficulty } from '../types/run'

const gameId = 'valorant'

function weaponObjectives(difficulty: ObjectiveDifficulty, prefix: string, weapons: string[]): Objective[] {
  return weapons.map((weapon, index) => {
    const iconId = prefix + (index + 1)
    return {
      id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'normal',
      difficulty, description: `Get 10 kills with the ${weapon}.`,
    }
  })
}

const modifiers: NonNullable<Game['modifiers']> = {
  blessing: [
    { id: 'valorant-b1', iconId: 'b1', name: 'Gain 1 additional attempt. Retrying resets all objective progress.' },
  ],
  curse: [
    { id: 'valorant-c1', iconId: 'c1', name: 'You must get your first 3 kills with the Classic.' },
    { id: 'valorant-c2', iconId: 'c2', name: 'You must walk whenever moving. Running is prohibited.' },
  ],
}

export const valorant: Game = {
  hasStretchObjectives: false,
  hasTimedObjectives: false,
  nonFailablePrimary: true,
  id: gameId,
  name: 'Valorant',
  emblem: 'gem',
  color: '#FF4655',
  normalObjectiveChances: { timed: 0, stretch: 0 },
  modifiers,
  sampleModifiers: {
    blessing: modifiers.blessing.map(({ name }) => name),
    curse: modifiers.curse.map(({ name }) => name),
  },
  objectives: [
    {
      id: 'valorant-p1', iconId: 'p1', gameId, category: 'primary', difficulty: 'normal',
      description: 'Play a game of Deathmatch. Earn points based on your final placement.',
      placements: [
        { label: '1st–3rd', points: 150 },
        { label: '4th–6th', points: 100 },
        { label: '7th–9th', points: 50 },
        { label: '10th–12th', points: 0, tone: 'lose' },
      ],
    },
    ...weaponObjectives('easy', 'e', ['Vandal', 'Phantom', 'Operator', 'Warden', 'Odin']),
    ...weaponObjectives('normal', 'n', ['Stinger', 'Spectre', 'Bulldog', 'Guardian', 'Ares']),
    ...weaponObjectives('hard', 'h', ['Sheriff', 'Frenzy', 'Bandit', 'Marshal', 'Bucky']),
  ],
}
