import { addModifier } from './modifiers.ts'
import { items } from '../data/items.ts'
import { hasShop, stockShop } from './shop.ts'
import type { Run } from './run'

export function openChest(run: Run, random = Math.random) {
  if (run.phase.kind !== 'chest') return
  const { wallet } = run
  const gold = 50 + Math.floor(random() * 51)
  const relics = items.filter(i => i.kind === 'relic' && !wallet.relics.some(r => r.name === i.name))
  const relic = relics[Math.floor(random() * relics.length)]!
  const pool = items.filter(i => i.kind === 'consumable')
  const consumable = random() < 0.3 ? pool[Math.floor(random() * pool.length)] : undefined
  const overflow = !!consumable && wallet.inventory.length >= 3
  const next = run.stages[run.results.length]!
  const blessing = random() < 0.2 || run.guaranteedBlessing
  const curse = random() < 0.2
  if (blessing) addModifier(next, 'blessing', random)
  if (curse) addModifier(next, 'curse', random)
  run.guaranteedBlessing = false
  wallet.gold += gold
  wallet.relics.push(relic)
  if (consumable && !overflow) wallet.inventory.push(consumable)
  run.phase = { kind: 'loot', gold, relic, consumable, overflow }
}

export function collect(run: Run, replace?: number) {
  const loot = run.phase
  if (loot.kind !== 'loot') return
  if (loot.overflow && loot.consumable && replace !== undefined) {
    if (!run.wallet.inventory[replace]) return
    run.wallet.inventory[replace] = loot.consumable
  }
  run.phase = hasShop(run.length, run.results.length)
    ? { kind: 'shop', stock: stockShop(items, run.wallet.relics) }
    : { kind: 'stage' }
}

export function leaveShop(run: Run) {
  if (run.phase.kind === 'shop') run.phase = { kind: 'stage' }
}
