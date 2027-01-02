import test from 'node:test'
import assert from 'node:assert/strict'
import { proxy } from 'svelte/internal/client'
import { games } from '../src/data/games.ts'
import { items } from '../src/data/items.ts'
import { createRun, review, finalize, retry, totals } from '../src/engine/run.ts'
import { chooseStarter, discardRelic } from '../src/engine/relics.ts'
import { discardInventoryItem, useItem } from '../src/engine/objectives.ts'
import { grantPendingRewards, collect, leaveShop } from '../src/engine/rewards.ts'
import { price, purchase, rerollShop } from '../src/engine/shop.ts'
import { applyGameSettings } from '../src/stores/gameSettings.ts'
import { openSave, record, rankings, revealStage } from '../src/stores/saves.ts'
import { legacyGame } from './fixtures/legacyGame.mjs'
import { backgroundStage } from '../src/lib/backgroundStage.ts'

function memory(value = null) {
  return { getItem: () => value, setItem: (_, next) => { value = next } }
}
const normal = () => 0.5

test('saved Bribery becomes Golden Idol and keeps gold already awarded', () => {
  const run = createRun(games, 3, normal)
  chooseStarter(run, run.phase.choices[0].name, normal)
  run.wallet.relics = [{
    ...items.find(item => item.name === 'Golden Idol'),
    name: 'Bribery',
    description: '+100 gold whenever you reveal a curse.',
  }]
  run.wallet.gold = 150
  const storage = memory(JSON.stringify({ active: run, history: [] }))
  const save = openSave(storage)
  assert.equal(save.data.active.wallet.relics[0].name, 'Golden Idol')
  assert.equal(save.data.active.wallet.relics[0].description, '+50 gold whenever you reveal a curse.')
  assert.equal(save.data.active.wallet.gold, 150)
  save.write(save.data)
  assert.equal(openSave(storage).data.active.wallet.gold, 150)
})

test('unfinished Stardew gold rolls gain 2500g on reload and retain the primary penalty', () => {
  const run = createRun(games, 3, normal)
  run.ascension = 3
  chooseStarter(run, run.phase.choices[0].name, normal)
  run.wallet.relics = []
  const game = games.find(g => g.id === 'stardew-valley')
  const gold = game.objectives.find(o => o.id === 'stardew-valley-s1')
  assert.deepEqual(gold.thresholds, [1000, 1500, 2000, 2500])
  const primary = game.objectives.find(o => o.category === 'primary')
  Object.assign(run.stages[0], { game, primary, secondary: [{ ...gold, thresholds: gold.thresholds.slice(0, 3) }] })
  const storage = memory(JSON.stringify({ active: run, history: [] }))
  const save = openSave(storage)
  const active = save.data.active
  assert.deepEqual(active.stages[0].secondary[0].thresholds, gold.thresholds)
  assert.deepEqual(review(active).objectiveScores[1].stretchRange, [20, 80])
  active.attempt.marks[primary.id] = false
  for (const level of [1, 2, 3, 4]) {
    active.attempt.marks[gold.id] = level
    const stage = review(active)
    assert.equal(stage.objectiveScores[1].cardPoints, level * 20)
    assert.equal(stage.objectiveScores[1].earned, level * 5)
    assert.equal(stage.score, level * 5)
  }
  delete active.attempt.marks[gold.id]
  active.attempt.marks[primary.id] = true
  assert.deepEqual(review(active).objectiveScores[1].stretchRange, [20, 80])
  active.attempt.marks[gold.id] = 4
  save.write(save.data)
  assert.equal(review(openSave(storage).data.active).objectiveScores[1].earned, 80)
})

