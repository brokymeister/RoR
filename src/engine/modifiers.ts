import { curseRevealed, curseValue } from './relics.ts'
import type { Run } from './run'
import { presentedPrimary } from './blessings.ts'
import type { Modifier, Stage } from '../types/run'
import { isDefaultModifier } from './primaryAdjustments.ts'
import { recordModifiers } from './runStats.ts'
import { games } from '../data/games.ts'

import { remaining, addModifier, modifierKey } from './modifierDraw.ts'
export { addModifier } from './modifierDraw.ts'

export function modifierStacks(modifiers: Modifier[]) {
  const stacks: Modifier[][] = []
  for (const modifier of modifiers) {
    const stack = isDefaultModifier(modifier.kind, modifier.iconId) || modifier.id === 'geometrydash-c3'
      ? stacks.find(([first]) => first?.kind === modifier.kind && first.iconId === modifier.iconId &&
          (first.id ?? first.name) === (modifier.id ?? modifier.name))
      : undefined
    if (stack) stack.push(modifier)
    else stacks.push([modifier])
  }
  return stacks.map(copies => {
    const first = copies[0]!
    return { first, copies, count: copies.length, name: stackedModifierName(first, copies.length) }
  })
}

function stackedModifierName(modifier: Modifier, count: number) {
  if (count === 1) return modifier.name
  // Older saves may predate the wording configured in the catalog.
  const template = modifier.stackedName ?? (modifier.id && games
    .flatMap(game => game.modifiers?.[modifier.kind] ?? [])
    .find(definition => definition.id === modifier.id)?.stackedName)
  if (template) return template.replaceAll('{count}', String(count))
  if (modifier.effect?.kind === 'adjust-primary-number') {
    const amount = Math.abs(modifier.effect.delta)
    const ending = `${amount}.`
    if (modifier.name.endsWith(` by ${ending}`) || modifier.name.endsWith(` by $${ending}`)) {
      return modifier.name.slice(0, -ending.length) + `${amount * count}.`
    }
  }
  if (modifier.id === 'stardew-valley-c1') {
    const hoursEarlier = 2 * (count - 1)
    const hour = (24 - hoursEarlier % 24) % 24
    const period = hour < 12 ? 'AM' : 'PM'
    return `You must go to bed before ${hour % 12 || 12}:00 ${period}.`
  }
  return modifier.name.replace(
    /\b(1|2|3)(x\b| (?:additional |extra )?(?:tiers?|levels?|Floors?|Antes?|Hearts?|days?|hours?|times?|attempts?|secondary objectives?|kills?|Totems?|chests?)\b)/,
    (_, amount: string, unit: string) => {
      const plural = unit === 'x' || unit.endsWith('s') ? unit : unit + 's'
      return Number(amount) * count + plural
    })
}

type Action = { target: string; label: string; note?: string }
type Menu = { actions: Action[]; reason: string }

const contractBonusWarning = (action: string, label: string) =>
  `${action} “${label}” removes its temporary bonus from Devil’s Contract.`

function modifierTargets(stage: Stage) {
  return stage.modifiers.map((modifier, index) => {
    const copies = stage.modifiers.filter(m => m.name === modifier.name)
    return copies.length === 1 ? { modifier, index, target: modifier.name, label: modifier.name } : {
      modifier, index, target: `modifier:${index}`, label: `${modifier.name} (${copies.indexOf(modifier) + 1}/${copies.length})`,
    }
  })
}

export function modifierMenu(run: Run, item: string): Menu | undefined {
  const stage = run.stages[run.results.length]
  if (!stage || run.phase.kind !== 'stage') return
  const single = (label: string, reason: string): Menu =>
    ({ actions: reason ? [] : [{ target: '', label }], reason })

  switch (item) {
    case 'Lucky Clover':
      return single('Generate a random blessing', remaining(stage, 'blessing').length ? '' : 'No blessings available')
    case 'Devil’s Contract':
      return single('Add a double-reward curse',
        remaining(stage, 'curse').length ? '' : 'No new curses available')
    case 'Unstable Scroll':
      return {
        actions: modifierTargets(stage).filter(({ modifier }) =>
          modifier.selectedVariant === undefined && remaining(stage, modifier.kind, modifier).length)
          .map(({ modifier, target, label }) => ({
            target, label: (modifier.kind === 'curse' ? 'Curse' : 'Blessing') + ' · ' + label,
            note: modifier.kind === 'curse' && modifier.points === 100 ? contractBonusWarning('Replacing', label) : undefined,
          })),
        reason: 'No curses or blessings available to reroll'
      }
    case 'Holy Water':
    case 'Holy Chalice': {
      const convert = item === 'Holy Chalice'
      const curses = modifierTargets(stage).filter(({ modifier }) => modifier.kind === 'curse')
      return {
        actions: curses.filter(({ modifier }) => !convert || remaining(stage, 'blessing', modifier).length)
          .map(({ modifier, target, label }) => ({
            target, label: (convert ? 'Convert' : 'Remove') + ' · ' + label + ' (lose ' + curseValue(run.wallet, modifier) + ' potential pts)',
            note: convert && modifier.points === 100 ? contractBonusWarning('Converting', label) : undefined,
          })),
        reason: convert && curses.length ? 'No compatible blessings available' : 'No active curses'
      }
    }
  }
}

export function addStageModifier(run: Run, kind: Modifier['kind'], random = Math.random, points?: number) {
  const stage = run.stages[run.results.length]
  if (!stage || run.phase.kind !== 'stage') return false
  const before = presentedPrimary(stage).description
  if (!addModifier(stage, kind, random, points)) return false
  recordModifiers(run.stats, stage.modifiers.slice(-1))
  if (before !== presentedPrimary(stage).description) delete run.attempt.marks[stage.primary.id]
  if (kind === 'curse') {
    if (stage.revealedSlots) curseRevealed(run.wallet)
    else stage.modifiers.at(-1)!.pendingReveal = true
  }
  return true
}

export function applyModifierItem(run: Run, item: string, target: string, random = Math.random) {
  const stage = run.stages[run.results.length]
  if (!stage || !modifierMenu(run, item)?.actions.some(a => a.target === target)) return false
  if (item === 'Lucky Clover') return addStageModifier(run, 'blessing', random)
  if (item === 'Devil’s Contract') return addStageModifier(run, 'curse', random, 100)

  const selection = modifierTargets(stage).find(entry => entry.target === target)
  if (!selection) return false
  const { index, modifier: old } = selection
  const before = presentedPrimary(stage).description
  // Keep the target in the stage until the replacement draw succeeds.
  const rerollPoints = old.kind === 'curse' && old.points === 100 ? 50 : old.points
  if (item === 'Unstable Scroll' && !addModifier(stage, old.kind, random, rerollPoints, true, old)) return false
  if (item === 'Holy Chalice' && !addModifier(stage, 'blessing', random, 0, false, old)) return false
  if (item === 'Holy Chalice' || item === 'Unstable Scroll') recordModifiers(run.stats, stage.modifiers.slice(-1))
  stage.modifiers.splice(index, 1)
  stage.replacedModifierIds = [...new Set([...stage.replacedModifierIds ?? [], modifierKey(stage.game.id, old.kind, old)])]
  if (before !== presentedPrimary(stage).description) delete run.attempt.marks[stage.primary.id]
  return true
}
