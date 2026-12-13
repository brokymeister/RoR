import type { Stage } from '../types/run'

export function compatible({ primary, secondary, modifiers }: Stage) {
  const objectives = [primary, ...secondary]
  return [...objectives, ...modifiers.filter(m => !m.applied)].every(({ compatibility: rule }) => {
    if (!rule) return true
    return !objectives.some(o => rule.excludesObjectives?.includes(o.id)) &&
      !(primary.variant && rule.excludesPrimaryVariant?.includes(primary.variant)) &&
      !rule.excludesPrimaryDifficulty?.includes(primary.difficulty) &&
      (!rule.requiresSecondaryDifficulty ||
        secondary.some(o => rule.requiresSecondaryDifficulty?.includes(o.difficulty)))
  })
}
