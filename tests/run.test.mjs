import test from 'node:test'
import assert from 'node:assert/strict'
import { games } from '../src/data/games.ts'
import { grantPendingRewards, collect, leaveShop, takeRewardItem } from '../src/engine/rewards.ts'
import { discardInventoryItem } from '../src/engine/objectives.ts'

function advance(run) {
  const rolls = [0.9, 0]
  grantPendingRewards(run, () => rolls.shift() ?? 0.9)
  collect(run)
  leaveShop(run)
}
import { generateStages } from '../src/engine/generation.ts'
import { createRun, startRun, review, retry, finalize, totals } from '../src/engine/run.ts'

const start = () => startRun(generateStages(games, 3, () => 0.5))
function mark(run, ...values) {
  review(run).objectives.forEach((o,i) => run.attempt.marks[o.id] = values[i])
  return run
}

test('a missed secondary allows a retry and the lower score replaces the first', () => {
  const first = mark(start(), true, true, false)
  assert.equal(review(first).score, 150)
  const next = retry(first)
  assert.equal(next.retries, 0)
  assert.deepEqual(review(next).objectives, review(first).objectives)
  assert.deepEqual(next.attempt.marks, {})
  assert.equal(review(next).canRetry, false)
  const done = finalize(mark(next, false, false, true))
  assert.equal(done.results[0].score, 25)
  assert.equal(done.results[0].attempts, 2)
  assert.equal(done.retries, 0)
  assert.equal(finalize(done), done)
})

test('ending a stage records unmarked objectives as failures and keeps marked results', () => {
  const empty = finalize(start())
  assert.equal(empty.phase.kind, 'chest')
  assert.equal(empty.results[0].score, 0)
  assert.deepEqual(empty.results[0].outcomes.map(outcome => outcome.passed), [false, false, false])

  const partial = finalize(mark(start(), true, undefined, false))
  assert.deepEqual(partial.results[0].outcomes.map(outcome => outcome.passed), [true, false, false])
  assert.equal(partial.results[0].score, partial.results[0].outcomes[0].earned)
  assert.ok(partial.results[0].score > 0)
})

test('secondary marks survive primary corrections and score half points on failure', () => {
  const run = mark(start(), undefined, true, true)
  assert.equal(review(run).score, 50)
  const id = review(run).stage.primary.id
  run.attempt.marks[id] = true
  assert.equal(review(run).score, 200)
  run.attempt.marks[id] = false
  assert.equal(review(run).score, 50)
  assert.equal(review(run).canRetry, true)
  const done = finalize(run)
  assert.deepEqual(done.results[0].outcomes.map(o => [o.passed, o.earned]),
    [[false, 0], [true, 25], [true, 25]])
  assert.equal(totals(done).stages, 50)
})

test('partial and perfect reports can retry, leftover tokens score once', () => {
  for (const attempt of [start(), mark(start(), false), mark(start(), true, true, true)]) {
    const next = retry(attempt)
    assert.equal(next.retries, 0)
    assert.equal(next.attempt.number, 2)
    assert.deepEqual(next.attempt.marks, {})
  }
  let run = start()
  for (let i=0; i<3; i++) {
    mark(run, true, true, true)
    run = finalize(run)
    advance(run)
  }
  assert.equal(finalize(run), run)
  assert.deepEqual(totals(run), { stages: 600, bonus: 10, total: 610 })
})

test('exhausting shared retries never ends the run', () => {
  let run = start()
  for (let i=0; i<2; i++) {
    if (i === 0) run = retry(mark(run, false, true, true))
    run = finalize(mark(run, false, false, false))
    advance(run)
  }
  assert.equal(run.retries, 0)
  mark(run, false, false, false)
  assert.equal(retry(run), run)
  assert.equal(finalize(run).results.length, 3)
})

