import { levels, rules, type Ascension } from '../data/ascensions.ts'
import { items } from '../data/items.ts'
import { games, reserveGame } from '../data/games.ts'
import { totals, greedBonus, type Run } from '../engine/run.ts'
import type { Objective, RunLength } from '../types/run'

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

function refreshDescription(objective: Objective, catalog: Objective[]) {
  const current = catalog.find(entry => entry.id === objective.id && entry.difficulty === objective.difficulty)
  if (current && objective.originalDifficulty === undefined) objective.description = current.description
}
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
    for (const game of [...data.active.stages.map(stage => stage.game), data.active.reserve]) {
      if (game && 'stretchChance' in game && typeof game.stretchChance === 'number' && !game.normalObjectiveChances) {
        game.normalObjectiveChances = { timed: 0, stretch: game.stretchChance * 100 }
      }
      const current = [...games, reserveGame].find(entry => entry.id === game?.id)
      if (!game || !current) continue
      for (const objective of game.objectives) refreshDescription(objective, current.objectives)
      if (current.retiredModifierIds) game.retiredModifierIds = current.retiredModifierIds
      for (const kind of ['blessing', 'curse'] as const) {
        for (const definition of game.modifiers?.[kind] ?? []) {
          const latest = current.modifiers?.[kind].find(entry => entry.id === definition.id)
          if (latest) {
            definition.iconId = latest.iconId
            if (latest.artworkId === undefined) delete definition.artworkId
            else definition.artworkId = latest.artworkId
            if (latest.effect?.kind === 'choose-primary-variant' || definition.name.startsWith('Reduce the primary objective’s ')) {
              definition.name = latest.name
            }
          }
        }
      }
    }
    for (const stage of data.active.stages.slice(data.active.results.length)) {
      for (const objective of [stage.primary, ...stage.secondary]) refreshDescription(objective, stage.game.objectives)
      for (const modifier of stage.modifiers) {
        if (modifier.effect?.kind !== 'choose-primary-variant' && !modifier.name.startsWith('Reduce the primary objective’s ')) continue
        const definition = stage.game.modifiers?.blessing.find(entry => entry.id === modifier.id)
        if (definition) modifier.name = definition.name
      }
      const retired = stage.game.retiredModifierIds
      if (retired) stage.modifiers = stage.modifiers.filter(modifier => !modifier.id || !retired.includes(modifier.id))
    }
    const relics = [
      ...wallet.relics,
      ...(phase.kind === 'starter' ? phase.choices : []),
      ...(phase.kind === 'shop' ? phase.stock.map(offer => offer.item) : []),
      ...(phase.kind === 'loot' ? [phase.relic] : []),
    ]
    for (const item of relics) item.name = currentRelicName(item.name)
    const consumables = [
      ...wallet.inventory,
      data.active.pendingGift,
      ...(phase.kind === 'shop' ? phase.stock.map(offer => offer.item) : []),
      ...(phase.kind === 'loot' ? [phase.consumable] : []),
    ]
    for (const item of consumables) {
      if (item?.name !== 'Wildcard' && item?.name !== 'Transmutation Stone') continue
      const current = items.find(entry => entry.name === item.name)!
      item.price = current.price
      item.description = current.description
    }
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
