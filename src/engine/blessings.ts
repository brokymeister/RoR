import type { Game, Modifier, Objective, Stage } from '../types/run'
import { draw, replacements } from './generation.ts'
import { basePoints, type Run } from './run.ts'

export function presentedPrimary(stage: Stage): Objective {
  const { primary } = stage
  let { description } = primary
  const variant = stage.modifiers.find(m => m.effect?.kind === 'choose-primary-variant')?.selectedVariant
  let blessing = variant !== undefined
  let curse = false
  if (variant && primary.variant && variant !== primary.variant) {
    const start = description.lastIndexOf(primary.variant)
    if (start >= 0) {
      description = description.slice(0, start) + variant + description.slice(start + primary.variant.length)
    }
  }
  for (const { effect, kind } of stage.modifiers) {
    const before = description
    if (effect?.kind === 'replace-primary-text') {
      for (const [from, to] of Object.entries(effect.replacements)) description = description.replace(from, to)
    } else if (effect?.kind === 'adjust-primary-number') {
      const prefixIndex = description.indexOf(effect.prefix)
      if (prefixIndex >= 0) {
        const start = prefixIndex + effect.prefix.length
        description = description.slice(0, start) + description.slice(start).replace(/^\d+/, number =>
          String(Math.min(effect.max ?? Infinity, Math.max(effect.min ?? -Infinity, Number(number) + effect.delta))))
      }
    } else if (effect?.kind === 'adjust-primary-option') {
      const prefixIndex = description.indexOf(effect.prefix)
      if (prefixIndex >= 0) {
        const start = prefixIndex + effect.prefix.length
        const index = effect.options.findIndex(option => description.startsWith(option, start))
        const current = effect.options[index]
        const replacement = effect.options[index + effect.delta]
        if (current && replacement) {
          description = description.slice(0, start) + replacement + description.slice(start + current.length)
        }
      }
    }
    if (before !== description) {
      if (kind === 'blessing') blessing = true
      else curse = true
    }
  }
  return !blessing && !curse ? primary : {
    ...primary, variant: variant ?? primary.variant, description,
    ...(blessing && { blessing: 'Blessing applied' }), ...(curse && { curse: 'Curse applied' }),
  }
}

export function primaryVariants(game: Game) {
  return [...new Set(game.objectives.flatMap(o => o.category === 'primary' && o.variant ? [o.variant] : []))]
}

export function choosePrimaryVariant(run: Run, blessing: Modifier, variant: string) {
  const stage = run.stages[run.results.length]
  if (run.phase.kind !== 'stage' || !stage?.modifiers.includes(blessing) ||
      blessing.effect?.kind !== 'choose-primary-variant' || blessing.selectedVariant !== undefined ||
      !primaryVariants(stage.game).includes(variant)) return false
  const before = presentedPrimary(stage).description
  blessing.selectedVariant = variant
  if (before !== presentedPrimary(stage).description) delete run.attempt.marks[stage.primary.id]
  return true
}

function reductionPool(stage: Stage, blessing: Modifier, target: Objective) {
  if (target.difficulty === 'easy') return []
  const difficulty = target.difficulty === 'hard' ? 'normal' : 'easy'
  const modifiers = stage.modifiers.filter(m => m !== blessing)
  return replacements({ ...stage, modifiers }, target.id).filter(o =>
    o.category === 'secondary' && o.kind === 'normal' && o.difficulty === difficulty)
}

export function reductionTargets(stage: Stage, blessing: Modifier) {
  if (blessing.applied || blessing.effect?.kind !== 'reduce-secondary') return []
  return stage.secondary.filter(o => reductionPool(stage, blessing, o).length > 0)
}

export function reduceSecondary(run: Run, blessing: Modifier, targetId: string, random = Math.random) {
  const stage = run.stages[run.results.length]
  if (run.phase.kind !== 'stage' || !stage?.modifiers.includes(blessing)) return false
  const target = reductionTargets(stage, blessing).find(o => o.id === targetId)
  if (!target) return false
  const [replacement] = draw(reductionPool(stage, blessing, target), 1, random)
  // A replaced stretch pays the standard reward for its assigned tier.
  const reward = target.category === 'secondary' && target.kind === 'stretch'
    ? basePoints({ ...target, kind: 'normal' }) : basePoints(target)
  stage.secondary = stage.secondary.map(o => o === target ? {
    ...replacement, blessing: blessing.name, preservedPoints: reward,
    originalDifficulty: target.originalDifficulty ?? target.difficulty, boost: target.boost,
  } : o)
  blessing.applied = true
  delete run.attempt.marks[target.id]
  return true
}
