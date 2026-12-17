import { levels, rules, type Ascension } from '../data/ascensions.ts'
import { items, type Item } from '../data/items.ts'
import { games } from '../data/games.ts'
import { generateStage } from '../engine/generation.ts'
import { addModifier } from '../engine/modifierDraw.ts'
import { totals, type Run } from '../engine/run.ts'
import { canOfferRelic, capacity, curseRevealed } from '../engine/relics.ts'
import type { Wallet } from '../engine/shop'
import type { Game, Objective, RunLength, Stage } from '../types/run'

export function record(run: Run, finished = Date.now()) {
  if (run.phase.kind !== 'finished' || run.results.length !== run.length)
    throw new Error('Only completed runs can be recorded.')
  const { results, length, ascension, retries, ticketRetries, usedItems, discardedItems, wallet, interludes, strippedMode } = run
  return {
    finished, results, length, ascension, retries, ticketRetries, usedItems,
    ...(interludes && { interludes }),
    ...(discardedItems && { discardedItems }),
    ...(strippedMode && { strippedMode }),
    score: totals(run), gold: wallet.gold,
    relics: wallet.relics.map(item => item.name),
    objectives: results.reduce((n, stage) => n + stage.outcomes.length, 0)
  }
}

export type Entry = ReturnType<typeof record> & { greed?: number }
export type Save = { active: Run | null; history: Entry[]; backgroundCycles?: Record<string, number> }

export function revealStage(stage: Stage, backgroundCycles: NonNullable<Save['backgroundCycles']>, wallet?: Wallet) {
  if (stage.backgroundSequence === undefined) {
    const sequence = backgroundCycles[stage.game.id] ?? 0
    stage.backgroundSequence = sequence
    backgroundCycles[stage.game.id] = sequence + 1
  }
  stage.revealedSlots ??= []
  if (wallet) {
    for (const modifier of stage.modifiers) {
      if (modifier.kind !== 'curse' || !modifier.pendingReveal) continue
      delete modifier.pendingReveal
      curseRevealed(wallet)
    }
  }
}

export function rankings(history: Entry[], length?: RunLength, level?: Ascension, count?: number) {
  return history.filter(r => (length === undefined || r.length === length) && (level === undefined || r.ascension === level)
    && (count === undefined || r.objectives === count))
    .sort((a, b) => b.score.total - a.score.total || b.finished - a.finished)
}

const key = 'ror.save.v1'
const updatedBlessingIds = new Set([
  'balatro-first-blind-restart', 'guildrun-b2', 'sts2-b3', '9kings-b3', 'muck-b2', 'minecraft-b1',
  'league-of-legends-b1',
])
const relicSuccessors: Record<string, string> = {
  'Traveling Merchant’s Tote': 'Loyalty Card',
  Backpack: 'Utility Belt',
  'Golden Tooth': 'Money Tree',
  'Phoenix Feather': '1-Up Mushroom',
  'Black Heart': 'Blood Money',
  'Evil Tome': 'Necronomicon',
  'Golden Crown': 'Flawless Diamond',
  'Pristine Tiara': 'Flawless Diamond',
  'King’s Scepter': 'Checkered Flag',
  Excalibur: 'Black Belt',
  'Scholar’s Lens': 'Eraser',
}

function refreshItem(item: Item) {
  const name = item.kind === 'relic' ? relicSuccessors[item.name] ?? item.name : item.name
  return items.find(entry => entry.name === name && entry.kind === item.kind)
}

function renamedPrimaryId(id: string) {
  return id.replace(/(^|:)((?:minecraft|stardew-valley)-)([nh])e([1-3])$/, '$1$2p$3$4')
}

function refreshPrimaryId(objective: Objective) {
  const id = renamedPrimaryId(objective.id)
  if (id === objective.id) return
  objective.id = id
  objective.iconId = id.slice(id.lastIndexOf('-') + 1)
}

