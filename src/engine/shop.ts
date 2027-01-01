import { items, type Item } from '../data/items.ts'
import type { RunLength } from '../types/run'

import { acquire, capacity, owns, canOfferRelic } from './relics.ts'
import { stageInterlude, type Run } from './run.ts'

export function hasShop(length: RunLength, finished: number) {
  return finished >= 1 && finished <= shopCount(length)
}

export function shopCount(length: RunLength) {
  return length - 1
}

export interface Wallet {
  baseSlots: number
  gold: number
  inventory: Item[]
  relics: Item[]
}

export interface Offer {
  item: Item
  sold: boolean
}

export function stockShop(catalog: Item[], owned: Item[], random = Math.random): Offer[] {
  function pick(kind: Item['kind'], count: number) {
    const pool = catalog.filter(i => i.kind === kind && !owned.some(o => o.name === i.name))
    return Array.from({ length: Math.min(count, pool.length) }, () => ({
      item: pool.splice(Math.floor(random() * pool.length), 1)[0]!, sold: false
    }))
  }
  return [...pick('consumable', 3), ...pick('relic', 2)]
}

export function stockForRun(run: Run, random = Math.random) {
  return stockShop(items.filter(item => canOfferRelic(run, item)), run.wallet.relics, random)
}

export function shopRerollPrice(wallet: Wallet, rerolls = 0, freeRerollUsed = false) {
  if (rerolls === 0 && owns(wallet, 'Reroll Voucher')) return 0
  return discountedPrice(wallet, (rerolls + (freeRerollUsed ? 0 : 1)) * 10)
}

export function rerollShop(run: Run, random = Math.random) {
  const { phase, wallet } = run
  if (phase.kind !== 'shop' || run.pendingGift) return false
  const cost = shopRerollPrice(wallet, phase.rerolls, phase.freeRerollUsed)
  if (wallet.gold < cost) return false

  const stock = stockForRun(run, random)
  wallet.gold -= cost
  if (run.stats) run.stats.goldSpent += cost
  phase.stock = stock
  phase.rerolls = (phase.rerolls ?? 0) + 1
  if (cost === 0) phase.freeRerollUsed = true
  return true
}

function discountedPrice(wallet: Wallet, amount: number) {
  return owns(wallet, 'Loyalty Card') ? amount * 0.8 : amount
}

export function price(wallet: Wallet, item: Item) {
  return discountedPrice(wallet, item.price)
}

export function unavailable(wallet: Wallet, offer: Offer) {
  if (offer.sold) return 'Sold'
  if (offer.item.kind === 'consumable' && wallet.inventory.length >= capacity(wallet)) return 'Inventory full'
  if (price(wallet, offer.item) > wallet.gold) return 'Insufficient gold'
  return ''
}

export function purchase(run: Run, offer: Offer, random = Math.random) {
  const { wallet, phase } = run
  if (phase.kind !== 'shop' || !phase.stock.includes(offer) || run.pendingGift ||
      unavailable(wallet, offer) || owns(wallet, offer.item.name) || !canOfferRelic(run, offer.item)) return
  const gold = price(wallet, offer.item)
  wallet.gold -= gold
  if (run.stats) run.stats.goldSpent += gold
  offer.sold = true
  const interlude = stageInterlude(run)
  const shop = interlude.shop ??= { purchases: [], rerolls: 0 }
  shop.purchases.push({ name: offer.item.name, gold })
  if (offer.item.kind === 'relic') return acquire(run, offer.item, random)
  wallet.inventory.push(offer.item)
}
