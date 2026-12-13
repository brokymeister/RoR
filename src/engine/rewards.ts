import { rules } from '../data/ascensions.ts'
import { enterStage, acquire, capacity, curseAcquired, owns } from './relics.ts'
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
  const blessingRoll = random()
  const curseRoll = random()
  const gift = acquire(run, relic, random)
  const overflow = !!consumable && wallet.inventory.length >= capacity(wallet)
  const next = run.stages[run.results.length]!
  const settings = rules(run.ascension)
  const chance = settings.blessingPercent + (owns(wallet, 'Angel’s Feather') ? 15 : 0)
  const blessing = blessingRoll < chance / 100 || run.guaranteedBlessing
  const failures = run.results.at(-1)?.outcomes.filter(outcome => !outcome.passed).length ?? 0
  const curseChance = 20 + (owns(wallet, 'Devil’s Horn') ? 15 : 0) + failures * settings.cursePercentPerFailure
  const curse = curseRoll < Math.min(curseChance, 100) / 100
  if (blessing) addModifier(next, 'blessing', random)
  if (curse && addModifier(next, 'curse', random)) curseAcquired(run)
  run.guaranteedBlessing = false
  wallet.gold += gold
  if (consumable && !overflow) wallet.inventory.push(consumable)
  run.phase = { kind: 'loot', gold, relic, gift, consumable, overflow }
}

export function collect(run: Run, replace?: number, random = Math.random) {
  const loot = run.phase
  if (run.pendingGift || loot.kind !== 'loot') return
  if (loot.overflow && loot.consumable && replace !== undefined) {
    if (!run.wallet.inventory[replace]) return
    run.wallet.inventory[replace] = loot.consumable
  } else if (loot.overflow && loot.consumable && run.wallet.inventory.length < capacity(run.wallet)) {
    run.wallet.inventory.push(loot.consumable)
  }
  if (hasShop(run.length, run.results.length)) {
    run.phase = { kind: 'shop', stock: stockShop(items, run.wallet.relics, random) }
  } else enterStage(run)
}

export function leaveShop(run: Run) {
  if (!run.pendingGift && run.phase.kind === 'shop') enterStage(run)
}
