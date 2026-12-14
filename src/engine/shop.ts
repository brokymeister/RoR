import type { Item } from '../data/items'
import type { RunLength } from '../types/run'

import { acquire, capacity, owns, canOfferRelic } from './relics.ts'
import type { Run } from './run'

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

export function price(wallet: Wallet, item: Item) {
  return owns(wallet, 'Loyalty Card') ? item.price * 0.8 : item.price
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
  wallet.gold -= price(wallet, offer.item)
  offer.sold = true
  if (offer.item.kind === 'relic') return acquire(run, offer.item, random)
  wallet.inventory.push(offer.item)
}
