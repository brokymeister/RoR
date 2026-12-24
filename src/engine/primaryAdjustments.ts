import type { Modifier, Stage } from '../types/run'

export function primaryAdjustmentFits(description: string, effect: Modifier['effect']) {
  return (effect?.kind !== 'adjust-primary-number' && effect?.kind !== 'adjust-primary-option' && effect?.kind !== 'replace-primary-text') ||
    adjustPrimaryDescription(description, effect) !== description
}

export function primaryAdjustmentAtBound(description: string, effect: Modifier['effect']) {
  if (effect?.kind !== 'adjust-primary-number' && effect?.kind !== 'adjust-primary-option') return false
  const prefixIndex = description.indexOf(effect.prefix)
  if (prefixIndex < 0) return false
  const requirement = description.slice(prefixIndex + effect.prefix.length)
  if (effect.kind === 'adjust-primary-number') {
    const number = requirement.match(/^\d+/)?.[0]
    return number !== undefined && ((effect.delta < 0 && Number(number) === effect.min) ||
      (effect.delta > 0 && Number(number) === effect.max))
  }
  const index = effect.options.findIndex(option => requirement.startsWith(option))
  const next = index + effect.delta
  return !!effect.fixedOptions?.some(option => requirement.startsWith(option)) ||
    (index >= 0 && (next < 0 || next >= effect.options.length))
}

export function isDefaultModifier(kind: Modifier['kind'], iconId?: string) {
  return iconId === (kind === 'blessing' ? 'b1' : 'c1')
}

export function primaryAdjustmentsFit({ primary, modifiers }: Stage) {
  let description = primary.description
  return modifiers.every(({ effect, kind, iconId }) => {
    if (!primaryAdjustmentFits(description, effect)) {
      return isDefaultModifier(kind, iconId) && primaryAdjustmentAtBound(description, effect)
    }
    description = adjustPrimaryDescription(description, effect)
    return true
  })
}

export function formatPrimaryCounts(description: string) {
  return description.replace(/\b(\d+) (Star|total attempt)s?\b/g,
    (_, count, unit) => `${count} ${unit}${count === '1' ? '' : 's'}`)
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
    return formatPrimaryCounts(description.slice(0, start) + requirement.replace(/^\d+/, number =>
      String(Math.min(effect.max ?? Infinity, Math.max(effect.min ?? -Infinity, Number(number) + effect.delta)))))
  }
  const index = effect.options.findIndex(option => requirement.startsWith(option))
  const current = effect.options[index]
  const replacement = effect.options[index + effect.delta]
  return current && replacement ? description.slice(0, start) + replacement + requirement.slice(current.length) : description
}
