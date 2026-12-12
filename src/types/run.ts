export type RunLength = 3 | 4 | 5
type ObjectiveDifficulty = 'easy' | 'normal' | 'hard'
export type Objective = {
  rerolled?: boolean
  id: string
  gameId: string
  description: string
  easier?: string
  family?: string
  easiest?: string
  originalDifficulty?: ObjectiveDifficulty
  preservedPoints?: number
  boost?: 'Dice' | 'Golden Dice' | 'Bounty Contract'
  difficulty: ObjectiveDifficulty
} & (
  | { category: 'primary' }
  | { category: 'secondary'; kind: 'normal' }
  | { category: 'secondary'; kind: 'stretch'; thresholds: number[] }
  | { category: 'secondary'; kind: 'timed'; seconds: number }
)

export interface Modifier {
  rerolled?: boolean
  kind: "blessing" | "curse"
  name: string
  points: number
}

export interface Game {
  sampleModifiers: Record<Modifier["kind"], string[]>
  id: string
  name: string
  emblem: 'cards' | 'spire' | 'gem' | 'banner' | 'rain' | 'crown'
  color: string
  objectives: Objective[]
}

export interface Stage {
  // An empty list means the game is open. Slots stay open across objective replacements.
  // Presence marks the game and its objectives as revealed. Older saves may list individual slots.
  revealedSlots?: number[]
  modifiers: Modifier[]
  game: Game
  primary: Objective
  secondary: Objective[]
}
