import test from 'node:test'
import assert from 'node:assert/strict'
import { games, reserveGame } from '../src/data/games.ts'
import { items } from '../src/data/items.ts'
import { createRun, finalize, review, retry, totals } from '../src/engine/run.ts'
import { acquire, capacity, chooseStarter } from '../src/engine/relics.ts'
import { purchase } from '../src/engine/shop.ts'
import { openChest, collect, leaveShop } from '../src/engine/rewards.ts'
import { useItem } from '../src/engine/objectives.ts'

const zero = () => 0
const item = name => items.find(i => i.name === name)
function start(name = 'Golden Tooth', length = 3) {
  // Normal objectives followed by the first three catalog relics.
  let rolls = length * 7 + 1
  const run = createRun(games, length, reserveGame, () => rolls-- > 0 ? 0.5 : 0)
  assert.equal(review(run), null)
  assert.equal(new Set(run.phase.choices.map(i => i.name)).size, 3)
  chooseStarter(run, 'invalid')
  chooseStarter(run, name, zero)
  chooseStarter(run, name, zero)
  assert.equal(run.wallet.relics.length, 1)
  return run
}
function mark(run, ...marks) {
  review(run).objectives.forEach((o, i) => run.attempt.marks[o.id] = marks[i] ?? true)
  return run
}
function give(run, ...names) {
  for (const name of names) acquire(run, item(name), zero)
}

for (const length of [3, 4, 5]) {
  test(length + ' stages pay Tooth once each and apply end bonuses once', () => {
    let run = start('Golden Tooth', length)
    assert.equal(run.wallet.gold, 100)
    give(run, 'Golden Tooth', 'Phoenix Feather', 'Phoenix Feather', 'Crown of Greed')
    assert.equal(run.retries, length === 3 ? 2 : 3)
    run.ticketRetries = 2
    for (let i = 0; i < length; i++) {
      run = finalize(mark(run, false))
      assert.equal(finalize(run), run)
      assert.equal(run.wallet.gold, 150 + i * 100)
      if (i < length - 1) {
        openChest(run, zero)
        collect(run)
        leaveShop(run)
      }
    }
    assert.equal(totals(run).total, run.retries * 20 + run.wallet.gold / 2)
  })
}

test('Tote discounts live stock and Bow changes only remaining stages including Compass', () => {
  const run = finalize(mark(start('Traveling Merchant’s Tote')))
  assert.equal(run.wallet.inventory.length, 1)
  openChest(run, zero)
  collect(run)
  const bow = { item: item('Hunting Bow'), sold: false }
  run.phase.stock = [bow]
  run.wallet.gold = 160
  purchase(run, bow, zero)
  purchase(run, bow, zero)
  assert.equal(run.wallet.gold, 0)
  assert.deepEqual(run.stages.map(s => s.secondary.length), [2, 3, 3])
  give(run, 'Backpack', 'Silver Trophy')
  assert.equal(capacity(run.wallet), 4)
  assert.equal(run.results[0].score, 200)
  leaveShop(run)
  run.wallet.inventory = [item('Broken Compass'), item('Bounty Contract')]
  assert.ok(useItem(run, 0, '', '', () => 0.5))
  assert.equal(review(run).objectives.length, 4)
  assert.ok(useItem(run, 0, '', '', () => 0.5))
  const result = review(mark(run)).result
  assert.equal(result.cursePoints, 50)
  assert.equal(result.score, 450)
})

test('chest odds rise independently and curse rerolls earn Lens once with no extra gold', () => {
  for (const roll of [0.349, 0.35]) {
    const run = finalize(mark(start()))
    give(run, 'Angel’s Feather', 'Devil’s Horn', 'Black Heart', 'Evil Tome', 'Scholar’s Lens')
    const rolls = [0, 0, 0.9, roll, roll]
    openChest(run, () => rolls.shift() ?? 0)
    collect(run)
    leaveShop(run)
    const both = roll < 0.35
    assert.equal(review(run).stage.modifiers.length, both ? 2 : 0)
    assert.equal(run.wallet.gold, both ? 250 : 200)
    run.wallet.inventory = ['Devil’s Contract', 'Unstable Scroll', 'Unstable Scroll'].map(item)
    assert.ok(useItem(run, 0, '', '', () => 0.5))
    const gold = run.wallet.gold
    for (let i = 0; i < 2; i++) assert.ok(useItem(run, 0, review(run).stage.modifiers.at(-1).name))
    assert.equal(run.wallet.gold, gold)
    assert.equal(review(mark(run)).result.cursePoints, both ? 224 : 154)
    assert.equal(review(mark(run, false)).score, 0)
  }
})

test('Snowball ignores discarded marks and stage multipliers add on a perfect finale', () => {
  let run = start()
  give(run, 'Snowball', 'Pristine Tiara', 'King’s Scepter')
  run = retry(mark(run, true, false))
  assert.equal(review(mark(run)).score, 217.5 * 1.25)
  run = finalize(run)
  for (let i = 0; i < 2; i++) {
    openChest(run, zero)
    collect(run)
    leaveShop(run)
    if (!i) {
      assert.equal(review(mark(run, true, true, false)).result.streak, 0)
      run = finalize(run)
    }
  }
  assert.equal(review(mark(run)).score, (217.5 + 50) * 1.5)
})

test('hard bonus survives Stone and rerolled secondaries stack Lens with Dice', () => {
  const run = start()
  give(run, 'Excalibur', 'Silver Trophy', 'Scholar’s Lens')
  const stage = review(run).stage
  stage.primary = { ...stage.primary, difficulty: 'hard' }
  run.wallet.inventory = ['Transmutation Stone', 'Secondary Scroll', 'Dice'].map(item)
  assert.ok(useItem(run, 0, stage.primary.id))
  assert.ok(useItem(run, 0, stage.secondary[0].id, '', () => 0.5))
  assert.ok(useItem(run, 0, stage.secondary[0].id))
  assert.equal(review(mark(run)).score, 170 + 96 + 60)
})
