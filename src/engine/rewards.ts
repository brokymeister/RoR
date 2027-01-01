import { rules } from '../data/ascensions.ts'
import { enterStage, acquire, capacity, owns, canOfferRelic, ensureEasyObjective } from './relics.ts'
import { queueStageModifiers } from './modifierDraw.ts'
import { items } from '../data/items.ts'
import { hasShop, stockForRun } from './shop.ts'
import { finalize, stageInterlude, type Run } from './run.ts'
import { recordModifiers } from './runStats.ts'

export function completeStage(run: Run, random = Math.random) {
  const next = finalize(run, random)
  grantPendingRewards(next, random)
  return next
}

// Older saves can still be waiting for the reward roll. Already rolled loot is never rerolled.
export function grantPendingRewards(run: Run, random = Math.random) {
  if (run.phase.kind !== 'chest') return
  const { wallet } = run
  const gold = 75 + Math.floor(random() * 26)
  const relics = items.filter(i => i.kind === 'relic' && canOfferRelic(run, i) && !owns(wallet, i.name))
  const relic = relics[Math.floor(random() * relics.length)]
  const pool = items.filter(i => i.kind === 'consumable')
  const consumable = random() < 0.3 ? pool[Math.floor(random() * pool.length)] : undefined
  const blessingRoll = random()
  const curseRoll = random()
  if (relic) acquire(run, relic, random)
  const overflow = !!consumable && wallet.inventory.length >= capacity(wallet)
  const next = run.stages[run.results.length]!
  if (run.guaranteedEasyObjective) ensureEasyObjective(next, random)
  const settings = rules(run.ascension)
  const pawBonus = owns(wallet, 'Sixth Chamber') ? 20 : 0
  const chance = settings.blessingPercent + (owns(wallet, 'Guardian Angel') ? 15 : 0) + pawBonus
  const blessing = blessingRoll < Math.min(chance, 100) / 100 || run.guaranteedBlessing
  const failures = run.results.at(-1)?.outcomes.filter(outcome => !outcome.passed).length ?? 0
  const curseChance = settings.cursePercent + pawBonus - (owns(wallet, 'Omamori') ? 15 : 0) + failures * settings.cursePercentPerFailure
  const curse = curseRoll < Math.max(0, Math.min(curseChance, 100)) / 100
  const previousModifiers = next.modifiers.length
  queueStageModifiers(next, !!blessing, curse, random)
  recordModifiers(run.stats, next.modifiers.slice(previousModifiers))
  run.guaranteedBlessing = false
  wallet.gold += gold
  if (consumable && !overflow) wallet.inventory.push(consumable)
  run.phase = { kind: 'loot', gold, relic, consumable, overflow }
}

export function takeRewardItem(run: Run) {
  const loot = run.phase
  if (run.pendingGift || loot.kind !== 'loot' || !loot.overflow || !loot.consumable ||
      run.wallet.inventory.length >= capacity(run.wallet)) return false
  run.wallet.inventory.push(loot.consumable)
  loot.overflow = false
  return true
}

export function collect(run: Run, random = Math.random) {
  const loot = run.phase
  if (run.pendingGift || loot.kind !== 'loot') return
  stageInterlude(run).chest = {
    gold: loot.gold,
    relic: loot.relic?.name,
    consumable: loot.overflow ? undefined : loot.consumable?.name,
    modifiers: (run.stages[run.results.length]?.modifiers ?? []).map(({ kind }) => ({ kind })),
  }
  if (hasShop(run.length, run.results.length)) {
    run.phase = { kind: 'shop', stock: stockForRun(run, random) }
  } else enterStage(run)
}

export function leaveShop(run: Run) {
  if (run.pendingGift || run.phase.kind !== 'shop') return
  const interlude = stageInterlude(run)
  const shop = interlude.shop ??= { purchases: [], rerolls: 0 }
  shop.rerolls = run.phase.rerolls ?? 0
  enterStage(run)
}