test('rewards and shop retain the revealed background through reload until the next stage', () => {
  let run = createRun(games, 3, normal)
  assert.equal(backgroundStage(run), undefined)
  chooseStarter(run, run.phase.choices[0].name)
  const id = run.stages[0].game.id
  const backgroundCycles = { [id]: 3 }
  revealStage(run.stages[0], backgroundCycles, run.wallet)
  assert.equal(backgroundStage(run).backgroundSequence, 3)
  run = finalize(run)
  for (const phase of ['chest', 'loot', 'shop']) {
    assert.equal(run.phase.kind, phase)
    const storage = memory()
    openSave(storage).write({ active: run, history: [], backgroundCycles })
    run = openSave(storage).data.active
    assert.equal(backgroundStage(run), run.stages[0])
    assert.equal(backgroundStage(run).backgroundSequence, 3)
    if (phase === 'chest') grantPendingRewards(run, () => 0.95)
    if (phase === 'loot') collect(run, normal)
  }
  leaveShop(run)
  assert.equal(backgroundStage(run), undefined)
  revealStage(run.stages[1], backgroundCycles, run.wallet)
  assert.equal(backgroundStage(run), run.stages[1])
})

test('resuming refreshes retry wording without changing inventory or retries', () => {
  const active = createRun(games, 3, normal)
  const oldItem = name => ({ ...items.find(item => item.name === name), description: 'Gain 1 Retry Token.' })
  active.wallet.inventory = [oldItem('Fairy in a Bottle')]
  active.wallet.relics = [oldItem('Dio’s Best Friend')]
  const resumed = openSave(memory(JSON.stringify({ active, history: [] }))).data.active
  assert.equal(resumed.retries, active.retries)
  for (const item of [...resumed.wallet.inventory, ...resumed.wallet.relics]) {
    assert.deepEqual(item, items.find(current => current.name === item.name))
    assert.doesNotMatch(item.description, /token/i)
  }
})

test('Super Auto Pets is absent from the catalog and can still resume from a legacy save', () => {
  assert.ok(!games.some(game => game.id === legacyGame.id))
  const active = createRun([legacyGame], 3, normal, 0, true)
  const storage = memory()
  openSave(storage).write({ active, history: [] })
  const resumed = openSave(storage).data.active
  assert.equal(review(resumed).stage.game.id, legacyGame.id)
  assert.equal(finalize(resumed).results[0].game, legacyGame.name)
})

for (const [gameId, suffix] of [
  ['dungeons-and-degenerate-gamblers', ' more cards'],
  ['clash-royale', ' Crown Towers'],
]) test(`saved ${gameId} stretch objectives use the current button labels and keep their marks`, () => {
  const game = games.find(game => game.id === gameId)
  const active = createRun([game], 3, normal, 0, true)
  const s1 = game.objectives.find(objective => objective.iconId === 's1')
  const old = { ...s1, milestoneUnit: { suffix } }
  const stage = active.stages[0]
  stage.secondary[0] = old
  stage.game = { ...game, objectives: game.objectives.map(objective => objective.id === old.id ? old : objective) }
  active.attempt.marks[old.id] = 3
  const storage = memory()
  openSave(storage).write({ active, history: [] })
  const resumed = openSave(storage).data.active
  assert.deepEqual(resumed.stages[0].secondary[0], s1)
  assert.deepEqual(resumed.stages[0].game.objectives.find(objective => objective.id === old.id), s1)
  assert.equal(resumed.attempt.marks[old.id], 3)
})

