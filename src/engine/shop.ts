import type { Item } from '../data/items'
import type { RunLength } from '../types/run'

const schedule: Record<RunLength, number[]> = { 3: [1, 2], 4: [1, 3], 5: [1, 4] }

export function hasShop(length: RunLength, finished: number) {
  return schedule[length].includes(finished)
}

export interface Wallet {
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

export function unavailable(wallet: Wallet, offer: Offer) {
  if (offer.sold) return 'Sold'
  if (offer.item.kind === 'consumable' && wallet.inventory.length >= 3) return 'Inventory full'
  if (offer.item.price > wallet.gold) return 'Insufficient gold'
  return ''
}

export function purchase(wallet: Wallet, offer: Offer) {
  if (unavailable(wallet, offer)) return
  wallet.gold -= offer.item.price
  const target = offer.item.kind === 'relic' ? wallet.relics : wallet.inventory
  target.push(offer.item)
  offer.sold = true
}