import { owns, addBowObjective } from './relics.ts'
import type { Objective, Stage } from '../types/run'
import { drawObjective, drawWithinDifficulty, generateStage, replacements, unusedObjectives } from './generation.ts'
import { basePoints, review, type Run } from './run.ts'
import { items } from '../data/items.ts'
import { addModifier, applyModifierItem, modifierMenu } from './modifiers.ts'
import { compatible } from './compatibility.ts'
import { primaryAdjustmentsFit } from './primaryAdjustments.ts'

// Both the picker and the commit path use the same eligibility checks.
export function objectiveChoices(stage: Stage, item: string, targetId: string): Objective[] {
  const active = [stage.primary, ...stage.secondary]
  const target = active.find(o => o.id === targetId)
  if (!target) return []
  switch (item) {
    case 'Primary Scroll':
      return target.category === 'primary' ? replacements(stage, targetId) : []
    case 'Secondary Scroll':
      return target.category === 'secondary' ? replacements(stage, targetId) : []
    case 'Wildcard':
      return replacements(stage, targetId).filter(o => o.difficulty === target.difficulty)
    case 'Transmutation Stone': {
      if (!target.easier || target.difficulty === 'easy' ||
          active.some(o => o.description === target.easier)) return []
      const easier: Objective = {
        ...target, description: target.easier, easier: target.easiest, easiest: undefined,
        difficulty: target.difficulty === 'hard' ? 'normal' : 'easy',
        originalDifficulty: target.originalDifficulty ?? target.difficulty,
        preservedPoints: basePoints(target)
      }
      const changed = easier.category === 'primary' ? { ...stage, primary: easier } : {
        ...stage, secondary: stage.secondary.map(o => o.id === targetId ? easier : o),
      }
      return compatible(changed) && (easier.category !== 'primary' || primaryAdjustmentsFit(changed)) ? [easier] : []
    }
    case 'Dice':
    case 'Golden Dice':
      return target.category === 'secondary' && !target.boost ? [{ ...target, boost: item }] : []
    default:
      return []
  }
}

export function wildcardChoices(run: Run, stage: Stage, slot: number) {
  const offer = run.wildcardOffers?.find(o => o.slot === slot)
  if (!offer) return undefined
  const eligible = objectiveChoices(stage, 'Wildcard', offer.targetId)
  const options = offer.choices.flatMap(id => eligible.filter(o => o.id === id))
  if (options.length) return { targetId: offer.targetId, options }
}

export function rollWildcard(run: Run, slot: number, targetId: string, random = Math.random) {
  const stage = run.stages[run.results.length]
  if (run.phase.kind !== 'stage' || !stage || run.wallet.inventory[slot]?.name !== 'Wildcard' ||
      wildcardChoices(run, stage, slot)) return false
  const pool = objectiveChoices(stage, 'Wildcard', targetId)
  if (!pool.length) return false
  const choices: string[] = []
  for (let i = 0; i < Math.min(3, pool.length); i++) {
    const remaining = pool.filter(o => !choices.includes(o.id))
    choices.push(drawWithinDifficulty(remaining, random, stage.game.normalObjectiveChances).id)
  }
  run.wildcardOffers = [...(run.wildcardOffers ?? []).filter(o => o.slot !== slot), { slot, targetId, choices }]
  return true
}

export function removeInventoryItem(run: Run, slot: number) {
  if (!run.wallet.inventory[slot]) return
  run.wallet.inventory.splice(slot, 1)
  if (run.wildcardOffers) {
    run.wildcardOffers = run.wildcardOffers.filter(o => o.slot !== slot)
      .map(o => o.slot > slot ? { ...o, slot: o.slot - 1 } : o)
  }
}

export function canSwap(run: Run) {
  return run.phase.kind === 'stage' && !!run.reserve &&
    !run.stages.some(stage => stage.game.id === run.reserve?.id)
}

export function useItem(run: Run, slot: number, targetId = '', choiceId = '', random = Math.random) {
  const current = review(run)
  const item = run.wallet.inventory[slot]
  if (!current || item?.kind !== 'consumable') return false
  const log = { stage: run.results.length + 1, attempt: run.attempt.number, name: item.name }
  const { stage } = current
  if (item.name === 'Mystery Box') {
    const pool = items.filter(i => i.kind === 'consumable' && i.name !== item.name)
    const prize = pool[Math.floor(random() * pool.length)]
    if (!prize) return false
    run.usedItems.push(log)
    run.wallet.inventory[slot] = prize
    return true
  } else if (item.name === 'Retry Ticket') {
    run.ticketRetries++
  } else if (item.name === 'Bounty Contract') {
    const pool = unusedObjectives(stage, 'secondary')
    if (!pool.length) return false
    const extra = drawObjective(pool, run.ascension, random, stage.game.normalObjectiveChances)
    stage.secondary.push({ ...extra, boost: 'Bounty Contract' })
  } else if (item.name === 'Broken Compass') {
    if (!run.reserve || !canSwap(run)) return false
    const next = generateStage(run.reserve, random, run.ascension, run.results.length === run.length - 1)
    if (owns(run.wallet, 'Hunting Bow')) addBowObjective(next, run.ascension, random)
    next.primary = { ...next.primary, rerolled: true }
    next.secondary = next.secondary.map(o => ({ ...o, rerolled: true }))
    for (const m of stage.modifiers) {
      if (!addModifier(next, m.kind, random, m.points, true)) return false
    }
    run.reserve = stage.game
    run.stages[run.results.length] = next
    run.attempt.marks = {}
    run.wildcardOffers = undefined
  } else if (modifierMenu(run, item.name)) {
    if (!applyModifierItem(run, item.name, targetId, random)) return false
  } else {
    const options = objectiveChoices(stage, item.name, targetId)
    if (!options.length) return false
    const offer = item.name === 'Wildcard' ? wildcardChoices(run, stage, slot) : undefined
    let replacement = item.name === 'Wildcard'
      ? (offer?.targetId === targetId ? offer.options.find(o => o.id === choiceId) : undefined)
      : options.length === 1 ? options[0] : drawObjective(options, run.ascension, random, stage.game.normalObjectiveChances)
    if (!replacement) return false
    if (item.name.endsWith(' Scroll')) replacement = { ...replacement, rerolled: true }
    if (stage.primary.id === targetId) stage.primary = replacement
    else stage.secondary = stage.secondary.map(o => o.id === targetId ? replacement : o)
    if (item.name !== 'Dice' && item.name !== 'Golden Dice') delete run.attempt.marks[targetId]
  }
  run.usedItems.push(log)
  removeInventoryItem(run, slot)
  return true
}