test('Stripped mode skips the economy, keeps retries and persists into completed records', () => {
  for (const length of [3, 4, 5]) {
    const storage = memory()
    let run = createRun(games, length, normal, 3, true)
    const startingTokens = run.retries
    assert.equal(run.phase.kind, 'stage')
    assert.equal(run.ascension, 3)
    assert.deepEqual(run.wallet, { baseSlots: 0, gold: 0, inventory: [], relics: [] })

    run.attempt.marks = Object.fromEntries(review(run).objectives.map(objective => [objective.id, false]))
    run = retry(run)
    assert.equal(run.retries, startingTokens - 1)

    for (let i = 0; i < length; i++) {
      assert.equal(run.phase.kind, 'stage')
      grantPendingRewards(run, () => assert.fail('Stripped mode has no chest'))
      assert.deepEqual(run.stages[i].modifiers, [])
      for (const objective of review(run).objectives) {
        run.attempt.marks[objective.id] = objective.kind === 'stretch' ? 1 : true
      }
      run = finalize(run, normal)
      if (i === 0) {
        openSave(storage).write({ active: run, history: [] })
        run = openSave(storage).data.active
        assert.equal(run.strippedMode, true)
        assert.equal(run.stages[1].revealedSlots, undefined)
      }
    }
    assert.equal(run.phase.kind, 'finished')
    const entry = record(run)
    openSave(storage).write({ active: null, history: [entry] })
    const [saved] = openSave(storage).data.history
    assert.equal(saved.strippedMode, true)
    assert.equal(saved.gold, 0)
    assert.deepEqual(saved.relics, [])
    assert.deepEqual(saved.usedItems, [])
    assert.equal(saved.interludes, undefined)
    assert.equal(saved.score.bonus, (startingTokens - 1) * 10)
    assert.equal(saved.ascension, 3)
    assert.equal(saved.score.total, Math.round((saved.score.stages + saved.score.bonus) * 130 / 100))
  }
})

test('the first discard of an unrevealed stage is saved from Svelte state and reaches the completed record', () => {
  const storage = memory()
  const active = proxy(createRun(games, 3, normal))
  const starter = active.phase.choices[0].name
  chooseStarter(active, starter)
  assert.equal(active.stages[0].revealedSlots, undefined)
  discardRelic(active, 0)

  const discards = [{ stage: 1, phase: 'stage', attempt: 1, name: starter }]
  openSave(storage).write({ active, history: [] })
  let run = openSave(storage).data.active
  assert.deepEqual(run.discardedItems, discards)
  for (let i = 0; i < run.length; i++) {
    revealStage(run.stages[i], {}, run.wallet)
    for (const objective of review(run).objectives) run.attempt.marks[objective.id] = true
    run = finalize(run)
    if (run.phase.kind === 'chest') {
      grantPendingRewards(run, () => 0.95)
      collect(run, normal)
      leaveShop(run)
    }
  }
  assert.deepEqual(record(run).discardedItems, discards)
})

test('background cycles persist across runs and a revealed stage keeps its place', () => {
  const game = games[0]
  const other = games[1]
  const active = createRun([game], 3, normal)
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
  const next = createRun([game], 3, normal)
  revealStage(next.stages[0], saved.backgroundCycles)
  revealStage(next.stages[1], saved.backgroundCycles)
  assert.equal(next.stages[0].backgroundSequence, 1)
  assert.equal(next.stages[1].backgroundSequence, 2)
  const anotherGame = createRun([other], 3, normal)
  revealStage(anotherGame.stages[0], saved.backgroundCycles)
  assert.equal(anotherGame.stages[0].backgroundSequence, 0)
})

test('reloading preserves configured primary difficulty and its mark', () => {
  const game = games.find(entry => entry.id === 'balatro')
  const configured = applyGameSettings(game, { primaryLevels: { easy: 1, normal: 4, hard: 7 } })
  const active = createRun([configured], 3, normal)
  const stage = active.stages[0]
  assert.match(stage.primary.description, /Blue Stake/)
  active.attempt.marks[stage.primary.id] = true
  const storage = memory()
  openSave(storage).write({ active, history: [] })
  const loaded = openSave(storage).data.active
  assert.deepEqual(loaded.stages[0].primary, JSON.parse(JSON.stringify(stage.primary)))
  assert.equal(loaded.attempt.marks[stage.primary.id], true)
})

