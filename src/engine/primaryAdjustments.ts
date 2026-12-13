import type { Modifier, Stage } from '../types/run'

export function primaryAdjustmentFits(description: string, effect: Modifier['effect']) {
  return (effect?.kind !== 'adjust-primary-number' && effect?.kind !== 'adjust-primary-option') ||
    adjustPrimaryDescription(description, effect) !== description
}

export function primaryAdjustmentsFit({ primary, modifiers }: Stage) {
  let description = primary.description
  return modifiers.every(({ effect }) => {
    if (!primaryAdjustmentFits(description, effect)) return false
    description = adjustPrimaryDescription(description, effect)
    return true
  })
}

export function adjustPrimaryDescription(description: string, effect: Modifier['effect']) {
  if (effect?.kind === 'replace-primary-text') {
    for (const [from, to] of Object.entries(effect.replacements)) description = description.replace(from, to)
    return description
  }
  if (effect?.kind !== 'adjust-primary-number' && effect?.kind !== 'adjust-primary-option') return description
  const prefixIndex = description.indexOf(effect.prefix)
  if (prefixIndex < 0) return description
  const start = prefixIndex + effect.prefix.length
  const requirement = description.slice(start)
  if (effect.kind === 'adjust-primary-number') {
    return description.slice(0, start) + requirement.replace(/^\d+/, number =>
      String(Math.min(effect.max ?? Infinity, Math.max(effect.min ?? -Infinity, Number(number) + effect.delta))))
  }
  const index = effect.options.findIndex(option => requirement.startsWith(option))
  const current = effect.options[index]
  const replacement = effect.options[index + effect.delta]
  return current && replacement ? description.slice(0, start) + replacement + requirement.slice(current.length) : description
}
