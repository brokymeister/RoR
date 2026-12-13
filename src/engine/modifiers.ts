import { curseAcquired, curseValue } from './relics.ts'
import type { Run } from './run'
import { presentedPrimary } from './blessings.ts'

import { remaining, addModifier } from './modifierDraw.ts'
export { addModifier } from './modifierDraw.ts'

type Action = { target: string; label: string }
type Menu = { actions: Action[]; reason: string }

export function modifierMenu(run: Run, item: string): Menu | undefined {
  const stage = run.stages[run.results.length]
  if (!stage || run.phase.kind !== 'stage') return
  const single = (label: string, reason: string): Menu =>
    ({ actions: reason ? [] : [{ target: '', label }], reason })

  switch (item) {
    case 'Lucky Clover':
      return single('Guarantee next blessing', run.results.length + 1 >= run.length
        ? 'No chests remaining' : run.guaranteedBlessing ? 'Blessing already guaranteed' : '')
    case 'Devil’s Contract':
      return single('Add a double-reward curse',
        remaining(stage, 'curse').length ? '' : 'No new curses available')
    case 'Unstable Scroll':
      return {
        actions: stage.modifiers.filter(m => m.selectedVariant === undefined && remaining(stage, m.kind, m).length)
          .map(m => ({ target: m.name, label: 'Reroll ' + m.kind + ' · ' + m.name })),
        reason: 'No modifiers available to reroll'
      }
    case 'Holy Water':
    case 'Holy Chalice': {
      const convert = item === 'Holy Chalice'
      if (convert && !remaining(stage, 'blessing').length)
        return { actions: [], reason: 'No new blessings available' }
      return {
        actions: stage.modifiers.filter(m => m.kind === 'curse').map(m => ({
          target: m.name, label: (convert ? 'Convert' : 'Remove') + ' · ' + m.name + ' (lose ' + curseValue(run.wallet, m) + ' potential pts)'
        })),
        reason: 'No active curses'
      }
    }
  }
}

export function applyModifierItem(run: Run, item: string, target: string, random = Math.random) {
  const stage = run.stages[run.results.length]
  if (!stage || !modifierMenu(run, item)?.actions.some(a => a.target === target)) return false
  if (item === 'Lucky Clover') {
    run.guaranteedBlessing = true
    return true
  }
  if (item === 'Devil’s Contract') {
    const before = presentedPrimary(stage).description
    if (!addModifier(stage, 'curse', random, 100)) return false
    if (before !== presentedPrimary(stage).description) delete run.attempt.marks[stage.primary.id]
    curseAcquired(run)
    return true
  }

  const index = stage.modifiers.findIndex(m => m.name === target)
  const old = stage.modifiers[index]
  if (!old) return false
  const before = presentedPrimary(stage).description
  // Draw before removing the target so a reroll cannot return the same modifier.
  if (item === 'Unstable Scroll' && !addModifier(stage, old.kind, random, old.points, true, old)) return false
  if (item === 'Holy Chalice' && !addModifier(stage, 'blessing', random)) return false
  stage.modifiers.splice(index, 1)
  if (before !== presentedPrimary(stage).description) delete run.attempt.marks[stage.primary.id]
  return true
}
