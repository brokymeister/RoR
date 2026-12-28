import type { Game, Modifier, Objective, Stage } from '../types/run'
import { draw, preferUnseenObjectives, replaceObjective, replacements } from './generation.ts'
import { basePoints, type Run } from './run.ts'
import { adjustPrimaryDescription, primaryEffect } from './primaryAdjustments.ts'

export function presentedPrimary(stage: Stage): Objective {
  const { primary } = stage
  let { description } = primary
  const variant = stage.modifiers.find(m => m.effect?.kind === 'choose-primary-variant')?.selectedVariant
  const applied = { blessing: Number(variant !== undefined), curse: 0 }
  if (variant && primary.variant && variant !== primary.variant) {
    const start = description.lastIndexOf(primary.variant)
    if (start >= 0) {
      description = description.slice(0, start) + variant + description.slice(start + primary.variant.length)
    }
  }
  for (const [index, modifier] of stage.modifiers.entries()) {
    const before = description
    description = adjustPrimaryDescription(description, primaryEffect(primary, stage.modifiers, modifier, index))
    if (before !== description) applied[modifier.kind]++
  }
  return !applied.blessing && !applied.curse ? primary : {
    ...primary, variant: variant ?? primary.variant, description,
    ...(applied.blessing && { blessing: appliedModifierLabel('Blessing', applied.blessing) }),
    ...(applied.curse && { curse: appliedModifierLabel('Curse', applied.curse) }),
  }
}

function appliedModifierLabel(label: string, count: number) {
  return count > 1 ? `${label} (x${count}) applied` : `${label} applied`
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
  const [replacement] = draw(preferUnseenObjectives(stage, reductionPool(stage, blessing, target)), 1, random)
  const unboosted = { ...target, preservedPoints: undefined }
  // A replaced stretch pays the standard reward for its assigned tier.
  const reward = unboosted.category === 'secondary' && unboosted.kind === 'stretch'
    ? basePoints({ ...unboosted, kind: 'normal' }) : basePoints(unboosted)
  replaceObjective(stage, target, {
    ...replacement!, blessing: blessing.name, preservedPoints: reward,
    originalDifficulty: target.difficulty, rerolled: target.rerolled,
  })
  blessing.applied = true
  delete run.attempt.marks[target.id]
  return true
}
