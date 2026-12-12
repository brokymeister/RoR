import type { Item } from '../data/items'
import type { RunLength } from '../types/run'

import { acquire, capacity, owns } from './relics.ts'
import type { Run } from './run'

const schedule: Record<RunLength, number[]> = { 3: [1, 2], 4: [1, 3], 5: [1, 2, 4] }

export function hasShop(length: RunLength, finished: number) {
  return schedule[length].includes(finished)
}

export function shopCount(length: RunLength) {
  return schedule[length].length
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

export function price(wallet: Wallet, item: Item) {
  return owns(wallet, 'Traveling Merchant’s Tote') ? item.price * 0.8 : item.price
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
      unavailable(wallet, offer) || owns(wallet, offer.item.name)) return
  wallet.gold -= price(wallet, offer.item)
  offer.sold = true
  if (offer.item.kind === 'relic') return acquire(run, offer.item, random)
  wallet.inventory.push(offer.item)
}
