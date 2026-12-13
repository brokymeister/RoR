import { rules, type Ascension } from '../data/ascensions.ts'
import { addModifier } from './modifierDraw.ts'
import { items, type Item } from '../data/items.ts'
import type { Run } from './run'
import type { Wallet } from './shop'
import type { Stage, Modifier } from '../types/run'
import { drawObjective, draw, unusedObjectives } from './generation.ts'

export const owns = (wallet: Wallet, name: string) => wallet.relics.some(r => r.name === name)
export const capacity = (wallet: Wallet) => wallet.baseSlots + Number(owns(wallet, 'Backpack'))

export function offerStarters(run: Run, random = Math.random) {
  if (run.phase.kind !== 'stage' || run.results.length || run.wallet.relics.length) return
  run.phase = { kind: 'starter', choices: draw(items.filter(i => i.kind === 'relic'), 3, random) }
}

export function chooseStarter(run: Run, name: string, random = Math.random) {
  if (run.phase.kind !== 'starter') return
  const relic = run.phase.choices.find(i => i.name === name)
  if (!relic) return
  acquire(run, relic, random)
  enterStage(run, random)
}

export function enterStage(run: Run, random = Math.random) {
  const stage = run.stages[run.results.length]!
  if (rules(run.ascension).guaranteedCurse && addModifier(stage, 'curse', random)) curseAcquired(run)
  run.phase = { kind: 'stage' }
}

export function addBowObjective(stage: Stage, level: Ascension, random = Math.random) {
  const pool = unusedObjectives(stage, 'secondary')
  if (pool.length) stage.secondary.push(drawObjective(pool, level, random, stage.game.normalObjectiveChances))
}

export function acquire(run: Run, relic: Item, random = Math.random) {
  const { wallet } = run
  if (relic.kind !== 'relic' || owns(wallet, relic.name)) return
  wallet.relics.push(relic)
  switch (relic.name) {
    case 'Golden Tooth': wallet.gold += 50; break
    case 'Phoenix Feather': run.retries++; break
    case 'Hunting Bow':
      for (const stage of run.stages.slice(run.results.length)) addBowObjective(stage, run.ascension, random)
      break
    case 'Traveling Merchant’s Tote': {
      const gift = draw(items.filter(i => i.kind === 'consumable'), 1, random)[0]!
      if (wallet.inventory.length < capacity(wallet)) wallet.inventory.push(gift)
      else run.pendingGift = gift
      return gift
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

export function curseAcquired(run: Run) {
  if (owns(run.wallet, 'Black Heart')) run.wallet.gold += 50
}

export function curseValue(wallet: Wallet, m: Modifier) {
  if (m.kind !== 'curse') return 0
  const flat = owns(wallet, 'Evil Tome') ? 20 : 0
  const lens = m.rerolled && owns(wallet, 'Scholar’s Lens') ? 10 : 0
  const reward = (50 + flat) * m.points / 50
  return reward * (100 + lens) / 100
}
