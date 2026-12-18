import type { Game, Objective, ObjectiveDifficulty } from '../types/run'

const gameId = 'tiny-rogues'
const classes = [
  'Alchemist', 'Bandit', 'Barbarian', 'Bard', 'Chaos', 'Cleric', 'Cyborg', 'Dancer',
  'Demon Hunter', 'Deprived', 'Doppelganger', 'Dragoon', 'Druid', 'Esper', 'Gunslinger',
  'Jester', 'Knight', 'Monk', 'Mystic', 'Necromancer', 'Ninja', 'Paladin', 'Pirate',
  'Pyromancer', 'Ranger', 'Samurai', 'Soldier', 'Sorcerer', 'Super Hero', 'The Hero',
  'Thief', 'Wanderer', 'Warrior', 'Wizard',
]
const cinders = { easy: 2, normal: 8, hard: 14 } as const
const primaryDescription = (variant: string, cinder: number) =>
  `Beat Floor 12 as ${variant} on Cinder ${cinder}.`

function secondary(iconId: string, difficulty: ObjectiveDifficulty, description: string,
  compatibility?: Objective['compatibility']): Objective {
  return { id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'normal', difficulty, description, compatibility }
}

const modifiers: NonNullable<Game['modifiers']> = {
  blessing: [
    {
      id: 'tiny-rogues-b1', iconId: 'b1', name: 'Decrease the primary objective’s Cinder requirement by 1 level.',
      effect: { kind: 'adjust-primary-number', prefix: ' on Cinder ', delta: -1, min: 0, max: 16 },
    },
    {
      id: 'tiny-rogues-b2', iconId: 'b2', name: 'Decrease the primary objective’s floor requirement by 1 level.',
      effect: { kind: 'adjust-primary-number', prefix: 'Beat Floor ', delta: -1, min: 1 },
    },
    {
      id: 'tiny-rogues-b3', iconId: 'b3', name: 'Choose to play as any class.',
      effect: { kind: 'choose-primary-variant' },
    },
  ],
  curse: [
    {
      id: 'tiny-rogues-c1', iconId: 'c1', name: 'Increase the primary objective’s Cinder requirement by 1 level.',
      effect: { kind: 'adjust-primary-number', prefix: ' on Cinder ', delta: 1, min: 0, max: 16 },
    },
    { id: 'tiny-rogues-c2', iconId: 'c2', name: 'Select a cursed reward room whenever one is available.' },
    { id: 'tiny-rogues-c3', iconId: 'c3', name: 'Enter every available room where Gold can be spent and spend as much Gold as possible.' },
    { id: 'tiny-rogues-c4', iconId: 'c4', name: 'Disable the Revive Mastery perk before starting the run.' },
    { id: 'tiny-rogues-c5', iconId: 'c5', name: 'Disable any 5 Mastery perks before starting the run.' },
  ],
}

export const tinyRogues: Game = {
  hasStretchObjectives: true,
  hasTimedObjectives: true,
  primaryDifficultyScale: { prefix: ' on Cinder ', label: 'Cinder', min: 0, max: 16, defaults: cinders },
  id: gameId,
  name: 'Tiny Rogues',
  emblem: 'gem',
  color: '#E89A55',
  primaryVariantLabel: 'class',
  primaryArtwork: Object.fromEntries(classes.map(name =>
    [name, `/assets/games/tinyrogues/characters/${name.replaceAll(' ', '_')}.gif`])),
  normalObjectiveChances: { timed: 5, stretch: 10 },
  modifiers,
  sampleModifiers: {
    blessing: modifiers.blessing.map(({ name }) => name),
    curse: modifiers.curse.map(({ name }) => name),
  },
  objectives: [
    ...(Object.keys(cinders) as ObjectiveDifficulty[]).flatMap(difficulty =>
      classes.map((variant): Objective => ({
        id: `${gameId}-floor-12-c${cinders[difficulty]}-${variant.toLowerCase().replaceAll(' ', '-')}`,
        gameId, category: 'primary', difficulty, variant,
        description: primaryDescription(variant, cinders[difficulty]),
        easier: difficulty === 'hard' ? primaryDescription(variant, cinders.normal) :
          difficulty === 'normal' ? primaryDescription(variant, cinders.easy) : undefined,
        easiest: difficulty === 'hard' ? primaryDescription(variant, cinders.easy) : undefined,
      }))),
    secondary('e1', 'easy', 'Defeat at least 1 boss without taking damage.', { excludesObjectives: ['tiny-rogues-h2'] }),
    secondary('e2', 'easy', 'Bomb at least 6 chests or Shrines in total.'),
    secondary('e3', 'easy', 'Have at least 4 Potion buffs active simultaneously.'),
    secondary('e4', 'easy', 'Finish the run with a complete equipment set equipped.'),
    secondary('e5', 'easy', 'Finish the run with every equipment slot occupied and at least 1 active companion.'),
    secondary('n1', 'normal', 'Complete at least 1 floor without dashing.'),
    secondary('n2', 'normal', 'Finish the run with at least 4 points in both Good and Evil alignment.'),
    secondary('n3', 'normal', 'Finish the run with 1 of your core stats below 5 points.'),
    secondary('n4', 'normal', 'Clear at least 1 floor with each weapon type (Melee, Ranged, Magic).'),
    secondary('n5', 'normal', 'Replace at least 1 Trait using Obsidian Dice.'),
    secondary('h1', 'hard', 'Fully upgrade the Broken Hero Sword.'),
    secondary('h2', 'hard', 'Complete at least 4 floors without taking damage.'),
    secondary('h3', 'hard', 'Finish the run with every Trait in the same category.'),
    secondary('h4', 'hard', 'Finish the run without entering any armories.'),
    secondary('h5', 'hard', 'Finish the run having 100% chance for any 1 hit type (Ruthless, Lethal, Sneaky, Critical, Lucky, Cursed, Crushing).'),
    {
      id: 'tiny-rogues-s1', iconId: 's1', gameId, category: 'secondary', kind: 'stretch', difficulty: 'normal',
      description: 'Hold at least X gold at any point during the run.',
      thresholds: [100, 125, 150, 175], milestoneUnit: { suffix: ' gold' },
    },
    {
      id: 'tiny-rogues-s2', iconId: 's2', gameId, category: 'secondary', kind: 'stretch', difficulty: 'normal',
      description: 'Have at least X points in a single core attribute.',
      thresholds: [30, 35, 40, 45], milestoneUnit: { suffix: ' points' },
    },
    {
      id: 'tiny-rogues-t1', iconId: 't1', gameId, category: 'secondary', kind: 'timed', difficulty: 'normal',
      description: 'Finish the run within 50 minutes.',
    },
  ],
}