function refreshDescription(objective: Objective, catalog: Objective[]) {
  const current = catalog.find(entry => entry.id === objective.id && entry.difficulty === objective.difficulty)
  if (current && objective.originalDifficulty === undefined) objective.description = current.description
  if (current?.category === 'primary' && current.placements && objective.category === 'primary') {
    objective.placements = current.placements
  }
  if (current?.category === 'primary' && current.matchResults && objective.category === 'primary') {
    objective.matchResults = current.matchResults
  }
  if (current?.id === 'sts2-e1' || current?.id === 'sts2-h5') delete objective.compatibility
  if (current?.id === 'league-of-legends-h2') objective.compatibility = current.compatibility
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
    case 'loot': return Number.isFinite(run.phase.gold) && (!run.phase.relic || !!run.phase.relic.name)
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
  for (const run of [...data.history, ...(data.active ? [data.active] : [])]) {
    for (const result of run.results) {
      for (const { objective } of result.outcomes) refreshPrimaryId(objective)
      const legacy = result as typeof result & { cursePoints?: number }
      if (legacy.cursePoints === undefined) continue
      const primary = result.outcomes.find(outcome => outcome.objective.category === 'primary')
      if (primary?.passed) primary.earned += legacy.cursePoints
      delete legacy.cursePoints
    }
  }
  if (data.active) {
    const active = data.active
    const { wallet, phase } = active
    active.attempt.marks = Object.fromEntries(Object.entries(active.attempt.marks)
      .map(([id, mark]) => [renamedPrimaryId(id), mark]))
    for (const offer of active.wildcardOffers ?? []) {
      offer.targetId = renamedPrimaryId(offer.targetId)
      offer.choices = offer.choices.map(renamedPrimaryId)
    }
    const legacy = active as Run & { reserve?: Game }
    const reserve = legacy.reserve
    const known = active.selectedGames ?? [...active.stages.map(stage => stage.game), ...(reserve ? [reserve] : [])]
    const selected = [...new Map(known.filter(game => game.id !== 'reserve').map(game => [game.id, game])).values()]
    active.selectedGames = selected.length ? selected : [games[0]!]
    if (reserve && reserve.id !== 'reserve' && !active.rerolledGameIds &&
        active.usedItems.some(item => item.name === 'Broken Compass')) {
      active.rerolledGameIds = [reserve.id]
    }
    delete legacy.reserve
    for (let index = active.results.length; index < active.stages.length; index++) {
      const stage = active.stages[index]!
      if (stage.game.id !== 'reserve') continue
      const replacement = generateStage(active.selectedGames[0]!, Math.random, active.ascension, index === active.length - 1)
      for (const modifier of stage.modifiers) {
        addModifier(replacement, modifier.kind, Math.random, modifier.points, modifier.rerolled)
      }
      active.stages[index] = replacement
      if (index === active.results.length) {
        active.attempt.marks = {}
        active.wildcardOffers = undefined
      }
    }
    for (const stage of data.active.stages) {
      refreshPrimaryId(stage.primary)
      if (stage.replacedObjectiveIds) stage.replacedObjectiveIds = stage.replacedObjectiveIds.map(renamedPrimaryId)
      if (stage.revealedSlots && stage.backgroundSequence === undefined) {
        revealStage(stage, data.backgroundCycles ??= {})
      }
    }
    wallet.baseSlots = rules(data.active.ascension).slots
    for (const game of [...active.stages.map(stage => stage.game), ...active.selectedGames]) {
      const current = games.find(entry => entry.id === game.id)
      if (!current) continue
      game.color = current.color
      if (current.normalObjectiveChances) game.normalObjectiveChances = current.normalObjectiveChances
      for (const objective of game.objectives) {
        refreshPrimaryId(objective)
        refreshDescription(objective, current.objectives)
      }
      if (current.retiredModifierIds) game.retiredModifierIds = current.retiredModifierIds
      for (const kind of ['blessing', 'curse'] as const) {
        for (const definition of game.modifiers?.[kind] ?? []) {
          const latest = current.modifiers?.[kind].find(entry => entry.id === definition.id)
          if (latest) {
            definition.iconId = latest.iconId
            if (latest.artworkId === undefined) delete definition.artworkId
            else definition.artworkId = latest.artworkId
            if (latest.id === 'sts2-c4') definition.compatibility = latest.compatibility
            if (game.id === 'sts2' || updatedBlessingIds.has(latest.id ?? '') ||
                latest.effect?.kind === 'choose-primary-variant' || definition.name.startsWith('Reduce the primary objective’s ')) {
              definition.name = latest.name
            }
          }
        }
      }
      if (game.id === 'sts2' && game.modifiers) {
        const flight = current.modifiers?.blessing.find(definition => definition.id === 'sts2-b4')
        if (flight && !game.modifiers.blessing.some(definition => definition.id === flight.id)) {
          game.modifiers.blessing.push(flight)
        }
        game.sampleModifiers.blessing = game.modifiers.blessing.map(modifier => modifier.name)
        game.sampleModifiers.curse = game.modifiers.curse.map(modifier => modifier.name)
      }
    }
    for (const stage of data.active.stages.slice(data.active.results.length)) {
      for (const objective of [stage.primary, ...stage.secondary]) refreshDescription(objective, stage.game.objectives)
      for (const modifier of stage.modifiers) {
        if (stage.game.id === 'sts2' && modifier.kind === 'curse') {
          const definition = stage.game.modifiers?.curse.find(entry => entry.id === modifier.id)
          if (definition) modifier.name = definition.name
          if (definition?.id === 'sts2-c4') modifier.compatibility = definition.compatibility
          continue
        }
        if (!updatedBlessingIds.has(modifier.id ?? '') && modifier.effect?.kind !== 'choose-primary-variant' &&
            !modifier.name.startsWith('Reduce the primary objective’s ')) continue
        const definition = stage.game.modifiers?.blessing.find(entry => entry.id === modifier.id)
        if (definition) modifier.name = definition.name
      }
      const retired = stage.game.retiredModifierIds
      if (retired) stage.modifiers = stage.modifiers.filter(modifier => !modifier.id || !retired.includes(modifier.id))
    }
    const relicCatalog = items.filter(item => item.kind === 'relic')
    wallet.inventory = wallet.inventory.map(item => refreshItem(item) ?? item)
    wallet.relics = wallet.relics.flatMap(item => refreshItem(item) ?? [])
    wallet.baseSlots += Math.max(0, wallet.inventory.length - capacity(wallet))
    if (data.active.pendingGift) {
      data.active.pendingGift = refreshItem(data.active.pendingGift) ?? data.active.pendingGift
    }
    if (phase.kind === 'starter') {
      const choices = phase.choices.flatMap(item => refreshItem(item) ?? [])
      phase.choices = [...new Set([...choices, ...relicCatalog])].slice(0, 3)
    }
    if (phase.kind === 'shop') {
      const offered = new Set(phase.stock.flatMap(offer => refreshItem(offer.item)?.name ?? []))
      const replacements = relicCatalog.filter(item =>
        canOfferRelic(active, item) && !offered.has(item.name) && !wallet.relics.some(relic => relic.name === item.name))
      phase.stock = phase.stock.flatMap(offer => {
        const current = refreshItem(offer.item)
        const item = current && (offer.sold || canOfferRelic(active, current)) ? current : replacements.shift()
        return item ? [{ ...offer, item }] : []
      })
    }
    if (phase.kind === 'loot') {
      if (phase.relic) phase.relic = refreshItem(phase.relic)
      if (phase.consumable) phase.consumable = refreshItem(phase.consumable) ?? phase.consumable
      if (phase.gift) phase.gift = refreshItem(phase.gift) ?? phase.gift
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
