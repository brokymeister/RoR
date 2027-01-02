import { levels, type Ascension } from '../data/ascensions.ts'
import { items } from '../data/items.ts'
import { totals, type Run } from '../engine/run.ts'
import { canOfferRelic, curseRevealed } from '../engine/relics.ts'
import type { Wallet } from '../engine/shop'
import type { RunLength, Stage } from '../types/run'

export function record(run: Run, finished = Date.now()) {
  if (run.phase.kind !== 'finished' || run.results.length !== run.length)
    throw new Error('Only completed runs can be recorded.')
  const { results, length, ascension, retries, ticketRetries, usedItems, discardedItems, wallet, interludes, strippedMode } = run
  return {
    finished, results, length, ascension, retries, ticketRetries, usedItems,
    ...(interludes && { interludes }),
    ...(discardedItems && { discardedItems }),
    ...(strippedMode && { strippedMode }),
    ...(run.stats && { stats: run.stats }),
    score: totals(run), gold: wallet.gold,
    relics: wallet.relics.map(item => item.name),
    leftoverItems: wallet.inventory.map(item => item.name),
    objectives: results.reduce((n, stage) => n + stage.outcomes.length, 0)
  }
}

type RecordedRun = ReturnType<typeof record>
// Older completed runs did not snapshot the final inventory.
export type Entry = Omit<RecordedRun, 'leftoverItems'> & { leftoverItems?: string[] }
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
const validResults = (run: Run | Entry) => [3, 4, 5].includes(run.length) &&
  levels.includes(run.ascension) && Array.isArray(run.usedItems) && Array.isArray(run.results) &&
  Number.isInteger(run.ticketRetries) && run.results.every(r => Number.isFinite(r.score) &&
    Array.isArray(r.modifiers) && Array.isArray(r.stageBonuses) &&
    Array.isArray(r.outcomes) && r.outcomes.every(o => o.objective?.id && Array.isArray(o.bonuses)))

function validActive(run: Run) {
  if (!validResults(run) || run.results.length >= run.length || !run.attempt?.marks ||
      !Array.isArray(run.wallet?.inventory) || !Array.isArray(run.wallet.relics) ||
      !Array.isArray(run.selectedGames) || !run.selectedGames.length ||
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

const revisedCurseText = new Map([
  ['You may not use any augment rerolls.', 'You cannot use any augment rerolls.'],
  ['You may not use any summoner spells other than Mark (Snowball).', 'You cannot use any summoner spells other than Mark (Snowball).'],
  ['You may not use Reroll Tokens.', 'You cannot use Reroll Tokens.'],
  ['You may not open free powerup chests.', 'You cannot open free powerup chests.'],
  ['You may take no more than 1 item from each loot chest.', 'You can only take 1 item from each loot chest.'],
])

function retireStopwatch(run: Run) {
  const { wallet, phase } = run
  wallet.relics = wallet.relics.filter(item => item.name !== 'Stopwatch')
  if (phase.kind === 'loot' && phase.relic?.name === 'Stopwatch') delete phase.relic
  if (phase.kind !== 'starter' && phase.kind !== 'shop') return
  const offers = phase.kind === 'starter' ? phase.choices : phase.stock.map(offer => offer.item)
  const index = offers.findIndex(item => item.name === 'Stopwatch')
  if (index < 0) return
  const taken = new Set([...wallet.relics, ...offers].map(item => item.name))
  const replacement = items.find(item => item.kind === 'relic' && !taken.has(item.name) && canOfferRelic(run, item))
  if (phase.kind === 'starter') {
    if (replacement) phase.choices[index] = replacement
  } else if (replacement && !phase.stock[index]!.sold) {
    phase.stock[index]!.item = replacement
  } else {
    phase.stock.splice(index, 1)
  }
}

// Keep the active slot and the completed list in one atomic localStorage write.
export function openSave(storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage) {
  let previous = storage.getItem(key)
  const data: Save = previous === null ? { active: null, history: [] } : JSON.parse(previous, (field, value) => {
    if ((field === 'game' || field === 'name') && value === 'Dungeons & Degenerate Gamblers (D&DG)') {
      return 'Dungeons & Degenerate Gamblers'
    }
    if (typeof value === 'string') return revisedCurseText.get(value) ?? value
    if (value?.id === 'dungeons-and-degenerate-gamblers-s1' && value.kind === 'stretch' &&
        value.milestoneUnit?.suffix === ' more cards') {
      value.milestoneUnit.suffix = ' cards'
    }
    if (value?.id === 'clash-royale-s1' && value.kind === 'stretch' &&
        value.milestoneUnit?.suffix === ' Crown Towers') {
      value.milestoneUnit.suffix = ' Towers'
    }
    if (value?.kind === 'relic' && value.name === 'Bribery') value.name = 'Golden Idol'
    if ((value?.kind === 'relic' && (value.name === 'Valuable Junk' || value.name === 'Dio’s Best Friend' || value.name === 'Golden Idol')) ||
        (value?.kind === 'consumable' && (value.name === 'Fairy in a Bottle' || value.name === 'Arcana Pack'))) {
      value.description = items.find(item => item.name === value.name)!.description
    }
    return value
  })
  if ((data.active !== null && !validActive(data.active)) || !Array.isArray(data.history) ||
      !data.history.every(r => validResults(r) && r.results.length === r.length &&
        Number.isFinite(r.score.total) && Array.isArray(r.relics) &&
        (r.leftoverItems === undefined || (Array.isArray(r.leftoverItems) &&
          r.leftoverItems.every(name => typeof name === 'string' && name.length > 0))))) throw new Error('Invalid save')
  if (data.active) retireStopwatch(data.active)
  // Update unfinalized rolls and their pools without changing saved mark indices.
  if (data.active) {
    const run = data.active
    const pending = run.stages.slice(run.results.length)
    const pools = [...run.selectedGames, ...pending.map(stage => stage.game)]
    for (const game of pools) {
      if (game.id === 'clash-royale') delete game.nonFailablePrimary
    }
    for (const objective of [...pending.flatMap(stage => stage.secondary), ...pools.flatMap(game => game.objectives ?? [])]) {
      if (objective?.id === 'stardew-valley-s1' && objective.category === 'secondary' &&
          objective.kind === 'stretch' && objective.thresholds.join() === '1000,1500,2000') {
        objective.thresholds.push(2500)
      }
    }
  }
  for (const result of data.active?.results ?? []) result.score = Math.round(result.score)
  return {
    data,
    write(save: Save) {
      const next = JSON.stringify(save)
      if (storage.getItem(key) !== previous) throw new Error('Save changed in another tab')
      if (next === previous) return
      storage.setItem(key, next)
      previous = next
    }
  }
}
