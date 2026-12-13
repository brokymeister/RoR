import test from 'node:test'
import assert from 'node:assert/strict'
import { games, reserveGame } from '../src/data/games.ts'
import { items } from '../src/data/items.ts'
import { createRun, review, finalize, retry, totals } from '../src/engine/run.ts'
import { chooseStarter } from '../src/engine/relics.ts'
import { useItem } from '../src/engine/objectives.ts'
import { openChest, collect, leaveShop } from '../src/engine/rewards.ts'
import { purchase } from '../src/engine/shop.ts'
import { openSave, record, rankings } from '../src/stores/saves.ts'

function memory(value = null) {
  return { getItem: () => value, setItem: (_, next) => { value = next } }
}
const normal = () => 0.5

test('active objective wording refreshes on reload without changing marks or transmuted descriptions', () => {
  const game = games.find(entry => entry.id === 'balatro')
  const active = createRun([game], 3, reserveGame, normal)
  const stage = active.stages[0]
  const secretHand = game.objectives.find(o => o.iconId === 'h1')
  stage.secondary[0] = { ...secretHand, description: 'Old wording' }
  stage.primary = { ...stage.primary, description: 'Transmuted wording', originalDifficulty: 'hard' }
  active.attempt.marks[secretHand.id] = true
  const loaded = openSave(memory(JSON.stringify({ active, history: [] }))).data.active
  assert.equal(loaded.stages[0].secondary[0].description, secretHand.description)
  assert.equal(loaded.stages[0].primary.description, 'Transmuted wording')
  assert.equal(loaded.attempt.marks[secretHand.id], true)
})

test('reload every phase without regenerating choices, payouts, items, marks or stock', () => {
  const storage = memory()
  function reload(active) {
    openSave(storage).write({ active, history: [] })
    const copy = openSave(storage).data.active
    assert.deepEqual(copy, JSON.parse(JSON.stringify(active)))
    return copy
  }
  let run = reload(createRun(games, 3, reserveGame, normal, 5))
  assert.throws(() => record(run))
  chooseStarter(run, run.phase.choices[0].name)
  const id = review(run).stage.primary.id
  run.attempt.marks[id] = false
  run.wallet.inventory.push(items.find(i => i.name === 'Mystery Box'))
  assert.ok(useItem(run, 0, '', '', normal))
  run = reload(run)
  assert.equal(run.attempt.marks[id], false)
  assert.equal(run.usedItems.length, 1)
  for (const goal of review(run).objectives) run.attempt.marks[goal.id] = false
  run = reload(retry(run))
  assert.equal(run.attempt.number, 2)
  for (let i = 0; i < 3; i++) {
    for (const goal of review(run).objectives) run.attempt.marks[goal.id] = true
    run = finalize(run)
    if (i === 2) break
    run = reload(run)
    openChest(run, () => 0.95)
    run = reload(run)
    openChest(run, () => assert.fail('rerolled loot'))
    collect(run, undefined, normal)
    if (i === 1) {
      const offer = run.phase.stock[3]
      purchase(run, offer)
      assert.equal(offer.sold, true)
      run = reload(run)
      const gold = run.wallet.gold
      purchase(run, run.phase.stock[3])
      assert.equal(run.wallet.gold, gold)
    }
    leaveShop(run)
    run = reload(run)
  }
  const save = openSave(storage)
  const final = { active: null, history: [record(run)] }
  save.write(final)
  save.write(final)
  const { active, history } = openSave(storage).data
  assert.equal(active, null)
  assert.equal(history.length, 1)
  assert.deepEqual(history[0].score, totals(run))
  assert.equal(history[0].usedItems[0].name, 'Mystery Box')
  assert.equal(history[0].results[0].attempts, 2)
})

test('ranking separates lengths and filters by ascension and objective count without reordering history', () => {
  const row = (total, length, ascension, objectives) => ({ score: { total }, length, ascension, objectives })
  const list = [row(10,3,0,9), row(80,4,0,12), row(50,3,1,9), row(40,3,0,10)]
  assert.deepEqual(rankings(list, 3), [list[2], list[3], list[0]])
  assert.deepEqual(rankings(list, 3, 0, 9), [list[0]])
  assert.deepEqual(rankings(list, 5), [])
  assert.equal(list[0].score.total, 10)
})

test('invalid saves, stale tabs and failed writes leave previous storage intact', () => {
  for (const bad of ['{', '{}', '{"active":{},"history":[]}']) {
    const storage = memory(bad)
    assert.throws(() => openSave(storage))
    assert.equal(storage.getItem(), bad)
  }
  const storage = memory()
  const stale = openSave(storage)
  const run = createRun(games, 4, reserveGame)
  openSave(storage).write({ active: run, history: [] })
  assert.throws(() => stale.write(stale.data), /another tab/)
  storage.setItem = () => { throw new Error('quota') }
  assert.throws(() => openSave(storage).write({ active: null, history: [] }), /quota/)
  assert.equal(openSave(storage).data.active.length, 4)
})
