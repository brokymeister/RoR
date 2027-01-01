import test from 'node:test'
import assert from 'node:assert/strict'
import { games } from '../src/data/games.ts'
import { createRun, retry } from '../src/engine/run.ts'
import { chooseStarter } from '../src/engine/relics.ts'
import { collect, leaveShop, completeStage } from '../src/engine/rewards.ts'
import { summarizeItems, summarizeObjectives, summarizeOverview } from '../src/engine/statistics.ts'
import { openSave, record } from '../src/stores/saves.ts'
import { createHistoryBackup, readHistoryBackup } from '../src/stores/historyBackup.ts'

const random = () => 0.5
function completed(game = games[0], length = 3, stripped = false) {
  let run = createRun([game], length, random, 2, stripped)
  if (!stripped) chooseStarter(run, run.phase.choices[0].name, random)
  run.attempt.marks[run.stages[0].primary.id] = false
  run = retry(run)
  for (let i = 0; i < length; i++) {
    run = completeStage(run, stripped ? () => 0.05 : random)
    if (!stripped && i < length - 1) {
      assert.equal(run.phase.kind, 'loot')
      collect(run, random)
      leaveShop(run)
    }
  }
  return record(run)
}

test('a single backup preserves standard, stripped and older records and all derived stats', async () => {
  const legacy = completed()
  delete legacy.stats
  delete legacy.leftoverItems
  delete legacy.interludes
  const history = [completed(games[0], 5), completed(games[1], 4, true), legacy]
  history[0].leftoverItems = ['Primary Scroll', 'Primary Scroll']
  const file = createHistoryBackup(history)
  const restored = await readHistoryBackup(file)
  assert.deepEqual(restored, JSON.parse(JSON.stringify(history)))
  const stats = entries => [
    summarizeItems(entries), summarizeObjectives(entries, ''),
    summarizeOverview(entries, entries.flatMap(entry => entry.results)),
  ]
  assert.deepEqual(stats(restored), stats(JSON.parse(JSON.stringify(history))))
  let value = null
  const storage = { getItem: () => value, setItem: (_, next) => { value = next } }
  const active = createRun(games, 3, random)
  openSave(storage).write({ active, history: restored })
  const saved = openSave(storage).data
  assert.deepEqual(saved.history, restored)
  assert.deepEqual(saved.active, JSON.parse(JSON.stringify(active)))
})

test('restoring a matching backup checks for changes in another tab even if no write is needed', async () => {
  const file = createHistoryBackup([completed()])
  let value = JSON.stringify({ active: null, history: await readHistoryBackup(file) })
  const storage = { getItem: () => value, setItem: () => assert.fail('unexpected write') }
  const save = openSave(storage)
  const restored = { active: null, history: await readHistoryBackup(file) }
  save.write(restored)
  value = JSON.stringify({ active: null, history: [] })
  assert.throws(() => save.write(restored), /another tab/)
})

test('catalog objectives and modifiers round-trip across all games', async () => {
  for (const game of games) {
    const entry = completed(game, 3, true)
    entry.stats.objectiveEvents = game.objectives.map(objective => ({ objective, result: 'rerolled' }))
    entry.results[0].modifiers = Object.entries(game.modifiers ?? {}).flatMap(([kind, modifiers]) =>
      modifiers.map(modifier => ({ ...modifier, kind, points: 0 })))
    const restored = await readHistoryBackup(createHistoryBackup([entry]))
    assert.deepEqual(restored[0], JSON.parse(JSON.stringify(entry)), game.id)
  }
})

test('invalid, unsupported, incomplete and oversized files are rejected before restore', async () => {
  const source = await createHistoryBackup([completed()]).text()
  for (const modify of [
    data => { data.version++ },
    data => { data.format = 'other' },
    data => { data.history = [] },
    data => { data.active = {} },
    data => { data.history[0].results.pop() },
    data => { data.history[0].finished = 9e15 },
    data => { data.history[0].score.total = '42' },
    data => { data.history[0].leftoverItems = [null] },
    data => { data.history[0].stats.objectiveEvents[0].objective.description = {} },
    data => { data.history[0].interludes[1].chest.modifiers = [{ kind: '../other' }] },
    data => { data.history[0].results[0].modifiers = [{ kind: 'curse', points: 50, name: 'X', stackedName: {} }] },
  ]) {
    const data = JSON.parse(source)
    modify(data)
    await assert.rejects(readHistoryBackup(new Blob([JSON.stringify(data)])), /Invalid/)
  }
  await assert.rejects(readHistoryBackup(new Blob([source.replace('"score":', '"__proto__":{},"score":')])))
  await assert.rejects(readHistoryBackup(new Blob(['{'])))
  await assert.rejects(readHistoryBackup({ size: 11 * 1024 * 1024, text: () => assert.fail() }), /10 MB/)
})