test('mandatory chest after failures, one payout per stage, none after the final stage', () => {
  let run = start()
  assert.equal(run.wallet.gold, 50)
  for (const roll of [0, 0.999]) {
    run = finalize(mark(run, false, false, false))
    collect(run)
    leaveShop(run)
    assert.equal(run.phase.kind, 'chest')
    assert.equal(review(run), null)
    assert.equal(finalize(run), run)
    const before = run.wallet.gold
    grantPendingRewards(run, () => roll)
    grantPendingRewards(run, () => assert.fail('duplicate roll'))
    assert.equal(run.wallet.gold, before + (roll === 0 ? 75 : 100))
    assert.equal(run.wallet.relics.length, run.results.length)
    assert.equal(run.wallet.inventory.length, 1)
    collect(run)
    assert.equal(run.phase.kind, 'shop')
    assert.equal(run.phase.stock.length, 5)
    assert.equal(review(run), null)
    leaveShop(run)
  }
  run = finalize(mark(run, true, true, true))
  advance(run)
  assert.equal(run.phase.kind, 'finished')
  assert.equal(run.wallet.gold, 225)
  assert.equal(run.wallet.relics.length, 2)
  assert.equal(start().wallet.gold, 50)
})

test('a chest item stays pending until explicitly taken after making space', () => {
  for (const takeItem of [true, false]) {
    const run = finalize(mark(start(), true, true, true))
    const filler = { name: 'Test item', kind: 'consumable' }
    run.wallet.inventory = [filler, filler, filler]
    grantPendingRewards(run, () => 0)
    assert.equal(run.phase.overflow, true)
    const reward = run.phase.consumable
    assert.equal(takeRewardItem(run), false)
    assert.deepEqual(run.wallet.inventory, [filler, filler, filler])
    discardInventoryItem(run, 1)
    assert.deepEqual(run.wallet.inventory, [filler, filler])
    if (takeItem) {
      assert.ok(takeRewardItem(run))
      assert.equal(run.phase.kind, 'loot')
      assert.equal(takeRewardItem(run), false)
    }
    collect(run)
    assert.equal(run.phase.kind, 'shop')
    assert.deepEqual(run.wallet.inventory, takeItem ? [filler, filler, reward] : [filler, filler])
    assert.equal(run.interludes[1].chest.consumable, takeItem ? reward.name : undefined)
  }
})

test('independent chest rolls allow all four combinations at the 20% boundary', () => {
  for (const blessing of [0.199, 0.2]) {
    for (const curse of [0.199, 0.2]) {
      const run = finalize(mark(start(), true, true, true))
      const rolls = [0, 0, 0.8, blessing, curse]
      grantPendingRewards(run, () => rolls.shift() ?? 0)
      collect(run)
      leaveShop(run)
      const stage = review(run).stage
      assert.equal(stage.modifiers.some(m => m.kind === 'blessing'), blessing < 0.2)
      assert.equal(stage.modifiers.some(m => m.kind === 'curse'), curse < 0.2)
      assert.equal(review(mark(run, true, true, false)).score, curse < 0.2 ? 200 : 150)
      const next = retry(run)
      assert.deepEqual(review(next).stage.modifiers, stage.modifiers)
      const done = finalize(mark(next, false, true, true))
      assert.equal(done.results[1].score, 50)
      advance(done)
      assert.deepEqual(review(done).stage.modifiers, [])
    }
  }
})

test('Stripped Ascension 5 reduces blessings and raises curse odds on failure', () => {
  const game = games.find(game => game.id === 'cloverpit')
  const run = createRun([game], 3, () => 0.5, 5, true)
  const rolls = [0.15, 0.4]
  const next = finalize(run, () => rolls.shift() ?? 0)
  assert.deepEqual(review(next).stage.modifiers.map(modifier => modifier.kind), ['curse'])
})

test('Stripped mode rolls both chest modifier chances directly for the next stage', () => {
  for (const blessing of [0.199, 0.2]) {
    for (const curse of [0.199, 0.2]) {
      const game = games.find(game => game.id === 'cloverpit')
      const run = createRun([game], 3, () => 0.5, 0, true)
      const rolls = [blessing, curse]
      const next = finalize(run, () => rolls.shift() ?? 0)
      assert.equal(next.phase.kind, 'stage')
      assert.deepEqual(run.stages[1].modifiers, [])
      assert.deepEqual(next.stages[2].modifiers, [])
      const modifiers = review(next).stage.modifiers
      assert.equal(modifiers.some(modifier => modifier.kind === 'blessing'), blessing < 0.2)
      assert.equal(modifiers.some(modifier => modifier.kind === 'curse' && modifier.pendingReveal && modifier.points === 50), curse < 0.2)
      const last = finalize(next, () => 0.5)
      assert.equal(finalize(last, () => assert.fail('The last stage has no reward roll')).phase.kind, 'finished')
    }
  }
})
