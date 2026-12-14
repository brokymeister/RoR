import { items, type Item } from '../data/items.ts'
import type { Run } from './run'
import type { Wallet } from './shop'
import type { Modifier } from '../types/run'
import { draw, generateStage, type ObjectiveBias } from './generation.ts'

import { compatible } from './compatibility.ts'
import { primaryAdjustmentsFit } from './primaryAdjustments.ts'

export const owns = (wallet: Wallet, name: string) => wallet.relics.some(r => r.name === name)
const earlyRelics = new Set(['Angel’s Feather', 'Blessed Pendant', 'Monkey’s Paw', 'Blood Money'])

export function canOfferRelic(run: Pick<Run, 'length' | 'results'>, item: Item) {
  return item.kind !== 'relic' || !earlyRelics.has(item.name) || run.results.length < run.length - 1
}
export const capacity = (wallet: Wallet) => wallet.baseSlots + Number(owns(wallet, 'Utility Belt'))

export function offerStarters(run: Run, random = Math.random) {
  if (run.phase.kind !== 'stage' || run.results.length || run.wallet.relics.length) return
  run.phase = { kind: 'starter', choices: draw(items.filter(i => i.kind === 'relic'), 3, random) }
}

export function chooseStarter(run: Run, name: string, random = Math.random) {
  if (run.phase.kind !== 'starter') return
  const relic = run.phase.choices.find(i => i.name === name)
  if (!relic) return
  acquire(run, relic, random)
  enterStage(run)
}

export function enterStage(run: Run) {
  run.phase = { kind: 'stage' }
}

export function objectiveBias(wallet: Wallet): ObjectiveBias {
  return {
    easy: owns(wallet, 'Training Wheels'),
    stretch: owns(wallet, 'Yoga Mat'),
    timed: owns(wallet, 'Stopwatch'),
  }
}

export function acquire(run: Run, relic: Item, random = Math.random) {
  const { wallet } = run
  if (relic.kind !== 'relic' || owns(wallet, relic.name)) return
  wallet.relics.push(relic)
  if (relic.name === 'Money Tree') wallet.gold += 25
  if (relic.name === '1-Up Mushroom') run.retries++
  if (['Training Wheels', 'Yoga Mat', 'Stopwatch'].includes(relic.name)) {
    const bias = objectiveBias(wallet)
    for (let index = run.results.length; index < run.stages.length; index++) {
      const old = run.stages[index]!
      if (old.revealedSlots !== undefined) continue
      const stage = generateStage(old.game, random, run.ascension, index === run.length - 1, bias)
      stage.modifiers = old.modifiers
      if (compatible(stage) && primaryAdjustmentsFit(stage)) run.stages[index] = stage
    }
  }
}

export function resolveGift(run: Run, slot?: number) {
  if (!run.pendingGift) return
  if (slot !== undefined) {
    const inventory = run.wallet.inventory
    if (inventory.length < capacity(run.wallet) && slot === inventory.length) inventory.push(run.pendingGift)
    else if (inventory[slot]) inventory[slot] = run.pendingGift
    else return
  }
  run.pendingGift = undefined
}

export function curseRevealed(wallet: Wallet) {
  if (owns(wallet, 'Blood Money')) wallet.gold += 50
}

export function curseValue(wallet: Wallet, m: Modifier) {
  if (m.kind !== 'curse') return 0
  const flat = owns(wallet, 'Necronomicon') ? 5 : 0
  const rerollBonus = m.rerolled && owns(wallet, 'Eraser') ? 10 : 0
  return (50 + flat) * m.points / 50 + rerollBonus
}
