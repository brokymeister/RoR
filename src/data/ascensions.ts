import type { RunLength } from '../types/run'

export const levels = [0, 1, 2, 3, 4, 5] as const
export type Ascension = typeof levels[number]
const percentages = [100, 110, 120, 135, 150, 200] as const

export function rules(level: Ascension) {
  return {
    scorePercent: percentages[level],
    blessingPercent: level >= 2 ? 10 : 20,
    slots: level >= 3 ? 2 : 3,
    weights: level === 0 ? { easy: 25, normal: 50, hard: 25 }
      : level >= 4 ? { easy: 10, normal: 50, hard: 40 }
      : { easy: 20, normal: 60, hard: 20 },
    guaranteedCurse: level >= 5
  }
}

export function startingRetries(length: RunLength, level: Ascension) {
  return (length === 5 ? 3 : 2) - Number(level >= 1)
}
