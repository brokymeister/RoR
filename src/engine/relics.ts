import { items, type Item } from '../data/items.ts'
import { recordDiscard, type Run } from './run.ts'
import type { Wallet } from './shop'
import type { Modifier } from '../types/run'
import { draw, generateStage, replaceObjective, replacements, strippedWeights, type ObjectiveBias } from './generation.ts'

import { compatible } from './compatibility.ts'
import { primaryAdjustmentsFit } from './primaryAdjustments.ts'

export const owns = (wallet: Wallet, name: string) => wallet.relics.some(r => r.name === name)
const earlyRelics = new Set(['Guardian Angel', 'Omamori', 'Sixth Chamber', 'Golden Idol'])

export function canOfferRelic(run: Pick<Run, 'length' | 'results' | 'selectedGames'>, item: Item) {
  if (item.kind !== 'relic') return true
  const games = run.selectedGames
  if (item.name === 'Yoga Mat') {
    return games.filter(game => game.hasStretchObjectives).length * 2 > games.length
  }
  if (item.name === 'Band-Aid' || item.name === 'Regal Pillow' || item.name === 'Valuable Junk') {
    return games.filter(game => game.nonFailablePrimary ||
      (item.name === 'Valuable Junk' && game.noPrimaryFailurePenalty)).length * 2 < games.length
  }
  return !earlyRelics.has(item.name) || run.results.length < run.length - 1
}
export const capacity = (wallet: Wallet) => wallet.baseSlots + (owns(wallet, 'Utility Belt') ? 2 : 0)

export function relicDiscardReason(wallet: Wallet, index: number) {
  if (wallet.relics[index]?.name === 'Utility Belt' && wallet.inventory.length > wallet.baseSlots) {
    return 'Free up enough item slots to remove Utility Belt.'
  }
}

export function discardRelic(run: Run, index: number) {
  const item = run.wallet.relics[index]
  if (!item || run.phase.kind === 'finished' || relicDiscardReason(run.wallet, index)) return
  run.wallet.relics.splice(index, 1)
  recordDiscard(run, item)
}

export function offerStarters(run: Run, random = Math.random) {
  if (run.phase.kind !== 'stage' || run.results.length || run.wallet.relics.length) return
  const pool = items.filter(item => item.kind === 'relic' && canOfferRelic(run, item))
  run.phase = { kind: 'starter', choices: draw(pool, 3, random) }
}

export function chooseStarter(run: Run, name: string, random = Math.random) {
  if (run.phase.kind !== 'starter') return
  const relic = run.phase.choices.find(i => i.name === name)
  if (!relic) return
  acquire(run, relic, random)
  enterStage(run)
}

export function enterStage(run: Run) {
  run.guaranteedEasyObjective = undefined
  run.phase = { kind: 'stage' }
}

export function ensureEasyObjective(stage: Run['stages'][number], random: () => number) {
  const objectives = [stage.primary, ...stage.secondary]
  if (objectives.some(objective => objective.difficulty === 'easy')) return true
  const choices = objectives
    .flatMap(target => replacements(stage, target.id, true)
      .filter(replacement => replacement.difficulty === 'easy')
      .map(replacement => ({ target, replacement })))
  if (!choices.length) return false
  const [{ target, replacement }] = draw(choices, 1, random)
  replaceObjective(stage, target, replacement)
  return true
}

export function objectiveBias(wallet: Wallet): ObjectiveBias {
  return {
    easy: owns(wallet, 'White Flag'),
    stretch: owns(wallet, 'Yoga Mat'),
  }
}

export function acquire(run: Run, relic: Item, random = Math.random) {
  const { wallet } = run
  if (relic.kind !== 'relic' || owns(wallet, relic.name)) return
  wallet.relics.push(relic)
  run.stats?.relics.push(relic.name)
  if (relic.name === 'Dio’s Best Friend') run.retries++
  if (['White Flag', 'Yoga Mat'].includes(relic.name)) {
    const bias = objectiveBias(wallet)
    for (let index = run.results.length; index < run.stages.length; index++) {
      const old = run.stages[index]!
      if (old.revealedSlots !== undefined) continue
      const stage = generateStage(old.game, random, run.ascension, bias,
        undefined, run.strippedMode ? strippedWeights(run.ascension) : undefined)
      stage.modifiers = old.modifiers
      if (index === run.results.length && run.guaranteedEasyObjective && !ensureEasyObjective(stage, random)) continue
      if (compatible(stage) && primaryAdjustmentsFit(stage)) run.stages[index] = stage
    }
  }
}

export function resolveGift(run: Run, slot?: number) {
  if (!run.pendingGift) return
  if (slot !== undefined) {
    const inventory = run.wallet.inventory
    if (inventory.length < capacity(run.wallet) && slot === inventory.length) inventory.push(run.pendingGift)
    else if (inventory[slot]) {
      recordDiscard(run, inventory[slot])
      inventory[slot] = run.pendingGift
    }
    else return
  }
  run.pendingGift = undefined
}

export function curseRevealed(wallet: Wallet) {
  if (owns(wallet, 'Golden Idol')) wallet.gold += 50
}

export const eraserPoints = 10

export function curseValue(wallet: Wallet, m: Modifier) {
  return m.kind === 'curse' ? curseScore(wallet, m).total : 0
}

export function curseScore(wallet: Wallet, m: Modifier) {
  const flat = owns(wallet, 'Darkstone Periapt') ? 10 : 0
  const rerollBonus = m.rerolled && owns(wallet, 'Grindstone') ? eraserPoints : 0
  const base = 50
  const additions = [
    ...(flat ? [{ name: 'Darkstone Periapt', points: flat }] : []),
    ...(rerollBonus ? [{ name: 'Grindstone', points: rerollBonus }] : []),
  ]
  const subtotal = base + flat + rerollBonus
  const total = subtotal * m.points / base
  return { total, base, additions, multiplier: m.points / base, bonuses: [
    ...additions.map(({ name, points }) => ({ name, label: '+' + points + ' curse pts' })),
    ...(m.points === 100 ? [{ name: 'Calling Bell', label: '×2 curse pts' }] : []),
  ] }
}
