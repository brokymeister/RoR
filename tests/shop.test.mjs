import test from 'node:test'
import assert from 'node:assert/strict'
import { items } from '../src/data/items.ts'
import { hasShop, shopCount, stockShop, purchase } from '../src/engine/shop.ts'

test('five-game runs have an extra shop after stage two', () => {
  for (const [length, stages] of [[3, [1, 2]], [4, [1, 3]], [5, [1, 2, 4]]]) {
    assert.deepEqual([1, 2, 3, 4, 5].filter(stage => hasShop(length, stage)), stages)
    assert.equal(shopCount(length), stages.length)
  }
})

test('shop stock, gold, capacity and sold slots', () => {
  const wallet = { baseSlots: 3, gold: 200, inventory: [], relics: [items.find(i => i.name === 'Golden Tooth')] }
  const stock = stockShop(items, wallet.relics, () => 0)
  const run = { wallet, phase: { kind: 'shop', stock } }
  assert.equal(new Set(stock.map(o => o.item.name)).size, 5)
  assert.equal(stock.filter(o => o.item.kind === 'relic').length, 2)
  assert(!stock.some(o => wallet.relics.includes(o.item)))
  purchase(run, stock[0])
  purchase(run, stock[0])
  assert.equal(wallet.gold, 125)
  purchase(run, stock[3])
  assert.equal(wallet.relics.length, 1)
  wallet.inventory.push(items[1],items[2])
  purchase(run, stock[1])
  assert.equal(wallet.inventory.length, 3)
  assert.equal(wallet.gold, 125)
  wallet.gold = 200
  purchase(run, stock[3])
  assert.equal(wallet.relics.length, 2)
  assert.equal(wallet.gold, 0)
})
