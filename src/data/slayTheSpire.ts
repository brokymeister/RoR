import type { Game, Objective, ObjectiveDifficulty } from '../types/run'

const gameId = 'slay-the-spire'
const characters = ['Ironclad', 'Silent', 'Defect', 'Watcher']
const ascensions = { easy: 1, normal: 6, hard: 14 }
const primaryDescription = (character: string, ascension: number) =>
  `Beat Act 3 as The ${character} on Ascension ${ascension}.`

function secondary(iconId: string, difficulty: ObjectiveDifficulty, description: string,
  compatibility?: Objective['compatibility']): Objective {
  return {
    id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'normal',
    difficulty, description, ...(compatibility && { compatibility }),
  }
}

const ascensionAdjustment = { kind: 'adjust-primary-number', prefix: ' on Ascension ', min: 0, max: 20 } as const
const modifiers: NonNullable<Game['modifiers']> = {
  blessing: [
    {
      id: `${gameId}-b1`, iconId: 'b1', name: 'Decrease the primary objective’s Ascension requirement by 1 level.',
      effect: { ...ascensionAdjustment, delta: -1 },
    },
    {
      id: `${gameId}-b2`, iconId: 'b2', name: 'Choose to play as any character.',
      effect: { kind: 'choose-primary-variant' },
    },
    { id: `${gameId}-b3`, iconId: 'b3', name: 'You may enable Heirloom in Custom Mode.' },
    { id: `${gameId}-b4`, iconId: 'b4', name: 'You may enable Flight in Custom Mode.' },
  ],
  curse: [
    {
      id: `${gameId}-c1`, iconId: 'c1', name: 'Increase the primary objective’s Ascension requirement by 1 level.',
      effect: { ...ascensionAdjustment, delta: 1 },
    },
    { id: `${gameId}-c2`, iconId: 'c2', name: 'Enable Binary in Custom Mode.' },
    { id: `${gameId}-c3`, iconId: 'c3', name: 'Enable Night Terrors and Terminal in Custom Mode.' },
    {
      id: `${gameId}-c4`, iconId: 'c4', name: 'Enable Cursed Run in Custom Mode.',
      compatibility: { excludesObjectives: [`${gameId}-e5`, `${gameId}-s1`] },
    },
    { id: `${gameId}-c5`, iconId: 'c5', name: 'You must take a path with the most Elites possible in each Act.' },
  ],
}

export const slayTheSpire: Game = {
  hasStretchObjectives: true,
  hasTimedObjectives: true,
  primaryDifficultyScale: { ...ascensionAdjustment, label: 'Ascension', defaults: ascensions },
  id: gameId,
  name: 'Slay the Spire',
  emblem: 'spire',
  color: '#C75B68',
  primaryVariantLabel: 'character',
  primaryArtwork: Object.fromEntries(characters.map(character =>
    [`The ${character}`, `/assets/games/slaythespire/characters/${character}.webp`])),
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
    secondary('e1', 'easy', 'Obtain the Ruby key.'),
    secondary('e2', 'easy', 'Obtain the Sapphire key.'),
    secondary('e3', 'easy', 'Discard at least 4 potions.'),
    secondary('e4', 'easy', 'End the run with at least 3 colorless cards in your deck.'),
    secondary('e5', 'easy', 'Visit at least 10 event rooms.'),
    secondary('n1', 'normal', 'Obtain the Emerald key.'),
    secondary('n2', 'normal', 'Finish the run with no more than 16 cards in your deck.',
      { excludesObjectives: [`${gameId}-s2`] }),
    secondary('n3', 'normal', 'Defeat at least 1 Elite without losing HP.'),
    secondary('n4', 'normal', 'Gain at least 50 block in a single turn.'),
    secondary('n5', 'normal', 'Finish the run with at least 3 copies of the same card. (Excluding starter cards)'),
    secondary('h1', 'hard', 'Defeat at least 1 boss without losing HP.'),
    secondary('h2', 'hard', 'Reach the Corrupt Heart encounter at the end of Act 4.'),
    secondary('h3', 'hard', 'Finish the run with no more than 2 powers in your deck.'),
    secondary('h4', 'hard', 'Smith at no more than 3 Rest Sites throughout the run.'),
    secondary('h5', 'hard', "Enable all other characters' card pools in Custom Mode. Finish the run with at most 3 cards from your own pool."),
    {
      id: `${gameId}-s1`, iconId: 's1', gameId, category: 'secondary', kind: 'stretch', difficulty: 'normal',
      description: 'Defeat at least X Elites throughout the run.',
      thresholds: [6, 8, 10, 12], milestoneUnit: { suffix: ' Elites' },
    },
    {
      id: `${gameId}-s2`, iconId: 's2', gameId, category: 'secondary', kind: 'stretch', difficulty: 'normal',
      description: 'Finish the run with at least X cards in your deck.',
      thresholds: [28, 30, 32, 34], milestoneUnit: { suffix: ' cards' },
    },
    {
      id: `${gameId}-t1`, iconId: 't1', gameId, category: 'secondary', kind: 'timed', difficulty: 'normal',
      description: 'Beat Act 3 within 45 minutes.',
    },
  ],
}