test('reload every phase without regenerating choices, payouts, items, marks or stock', () => {
  const storage = memory()
  function reload(active) {
    openSave(storage).write({ active, history: [] })
    const copy = openSave(storage).data.active
    assert.deepEqual(copy, JSON.parse(JSON.stringify(active)))
    return copy
  }
  let run = reload(createRun(games, 3, normal, 5))
  assert.throws(() => record(run))
  chooseStarter(run, run.phase.choices[0].name)
  const id = review(run).stage.primary.id
  run.attempt.marks[id] = false
  run.wallet.inventory.push(items.find(i => i.name === "Pandora's Box"))
  assert.ok(useItem(run, 0, '', '', normal))
  assert.equal(run.discardedItems, undefined)
  const discardedName = run.wallet.inventory[0].name
  discardInventoryItem(run, 0)
  const discardedStarter = run.wallet.relics[0].name
  discardRelic(run, 0)
  run = reload(run)
  assert.equal(run.attempt.marks[id], false)
  assert.equal(run.usedItems.length, 1)
  for (const goal of review(run).objectives) run.attempt.marks[goal.id] = false
  run = reload(retry(run))
  assert.equal(run.attempt.number, 2)
  const expectedChests = []
  let expectedPurchase
  for (let i = 0; i < 3; i++) {
    for (const goal of review(run).objectives) run.attempt.marks[goal.id] = true
    run = finalize(run)
    if (i === 2) break
    run = reload(run)
    const rolls = [0.95, 0.95, 0.95, i === 0 ? 0 : 0.95, 0.95]
    grantPendingRewards(run, () => rolls.shift() ?? 0)
    expectedChests.push({ gold: run.phase.gold, relic: run.phase.relic.name,
      modifiers: i === 0 ? [{ kind: 'blessing' }] : [] })
    run = reload(run)
    grantPendingRewards(run, () => assert.fail('rerolled loot'))
    collect(run, normal)
    if (i === 1) {
      const offer = run.phase.stock[3]
      expectedPurchase = { name: offer.item.name, gold: price(run.wallet, offer.item) }
      purchase(run, offer)
      assert.equal(offer.sold, true)
      run = reload(run)
      const gold = run.wallet.gold
      purchase(run, run.phase.stock[3])
      assert.equal(run.wallet.gold, gold)
      discardRelic(run, run.wallet.relics.findIndex(relic => relic.name === expectedPurchase.name))
      assert.ok(rerollShop(run, normal))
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
  assert.equal(history[0].usedItems[0].name, "Pandora's Box")
  assert.deepEqual(history[0].leftoverItems, run.wallet.inventory.map(item => item.name))
  assert.equal(history[0].results[0].attempts, 2)
  assert.deepEqual(history[0].discardedItems, [
    { stage: 1, phase: 'stage', attempt: 1, name: discardedName },
    { stage: 1, phase: 'stage', attempt: 1, name: discardedStarter },
    { stage: 2, phase: 'shop', name: expectedPurchase.name },
  ])
  assert.deepEqual(history[0].interludes, {
    1: { chest: expectedChests[0], shop: { purchases: [], rerolls: 0 } },
    2: { chest: expectedChests[1], shop: { purchases: [expectedPurchase], rerolls: 1 } },
  })
  assert.ok(history[0].results[1].modifiers.some(modifier => modifier.kind === 'blessing' && modifier.name))
})

test('ranking separates lengths and filters by ascension and objective count without reordering history', () => {
  const row = (total, length, ascension, objectives) => ({ score: { total }, length, ascension, objectives })
  const list = [row(10,3,0,9), row(80,4,0,12), row(50,3,1,9), row(40,3,0,10)]
  assert.deepEqual(rankings(list), [list[1], list[2], list[3], list[0]])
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
  const run = createRun(games, 4)
  openSave(storage).write({ active: run, history: [] })
  assert.throws(() => stale.write(stale.data), /another tab/)
  storage.setItem = () => { throw new Error('quota') }
  assert.throws(() => openSave(storage).write({ active: null, history: [] }), /quota/)
  assert.equal(openSave(storage).data.active.length, 4)
})
