export type RunLength = 3 | 4 | 5
export type ObjectiveDifficulty = 'easy' | 'normal' | 'hard'
export type PrimaryLevels = Partial<Record<ObjectiveDifficulty, number>>
export type PrimaryDifficultyScale = {
  prefix: string
  defaults: Record<ObjectiveDifficulty, string | number>
} & ({ options: readonly string[] } | { label: string; min: number; max?: number; input?: 'number' })
export type ObjectiveMark = boolean | number | undefined
export type ObjectiveBoost = 'Small Dice' | 'Large Dice' | 'Double Tag'
type ResultOption = { label: string; points: number; tone?: 'win' | 'lose' }
type Compatibility = {
  excludesObjectives?: string[]
  excludesPrimaryVariant?: string[]
  excludesPrimaryDifficulty?: ObjectiveDifficulty[]
  requiresSecondaryDifficulty?: ObjectiveDifficulty[]
}
export type Objective = {
  rerolled?: boolean
  id: string
  gameId: string
  description: string
  artwork?: string
  iconId?: string
  blessing?: string
  curse?: string
  variant?: string
  compatibility?: Compatibility
  easier?: string
  family?: string
  easiest?: string
  originalDifficulty?: ObjectiveDifficulty
  preservedPoints?: number
  boosts?: ObjectiveBoost[]
  transmutations?: number
  difficulty: ObjectiveDifficulty
} & (
  | { category: 'primary'; placements?: ResultOption[]; matchResults?: ResultOption[] }
  | { category: 'secondary'; kind: 'normal' }
  | { category: 'secondary'; kind: 'stretch'; thresholds: number[]; milestoneUnit?: { prefix?: string; suffix?: string } }
  | { category: 'secondary'; kind: 'timed' }
)

export type NormalObjectiveChances = { timed: number; stretch: number }

export interface Modifier {
  pendingReveal?: boolean
  iconId?: string
  artworkId?: string
  rerolled?: boolean
  id?: string
  artwork?: string
  compatibility?: Compatibility
  effect?: { kind: 'choose-primary-variant' } | { kind: 'reduce-secondary' } | { kind: 'reroll-secondary' } |
    { kind: 'adjust-primary-number'; prefix: string; delta: number; min?: number; max?: number } |
    { kind: 'adjust-primary-option'; prefix: string; options: string[]; delta: number; fixedOptions?: string[] } |
    { kind: 'replace-primary-text'; replacements: Record<string, string> }
  selectedVariant?: string
  applied?: boolean
  kind: "blessing" | "curse"
  name: string
  stackedName?: string
  points: number
}

export interface Game {
  sampleModifiers: Record<Modifier['kind'], string[]>
  modifiers?: Record<Modifier['kind'], Omit<Modifier, 'kind' | 'points' | 'rerolled'>[]>
  id: string
  name: string
  emblem: 'cards' | 'spire' | 'gem' | 'banner' | 'rain' | 'crown'
  color: string
  hasStretchObjectives: boolean
  hasTimedObjectives: boolean
  nonFailablePrimary?: boolean
  noPrimaryFailurePenalty?: boolean
  primaryDifficultyScale?: PrimaryDifficultyScale
  primaryAttemptDefaults?: Record<ObjectiveDifficulty, number>
  primaryDifficultyLabels?: Record<ObjectiveDifficulty, string>
  normalObjectiveChances?: NormalObjectiveChances
  primaryArtwork?: Record<string, string>
  primaryVariantLabel?: 'character' | 'starting deck' | 'class' | 'survivor' | 'King' | 'Gungeoneer' | 'recipe'
  groupVariantsByDifficulty?: boolean
  objectives: Objective[]
}

export interface Stage {
  replacedObjectiveIds?: string[]
  replacedModifierIds?: string[]
  // An empty list means the game is open. Slots stay open across objective replacements.
  // Presence marks the game and its objectives as revealed.
  revealedSlots?: number[]
  backgroundSequence?: number
  modifiers: Modifier[]
  game: Game
  primary: Objective
  secondary: Objective[]
}
