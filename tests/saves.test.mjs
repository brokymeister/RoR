import test from 'node:test'
import assert from 'node:assert/strict'
import { games, reserveGame } from '../src/data/games.ts'
import { items } from '../src/data/items.ts'
import { createRun, review, finalize, retry, totals } from '../src/engine/run.ts'
import { chooseStarter } from '../src/engine/relics.ts'
import { useItem } from '../src/engine/objectives.ts'
import { openChest, collect, leaveShop } from '../src/engine/rewards.ts'
import { purchase } from '../src/engine/shop.ts'
import { openSave, record, rankings, revealStage } from '../src/stores/saves.ts'

function memory(value = null) {
  return { getItem: () => value, setItem: (_, next) => { value = next } }
}
const normal = () => 0.5

test('background cycles persist across runs and a revealed stage keeps its place', () => {
  const game = games[0]
  const other = games[1]
  const active = createRun([game], 3, reserveGame, normal)
  const backgroundCycles = {}
  revealStage(active.stages[0], backgroundCycles)
  assert.equal(active.stages[0].backgroundSequence, 0)
  const storage = memory()
  openSave(storage).write({ active, history: [], backgroundCycles })
  const resumed = openSave(storage)
  revealStage(resumed.data.active.stages[0], resumed.data.backgroundCycles)
  assert.equal(resumed.data.active.stages[0].backgroundSequence, 0)
  assert.equal(resumed.data.backgroundCycles[game.id], 1)
  resumed.write({ ...resumed.data, active: null })

  const saved = openSave(storage).data
  const next = createRun([game], 3, reserveGame, normal)
  revealStage(next.stages[0], saved.backgroundCycles)
  revealStage(next.stages[1], saved.backgroundCycles)
  assert.equal(next.stages[0].backgroundSequence, 1)
  assert.equal(next.stages[1].backgroundSequence, 2)
  const anotherGame = createRun([other], 3, reserveGame, normal)
  revealStage(anotherGame.stages[0], saved.backgroundCycles)
  assert.equal(anotherGame.stages[0].backgroundSequence, 0)
})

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

test('reload refreshes old shop prices and migrates retired relics without replaying acquisition', () => {
  const active = createRun(games, 3, reserveGame, normal)
  const oldItem = (name, kind, price) => ({ name, kind, price, description: 'Old description' })
  active.wallet.gold = 140
  active.wallet.relics = [oldItem('Golden Tooth', 'relic', 200)]
  active.wallet.inventory = [oldItem('Wildcard', 'consumable', 100)]
  active.phase = { kind: 'shop', stock: [
    { item: oldItem('Golden Dice', 'consumable', 150), sold: true },
    { item: oldItem('Hunting Bow', 'relic', 200), sold: false },
  ] }
  const loaded = openSave(memory(JSON.stringify({ active, history: [] }))).data.active
  assert.equal(loaded.wallet.gold, 140)
  assert.equal(loaded.wallet.relics[0].name, 'Money Tree')
  assert.equal(loaded.wallet.inventory[0].price, 75)
  assert.equal(loaded.phase.stock[0].item.price, 125)
  assert.equal(loaded.phase.stock[0].sold, true)
  assert.notEqual(loaded.phase.stock[1].item.name, 'Hunting Bow')
})

test('older score breakdowns move curse points into the primary without changing totals', () => {
  let active = createRun(games, 3, reserveGame, normal)
  chooseStarter(active, active.phase.choices[0].name)
  active.stages[0].modifiers.push({ kind: 'curse', name: 'Example curse', points: 50 })
  for (const objective of review(active).objectives) active.attempt.marks[objective.id] = true
  active = finalize(active)
  const first = active.results[0]
  const primaryScore = first.outcomes[0].earned
  const legacy = { ...first, cursePoints: 50, outcomes: [
    { ...first.outcomes[0], earned: primaryScore - 50 }, ...first.outcomes.slice(1),
  ] }
  const history = [{ ...record({ ...active, phase: { kind: 'finished' }, results: [first, first, first] }),
    results: [legacy, first, first] }]
  active.results[0] = legacy
  const loaded = openSave(memory(JSON.stringify({ active, history }))).data
  for (const run of [loaded.active, loaded.history[0]]) {
    assert.equal(run.results[0].outcomes[0].earned, primaryScore)
    assert.equal(run.results[0].score, first.score)
    assert.equal('cursePoints' in run.results[0], false)
  }
  assert.deepEqual(loaded.history[0].score, history[0].score)
  const reloaded = openSave(memory(JSON.stringify(loaded))).data
  assert.deepEqual(reloaded, loaded)
})
