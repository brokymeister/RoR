import type { Game, Objective, ObjectiveDifficulty } from '../types/run'

const gameId = 'enterthegungeon'
const gungeoneers = ['Convict', 'Hunter', 'Marine', 'Pilot', 'Bullet', 'Robot', 'Paradox']
const sprites = Object.fromEntries(gungeoneers.map(name =>
  [name, `/assets/games/enterthegungeon/gungeoneers/${name.toLowerCase()}.gif`]))
const chambers = { easy: 4, normal: 5, hard: 6 } as const
const primaryDescription = (variant: string, chamber: number) => `Beat Chamber ${chamber} as The ${variant}.`

function secondary(iconId: string, difficulty: ObjectiveDifficulty, description: string,
  compatibility?: Objective['compatibility']) {
  return { id: `${gameId}-${iconId}`, iconId, gameId, category: 'secondary', kind: 'normal', difficulty, description, compatibility } as const
}

function stretch(iconId: string, description: string, thresholds: number[], suffix: string): Objective {
  return { ...secondary(iconId, 'normal', description), kind: 'stretch', thresholds, milestoneUnit: { suffix } }
}

const modifiers: NonNullable<Game['modifiers']> = {
  blessing: [
    { id: `${gameId}-b1`, iconId: 'b1', name: 'Receive 1 additional attempt. Retrying resets all objective progress.' },
    { id: `${gameId}-b2`, iconId: 'b2', name: 'You may choose to play as any Gungeoneer.',
      effect: { kind: 'choose-primary-variant' } },
  ],
  curse: [
    { id: `${gameId}-c1`, iconId: 'c1', name: 'You must destroy the first 2 chests you encounter.' },
    { id: `${gameId}-c2`, iconId: 'c2', name: 'You must waste all your Blanks at the start of each Chamber.' },
    { id: `${gameId}-c3`, iconId: 'c3', name: 'You cannot purchase keys in the shop.' },
    { id: `${gameId}-c4`, iconId: 'c4', name: 'You cannot interact with shrines.' },
  ],
}

export const enterTheGungeon: Game = {
  id: gameId,
  name: 'Enter the Gungeon',
  emblem: 'gem',
  color: '#EABB2D',
  primaryVariantLabel: 'Gungeoneer',
  // Older active runs still refer to The Bullet by the name of its weapon.
  primaryArtwork: { ...sprites, Blasphemy: sprites.Bullet },
  hasStretchObjectives: true,
  hasTimedObjectives: true,
  normalObjectiveChances: { timed: 5, stretch: 10 },
  modifiers,
  sampleModifiers: {
    blessing: modifiers.blessing.map(({ name }) => name),
    curse: modifiers.curse.map(({ name }) => name),
  },
  objectives: [
    ...(Object.keys(chambers) as ObjectiveDifficulty[]).flatMap(difficulty =>
      gungeoneers.map((variant): Objective => ({
        id: `${gameId}-${difficulty}-${variant === 'Bullet' ? 'blasphemy' : variant.toLowerCase()}`,
        gameId, category: 'primary', difficulty, variant,
        description: primaryDescription(variant, chambers[difficulty]),
        easier: difficulty === 'hard' ? primaryDescription(variant, chambers.normal) :
          difficulty === 'normal' ? primaryDescription(variant, chambers.easy) : undefined,
        easiest: difficulty === 'hard' ? primaryDescription(variant, chambers.easy) : undefined,
      }))),
    secondary('e1', 'easy', 'Enter the Oubliette and defeat Blobulord.', { excludesObjectives: [`${gameId}-h2`] }),
    secondary('e2', 'easy', 'Activate a Synergy.'),
    secondary('e3', 'easy', 'Collect at least 4 pieces of Junk.'),
    secondary('e4', 'easy', 'Knock at least 5 enemies into pits.'),
    secondary('e5', 'easy', 'Visit every single room of a Chamber.'),
    secondary('n1', 'normal', 'Defeat 2 bosses without using Blanks.'),
    secondary('n2', 'normal', 'Enter the R&G Dept and defeat Agunim.', { excludesPrimaryDifficulty: ['easy'] }),
    secondary('n3', 'normal', 'Clear 5 consecutive combat rooms without taking damage.'),
    secondary('n4', 'normal', 'Discover at least 3 secret rooms.'),
    secondary('n5', 'normal', 'Clear a combat room using only dodge roll damage.'),
    secondary('h1', 'hard', 'Beat a Chamber without replenishing ammo, picking up items, or buying anything.'),
    secondary('h2', 'hard', 'Enter the Abbey of the True Gun and defeat the Old King.'),
    secondary('h3', 'hard', 'Enter the Resourceful Rat’s Lair and defeat the Resourceful Rat.'),
    secondary('h4', 'hard', 'Defeat 2 bosses without dodge rolling.'),
    secondary('h5', 'hard', 'Beat Chamber 2 using only your starting gun.'),
    stretch('s1', 'Obtain at least X Master Rounds.', [1, 2, 3, 4], ' Master Rounds'),
    stretch('s2', 'Have at least X different guns.', [6, 9, 12, 15], ' guns'),
    stretch('s3', 'Have at least X shells.', [100, 150, 200, 250], ' shells'),
    { ...secondary('t1', 'normal', 'Complete the primary objective within 45 minutes.'), kind: 'timed' },
  ],
}
