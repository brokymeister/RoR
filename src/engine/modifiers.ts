import { curseRevealed, curseValue } from './relics.ts'
import type { Run } from './run'
import { presentedPrimary } from './blessings.ts'
import type { Modifier, Stage } from '../types/run'

import { remaining, addModifier, modifierKey } from './modifierDraw.ts'
export { addModifier } from './modifierDraw.ts'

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
        reason: 'No modifiers available to reroll'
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
        reason: convert && curses.length ? 'No new blessings available' : 'No active curses'
      }
    }
  }
}

export function addStageModifier(run: Run, kind: Modifier['kind'], random = Math.random, points?: number) {
  const stage = run.stages[run.results.length]
  if (!stage || run.phase.kind !== 'stage') return false
  const before = presentedPrimary(stage).description
  if (!addModifier(stage, kind, random, points)) return false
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
  stage.modifiers.splice(index, 1)
  stage.replacedModifierIds = [...new Set([...stage.replacedModifierIds ?? [], modifierKey(stage.game.id, old.kind, old)])]
  if (before !== presentedPrimary(stage).description) delete run.attempt.marks[stage.primary.id]
  return true
}
