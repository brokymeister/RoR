import type { Game, Objective, ObjectiveDifficulty } from '../types/run'

const gameId = 'risk-of-rain-2'
const survivors = [
  'Commando', 'Huntress', 'Bandit', 'MUL-T', 'Engineer', 'Artificer', 'Mercenary', 'REX',
  'Loader', 'Acrid', 'Captain', 'Railgunner', 'Void Fiend', 'Seeker', 'CHEF', 'False Son',
  'Operator', 'Drifter',
]
const difficulties = { easy: 'Drizzle', normal: 'Rainstorm', hard: 'Monsoon' }
const difficultyOptions = Object.values(difficulties)

function secondary(iconId: string, difficulty: ObjectiveDifficulty, description: string): Objective {
  return { id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'normal', difficulty, description }
}

const modifiers: NonNullable<Game['modifiers']> = {
  blessing: [
    {
      id: `${gameId}-b1`, iconId: 'b1', name: 'Decrease the primary objective’s difficulty requirement by 1 level.',
      effect: { kind: 'adjust-primary-option', prefix: ' on ', options: difficultyOptions, delta: -1 },
    },
    {
      id: `${gameId}-b2`, iconId: 'b2', name: 'You may choose to play as any Survivor.',
      effect: { kind: 'choose-primary-variant' },
    },
    {
      id: `${gameId}-b3`, iconId: 'b3', name: 'You may enable the Artifact of Command.',
      compatibility: { excludesObjectives: [`${gameId}-e2`, `${gameId}-s2`] },
    },
  ],
  curse: [
    {
      id: `${gameId}-c1`, iconId: 'c1', name: 'Increase the primary objective’s difficulty requirement by 1 level.',
      effect: { kind: 'adjust-primary-option', prefix: ' on ', options: difficultyOptions, delta: 1 },
    },
    { id: `${gameId}-c2`, iconId: 'c2', name: 'You must enable the Artifact of Frailty.' },
    { id: `${gameId}-c3`, iconId: 'c3', name: 'You must enable the Artifact of Honor.' },
    { id: `${gameId}-c4`, iconId: 'c4', name: 'You must enable the Artifact of Spite.' },
    { id: `${gameId}-c5`, iconId: 'c5', name: 'You must enable the Artifact of Evolution.' },
  ],
}

export const riskOfRain2: Game = {
  hasStretchObjectives: true,
  hasTimedObjectives: true,
  primaryDifficultyLabels: difficulties,
  id: gameId,
  name: 'Risk of Rain 2',
  emblem: 'rain',
  color: '#68b5e8',
  primaryVariantLabel: 'survivor',
  primaryArtwork: Object.fromEntries([
    ...difficultyOptions.map(difficulty =>
      [difficulty, `/assets/games/riskofrain2/difficulties/${difficulty.toLowerCase()}.webp`]),
    ...survivors.map(survivor =>
      [survivor, `/assets/games/riskofrain2/survivors/${survivor.replaceAll(' ', '_')}.png`]),
  ]),
  modifiers,
  sampleModifiers: {
    blessing: modifiers.blessing.map(({ name }) => name),
    curse: modifiers.curse.map(({ name }) => name),
  },
  objectives: [
    ...(Object.keys(difficulties) as ObjectiveDifficulty[]).flatMap(difficulty =>
      survivors.map((variant): Objective => ({
        id: `${gameId}-${difficulty}-${variant.toLowerCase().replaceAll(' ', '-')}`,
        gameId, category: 'primary', difficulty, variant,
        description: `Defeat Mithrix or Obliterate as ${variant} on ${difficulties[difficulty]}.`,
      }))),
    secondary('e1', 'easy', 'Use the same Shrine of Blood 3 times.'),
    secondary('e2', 'easy', 'Print at the same 3D Printer at least 6 times.'),
    secondary('e3', 'easy', 'Obtain at least 4 unique Lunar items.'),
    secondary('e4', 'easy', 'Use at least 2 Cauldrons.'),
    secondary('e5', 'easy', 'Defeat the teleporter boss before the teleporter reaches 30% charge without leaving its charging radius.'),
    secondary('n1', 'normal', 'Obtain the guaranteed Legendary item on Stage 4.'),
    secondary('n2', 'normal', 'Complete an entire stage without using one of your 4 active skills.'),
    secondary('n3', 'normal', 'Defeat the Stage 1 teleporter boss without picking up any items.'),
    secondary('n4', 'normal', 'Complete the Trial of Metamorphosis.'),
    secondary('n5', 'normal', 'Complete the Void Fields at any point after clearing Stage 4.'),
    secondary('h1', 'hard', 'Use a Shrine of Order at least once.'),
    secondary('h2', 'hard', 'Defeat Mithrix after looping at least once.'),
    secondary('h3', 'hard', 'Open the Timed Security Chest on Rallypoint Delta.'),
    secondary('h4', 'hard', 'Complete the first 5 stages without activating equipment.'),
    secondary('h5', 'hard', 'Complete the Trial of Vengeance.'),
    {
      id: `${gameId}-s1`, iconId: 's1', gameId, category: 'secondary', kind: 'stretch', difficulty: 'normal',
      description: 'Repair at least X drones or turrets combined.',
      thresholds: [5, 7, 9, 11], milestoneUnit: { suffix: ' drones or turrets' },
    },
    {
      id: `${gameId}-s2`, iconId: 's2', gameId, category: 'secondary', kind: 'stretch', difficulty: 'normal',
      description: 'Scrap at least X items.',
      thresholds: [12, 15, 18, 21], milestoneUnit: { suffix: ' items' },
    },
    {
      id: `${gameId}-t1`, iconId: 't1', gameId, category: 'secondary', kind: 'timed', difficulty: 'normal',
      description: 'Reach Stage 6 within 40 minutes.',
    },
  ],
}
