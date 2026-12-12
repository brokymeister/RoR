import { levels, rules, type Ascension } from '../data/ascensions.ts'
import { totals, greedBonus, type Run } from '../engine/run.ts'
import type { RunLength } from '../types/run'

export function record(run: Run, finished = Date.now()) {
  if (run.phase.kind !== 'finished' || run.results.length !== run.length)
    throw new Error('Only completed runs can be recorded.')
  const { results, length, ascension, retries, ticketRetries, usedItems, wallet } = run
  return {
    finished, results, length, ascension, retries, ticketRetries, usedItems,
    score: totals(run), greed: greedBonus(run), gold: wallet.gold,
    relics: wallet.relics.map(item => item.name),
    objectives: results.reduce((n, stage) => n + stage.outcomes.length, 0)
  }
}

export type Entry = ReturnType<typeof record>
export type Save = { active: Run | null; history: Entry[] }

export function rankings(history: Entry[], length: RunLength, level?: Ascension, count?: number) {
  return history.filter(r => r.length === length && (level === undefined || r.ascension === level)
    && (count === undefined || r.objectives === count))
    .sort((a, b) => b.score.total - a.score.total || b.finished - a.finished)
}

const key = 'ror.save.v1'
const currentRelicName = (name: string) => name === 'Golden Crown' ? 'Pristine Tiara' : name
const validResults = (run: Run | Entry) => [3, 4, 5].includes(run.length) &&
  levels.includes(run.ascension) && Array.isArray(run.usedItems) && Array.isArray(run.results) &&
  run.results.every(r => Number.isFinite(r.score) && Array.isArray(r.modifiers) &&
    Array.isArray(r.outcomes) && r.outcomes.every(o => o.objective?.id))

function validActive(run: Run) {
  if (!validResults(run) || run.results.length >= run.length || !run.attempt?.marks ||
      !Array.isArray(run.wallet?.inventory) || !Array.isArray(run.wallet.relics) ||
      !Array.isArray(run.stages) || run.stages.length !== run.length ||
      !run.stages.every(s => s.primary?.id && Array.isArray(s.secondary) && Array.isArray(s.modifiers)
        && Array.isArray(s.game?.objectives) && s.game.sampleModifiers)) return false
  switch (run.phase.kind) {
    case 'starter': return run.phase.choices.length === 3
    case 'shop': return run.phase.stock.every(offer => offer.item?.name)
    case 'loot': return !!run.phase.relic?.name
    case 'chest':
    case 'stage': return true
    default: return false
  }
}

// Keep the active slot and the completed list in one atomic localStorage write.
export function openSave(storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage) {
  let previous = storage.getItem(key)
  const data: Save = previous === null ? { active: null, history: [] } : JSON.parse(previous)
  if ((data.active !== null && !validActive(data.active)) || !Array.isArray(data.history) ||
      !data.history.every(r => validResults(r) && r.results.length === r.length &&
        Number.isFinite(r.score.total) && Array.isArray(r.relics))) throw new Error('Invalid save')
  for (const entry of data.history) entry.relics = entry.relics.map(currentRelicName)
  if (data.active) {
    const { wallet, phase } = data.active
    wallet.baseSlots = rules(data.active.ascension).slots
    const relics = [
      ...wallet.relics,
      ...(phase.kind === 'starter' ? phase.choices : []),
      ...(phase.kind === 'shop' ? phase.stock.map(offer => offer.item) : []),
      ...(phase.kind === 'loot' ? [phase.relic] : []),
    ]
    for (const item of relics) item.name = currentRelicName(item.name)
  }
  return {
    data,
    write(save: Save) {
      const next = JSON.stringify(save)
      if (next === previous) return
      if (storage.getItem(key) !== previous) throw new Error('Save changed in another tab')
      storage.setItem(key, next)
      previous = next
    }
  }
}
