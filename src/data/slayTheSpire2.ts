import type { Game, Objective, ObjectiveDifficulty } from '../types/run'

const gameId = 'sts2'
const characterArtwork = {
  Ironclad: 'ironclad.webp',
  Silent: 'silent%20sts2.webp',
  Regent: 'regent%20sts2.webp',
  Necrobinder: 'necrobinder.webp',
  Defect: 'defect.webp',
  Fool: 'fool.webp',
}
const characters = Object.keys(characterArtwork)
const ascensions = { easy: 1, normal: 5, hard: 8 } as const
const primaryDescription = (character: string, ascension: number) =>
  `Beat Act 3 as The ${character} on Ascension ${ascension}.`

function secondary(iconId: string, difficulty: ObjectiveDifficulty, description: string,
  excludes: string[] = []): Objective {
  return {
    id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'normal',
    difficulty, description,
    ...(excludes.length && { compatibility: { excludesObjectives: excludes.map(id => `${gameId}-${id}`) } }),
  }
}

function stretch(iconId: string, description: string, thresholds: number[], suffix: string): Objective {
  return {
    id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'stretch',
    difficulty: 'normal', description, thresholds, milestoneUnit: { suffix },
  }
}

const modifiers: NonNullable<Game['modifiers']> = {
  blessing: [
    {
      id: 'sts2-b1', iconId: 'b1', name: 'Decrease the primary objective’s Ascension requirement by 1 level.',
      effect: { kind: 'adjust-primary-number', prefix: ' on Ascension ', delta: -1, min: 0, max: 10 },
    },
    {
      id: 'sts2-b2', iconId: 'b2', name: 'Choose to play as any character.',
      effect: { kind: 'choose-primary-variant' },
    },
    { id: 'sts2-b3', iconId: 'b3', name: 'You may restart the run once for free after viewing Neow’s starting options.' },
    { id: 'sts2-b4', iconId: 'b4', name: 'You may enable Flight in Custom Mode.' },
  ],
  curse: [
    {
      id: 'sts2-c1', iconId: 'c1', name: 'Increase the primary objective’s Ascension requirement by 1 level.',
      effect: { kind: 'adjust-primary-number', prefix: ' on Ascension ', delta: 1, min: 0, max: 10 },
    },
    { id: 'sts2-c2', iconId: 'c2', name: 'Enable Cursed Run in Custom Mode.' },
    {
      id: 'sts2-c3', iconId: 'c3', name: 'Do not skip any card rewards during Act 1.',
      compatibility: { excludesObjectives: ['sts2-n2'] },
    },
    {
      id: 'sts2-c4', iconId: 'c4', name: 'You must take a path with the most Elites possible in each Act.',
      compatibility: { excludesObjectives: ['sts2-s1', 'sts2-e3'] },
    },
    { id: 'sts2-c5', iconId: 'c5', name: 'Enable Night Terrors and Terminal in Custom Mode.' },
  ],
}

export const slayTheSpire2: Game = {
  hasStretchObjectives: true,
  hasTimedObjectives: true,
  primaryDifficultyScale: { prefix: ' on Ascension ', label: 'Ascension', min: 0, max: 10, defaults: ascensions },
  id: gameId,
  name: 'Slay the Spire 2',
  emblem: 'spire',
  color: '#c69af4',
  normalObjectiveChances: { timed: 5, stretch: 10 },
  primaryVariantLabel: 'character',
  primaryArtwork: Object.fromEntries(Object.entries(characterArtwork).map(([character, filename]) =>
    [`The ${character}`, `/assets/games/slaythespire2/characters/${filename}`])),
  modifiers,
  sampleModifiers: {
    blessing: modifiers.blessing.map(({ name }) => name),
    curse: modifiers.curse.map(({ name }) => name),
  },
  objectives: [
    ...(Object.keys(ascensions) as ObjectiveDifficulty[]).flatMap(difficulty =>
      characters.map((character): Objective => ({
        id: `${gameId}-act-3-a${ascensions[difficulty]}-${character.toLowerCase()}`,
        gameId, category: 'primary', difficulty, variant: `The ${character}`,
        description: primaryDescription(character, ascensions[difficulty]),
        easier: difficulty === 'hard' ? primaryDescription(character, ascensions.normal) :
          difficulty === 'normal' ? primaryDescription(character, ascensions.easy) : undefined,
        easiest: difficulty === 'hard' ? primaryDescription(character, ascensions.easy) : undefined,
      }))),
    secondary('e1', 'easy', 'Win a combat within 2 turns.'),
    secondary('e2', 'easy', 'Finish the run with at least 3 colorless cards in your deck.'),
    secondary('e3', 'easy', 'Visit at least 10 event rooms.'),
    secondary('e4', 'easy', 'Discard at least 4 potions.'),
    secondary('e5', 'easy', 'End a turn with no cards in your hand.'),
    secondary('n1', 'normal', 'Skip at least 2 relics from Elites or Treasure rooms.'),
    secondary('n2', 'normal', 'Finish the run with no more than 20 cards in your deck.', ['s2']),
    secondary('n3', 'normal', 'Gain at least 50 Block in a single turn.'),
    secondary('n4', 'normal', 'Defeat at least 1 elite without losing HP.'),
    secondary('n5', 'normal', 'Reach the maximum hand size through card draw during a single turn.'),
    secondary('h1', 'hard', 'Defeat at least 1 boss without losing HP.'),
    secondary('h2', 'hard', 'Finish the run with no basic Strike cards in your deck.'),
    secondary('h3', 'hard', 'Finish the run with no more than 2 powers in your deck.'),
    secondary('h4', 'hard', 'Smith at no more than 3 Rest Sites throughout the run.'),
    secondary('h5', 'hard', "Enable all other characters' card pools in Custom Mode. Finish the run with at most 3 cards from your own pool."),
    stretch('s1', 'Defeat at least X Elites throughout the run.', [6, 8, 10, 12], ' Elites'),
    stretch('s2', 'Finish the run with at least X cards in your deck.', [30, 35, 40, 45], ' cards'),
    stretch('s3', 'Finish the run with at least X upgraded cards in your deck.', [9, 12, 15, 18], ' upgraded cards'),
    {
      id: 'sts2-t1', iconId: 't1', gameId, category: 'secondary', kind: 'timed',
      difficulty: 'normal', description: 'Finish the run within 45 minutes.',
    },
  ],
}
