import test from 'node:test'
import assert from 'node:assert/strict'
import { items } from '../src/data/items.ts'
import { balatro } from '../src/data/balatro.ts'
import { hasShop, shopCount, stockShop, purchase, rerollShop, shopRerollPrice } from '../src/engine/shop.ts'
import { collect } from '../src/engine/rewards.ts'

test('shops follow every non-final stage', () => {
  for (const [length, stages] of [[3, [1, 2]], [4, [1, 2, 3]], [5, [1, 2, 3, 4]]]) {
    assert.deepEqual([0, 1, 2, 3, 4, 5].filter(stage => hasShop(length, stage)), stages)
    assert.equal(shopCount(length), stages.length)
  }
})

test('shop rerolls replace stock, persist their price and reset at the next shop', () => {
  const loyalty = items.find(item => item.name === 'Loyalty Card')
  const wallet = { baseSlots: 3, gold: 35, inventory: [], relics: [loyalty] }
  const stock = stockShop(items, wallet.relics, () => 0)
  stock[0].sold = true
  const run = { length: 3, results: [{}], stages: [], selectedGames: [balatro], wallet, phase: { kind: 'shop', stock } }

  assert.equal(shopRerollPrice({ ...wallet, relics: [] }), 10)
  assert.equal(shopRerollPrice(wallet, run.phase.rerolls), 8)
  assert.ok(rerollShop(run, () => 0.99))
  assert.equal(wallet.gold, 27)
  assert.notEqual(run.phase.stock, stock)
  assert.ok(run.phase.stock.every(offer => !offer.sold && offer.item.name !== loyalty.name))
  purchase(run, stock[1])
  assert.equal(wallet.gold, 27)

  const resumed = JSON.parse(JSON.stringify(run))
  assert.equal(shopRerollPrice(resumed.wallet, resumed.phase.rerolls), 16)
  assert.ok(rerollShop(resumed, () => 0))
  assert.equal(resumed.wallet.gold, 11)
  assert.equal(shopRerollPrice(resumed.wallet, resumed.phase.rerolls), 24)
  const beforeFailedReroll = structuredClone(resumed)
  assert.equal(rerollShop(resumed), false)
  assert.deepEqual(resumed, beforeFailedReroll)

  resumed.phase = { kind: 'loot', gold: 0, overflow: false }
  resumed.results.push({})
  collect(resumed, () => 0)
  assert.equal(resumed.phase.kind, 'shop')
  assert.equal(shopRerollPrice(resumed.wallet, resumed.phase.rerolls), 8)
})

test('shop stock, gold, capacity and sold slots', () => {
  const wallet = { baseSlots: 3, gold: 150, inventory: [], relics: [items.find(i => i.name === 'Ghor’s Tome')] }
  const stock = stockShop(items, wallet.relics, () => 0)
  const run = { length: 3, wallet, results: [], selectedGames: [balatro], phase: { kind: 'shop', stock } }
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
  wallet.gold = 150
  purchase(run, stock[3])
  assert.equal(wallet.relics.length, 2)
  assert.equal(wallet.gold, 0)
})
