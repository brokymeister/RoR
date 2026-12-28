import { requiredLevels } from '../data/geometryDash.ts'
import type { Modifier, Stage } from '../types/run'

function increasingStarLimit(primary: Stage['primary']) {
  return 10 - (requiredLevels[primary.difficulty] - 1)
}

export function canApplyStarSequence(primary: Stage['primary'], description: string) {
  const stars = description.match(/at least (\d+) Stars?/)?.[1]
  return Number(stars) <= increasingStarLimit(primary)
}

// Only cap increases after c4. Earlier curses must still qualify for c4 on their own.
export function primaryEffect(primary: Stage['primary'], modifiers: Modifier[],
  { id, effect }: Pick<Modifier, 'id' | 'effect'>, index = modifiers.length) {
  if (id === 'geometrydash-c3' && effect?.kind === 'adjust-primary-number' &&
      modifiers.some((m, i) => i < index && m.id === 'geometrydash-c4')) {
    return { ...effect, max: increasingStarLimit(primary) }
  }
  return effect
}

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

export function meetsAttemptMinimum(primary: Stage['primary'], description: string) {
  if (primary.gameId !== 'geometrydash') return true
  const attempts = description.match(/within (\d+) total attempts?/)?.[1]
  return Number(attempts) >= requiredLevels[primary.difficulty]
}

export function primaryAdjustmentsFit({ primary, modifiers }: Stage) {
  let description = primary.description
  return modifiers.every((modifier, index) => {
    const { kind, iconId, id } = modifier
    if (id === 'geometrydash-c4' && !canApplyStarSequence(primary, description)) return false
    const effect = primaryEffect(primary, modifiers, modifier, index)
    if (!primaryAdjustmentFits(description, effect)) {
      return (isDefaultModifier(kind, iconId) || id === 'geometrydash-c3') && primaryAdjustmentAtBound(description, effect)
    }
    description = adjustPrimaryDescription(description, effect)
    return meetsAttemptMinimum(primary, description)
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
