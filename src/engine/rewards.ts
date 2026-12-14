import { rules } from '../data/ascensions.ts'
import { enterStage, acquire, capacity, owns, canOfferRelic } from './relics.ts'
import { addModifier } from './modifiers.ts'
import { items } from '../data/items.ts'
import { hasShop, stockShop } from './shop.ts'
import type { Run } from './run'

export function openChest(run: Run, random = Math.random) {
  if (run.phase.kind !== 'chest') return
  const { wallet } = run
  const gold = 75 + Math.floor(random() * 26)
  const relics = items.filter(i => i.kind === 'relic' && canOfferRelic(run, i) && !owns(wallet, i.name))
  const relic = relics[Math.floor(random() * relics.length)]!
  const pool = items.filter(i => i.kind === 'consumable')
  const consumable = random() < 0.3 ? pool[Math.floor(random() * pool.length)] : undefined
  const blessingRoll = random()
  const curseRoll = random()
  acquire(run, relic, random)
  const overflow = !!consumable && wallet.inventory.length >= capacity(wallet)
  const next = run.stages[run.results.length]!
  const settings = rules(run.ascension)
  const pawBonus = owns(wallet, 'Monkey’s Paw') ? 20 : 0
  const chance = settings.blessingPercent + (owns(wallet, 'Angel’s Feather') ? 10 : 0) + pawBonus
  const blessing = blessingRoll < Math.min(chance, 100) / 100 || run.guaranteedBlessing
  const failures = run.results.at(-1)?.outcomes.filter(outcome => !outcome.passed).length ?? 0
  const curseChance = 20 + pawBonus - (owns(wallet, 'Blessed Pendant') ? 10 : 0) + failures * settings.cursePercentPerFailure
  const curse = curseRoll < Math.max(0, Math.min(curseChance, 100)) / 100
  if (blessing) addModifier(next, 'blessing', random)
  if (curse && addModifier(next, 'curse', random)) next.modifiers.at(-1)!.pendingReveal = true
  run.guaranteedBlessing = false
  wallet.gold += gold
  if (consumable && !overflow) wallet.inventory.push(consumable)
  run.phase = { kind: 'loot', gold, relic, consumable, overflow }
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
    run.phase = { kind: 'shop', stock: stockShop(items.filter(item => canOfferRelic(run, item)), run.wallet.relics, random) }
  } else enterStage(run)
}

export function leaveShop(run: Run) {
  if (!run.pendingGift && run.phase.kind === 'shop') enterStage(run)
}
