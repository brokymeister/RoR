import type { RunLength } from '../types/run'

export const levels = [0, 1, 2, 3, 4, 5] as const
export type Ascension = typeof levels[number]
const percentages = [100, 110, 120, 130, 150, 200] as const

export function rules(level: Ascension) {
  return {
    scorePercent: percentages[level],
    blessingPercent: level >= 1 ? 10 : 20,
    cursePercent: 20,
    slots: 3,
    weights: level >= 4 ? { easy: 15, normal: 45, hard: 40 }
      : level >= 2 ? { easy: 15, normal: 65, hard: 20 }
      : { easy: 30, normal: 50, hard: 20 },
    secondaryPenaltyPercent: level >= 3 ? 75 : 50,
    cursePercentPerFailure: level >= 5 ? 25 : 0
  }
}

export function startingRetries(length: RunLength) {
  return length === 3 ? 1 : 2
}
