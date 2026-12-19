import test from 'node:test'
import assert from 'node:assert/strict'
import { games } from '../src/data/games.ts'
import { items } from '../src/data/items.ts'
import { createRun, finalize, retry, review } from '../src/engine/run.ts'
import { chooseStarter, discardRelic } from '../src/engine/relics.ts'
import { useItem } from '../src/engine/objectives.ts'
import { addStageModifier, applyModifierItem } from '../src/engine/modifiers.ts'
import { collect, leaveShop, openChest } from '../src/engine/rewards.ts'
import { rerollShop, shopRerollPrice } from '../src/engine/shop.ts'
import { openSave, record } from '../src/stores/saves.ts'
import { summarizeItems, summarizeObjectives, summarizeOverview } from '../src/engine/statistics.ts'

const random = () => 0.5

test('Stats preserves gameplay events through reload and reports coverage for legacy entries', () => {
  const game = games.find(game => game.id === 'balatro')
  let run = createRun([game], 3, random)
  const starter = run.phase.choices[0].name
  chooseStarter(run, starter, random)
  discardRelic(run, 0)
  const stage = run.stages[0]
  run.attempt.marks[stage.primary.id] = true
  run = retry(run)

  const replaced = stage.secondary.find(objective => objective.kind === 'normal')
  run.wallet.inventory.push(items.find(item => item.name === 'Secondary Scroll'))
  assert.equal(useItem(run, 0, replaced.id, '', random), true)
  assert.equal(addStageModifier(run, 'curse', random), true)
  assert.equal(applyModifierItem(run, 'Holy Water', stage.modifiers[0].name, random), true)

  let saved = null
  const storage = { getItem: () => saved, setItem: (_, value) => { saved = value } }
  openSave(storage).write({ active: run, history: [] })
  run = openSave(storage).data.active

  let expectedSpent = 0
  for (let index = 0; index < run.length; index++) {
    for (const objective of review(run).objectives) {
      run.attempt.marks[objective.id] = objective.kind === 'stretch' ? 1 : true
    }
    run = finalize(run)
    if (run.phase.kind === 'chest') {
      openChest(run, () => 0.95)
      collect(run, random)
      expectedSpent += shopRerollPrice(run.wallet)
      assert.equal(rerollShop(run, random), true)
      leaveShop(run)
    }
  }
  const entry = record(run, 10)
  openSave(storage).write({ active: null, history: [entry] })
  const [tracked] = openSave(storage).data.history
  const { stats, ...legacy } = tracked
  const itemsSummary = summarizeItems([tracked, legacy])
  assert.equal(itemsSummary.tracked, 1)
  assert.equal(itemsSummary.economy, 1)
  assert.equal(itemsSummary.spent, expectedSpent)
  assert.equal(itemsSummary.earned, tracked.gold + expectedSpent - 50)
  assert.equal(itemsSummary.chests, 4)
  assert.equal(itemsSummary.retries, 2)
  assert.equal(itemsSummary.curses, 1)
  assert.equal(itemsSummary.rerolls, 1)
  assert.ok(itemsSummary.relics.some(([name]) => name === starter))
  assert.deepEqual(itemsSummary.consumables, [['Secondary Scroll', 2]])
  assert.equal(summarizeItems([legacy]).rerolls, undefined)

  const objectives = summarizeObjectives([tracked], game.id)
  assert.equal(objectives.find(row => row.objective.id === replaced.id).rerolled, 1)
  assert.equal(objectives.reduce((sum, row) => sum + row.attempted, 0), tracked.objectives + 1)
  assert.equal(summarizeOverview([tracked], tracked.results).perfectRuns, 1)
})
