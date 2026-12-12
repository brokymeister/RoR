import test from 'node:test'
import assert from 'node:assert/strict'
import { games, reserveGame } from '../src/data/games.ts'
import { items } from '../src/data/items.ts'
import { useItem } from '../src/engine/objectives.ts'
import { createRun, finalize, review, totals } from '../src/engine/run.ts'
import { openChest, collect, leaveShop } from '../src/engine/rewards.ts'

for (const [length, retries, shops] of [[3, 2, [1, 2]], [4, 2, [1, 3]], [5, 3, [1, 4]]]) {
  test(length + ' games follow the correct chest, shop and scoring schedule', () => {
    const selected = games.slice(-length)
    let run = createRun(selected, length, reserveGame, () => 0)
    assert.equal(run.retries, retries)
    assert.equal(run.reserve, reserveGame)
    assert.equal(run.stages.length, length)
    assert.deepEqual(new Set(run.stages.map(s => s.game)), new Set(selected))
    const actualShops = []
    for (let i = 1; i <= length; i++) {
      const current = review(run)
      assert.equal(current.objectives.length, 3)
      for (const o of current.objectives) run.attempt.marks[o.id] = true
      run = finalize(run)
      if (i === length) break
      assert.equal(run.phase.kind, 'chest')
      openChest(run, () => 0.9)
      collect(run)
      if (run.phase.kind === 'shop') {
        actualShops.push(i)
        leaveShop(run)
      }
      assert.equal(run.phase.kind, 'stage')
    }
    assert.deepEqual(actualShops, shops)
    assert.equal(run.phase.kind, 'finished')
    assert.equal(run.wallet.relics.length, length - 1)
    assert.equal(totals(run).total, 200 * length + retries * 10)
  })

  test(length + ' games require enough distinct selections and keep Compass inside a larger pool', () => {
    const short = games.slice(0, length - 1)
    assert.throws(() => createRun([...short, short[0]], length, reserveGame), /Insufficient/)
    const pool = games.slice(-(length + 1))
    const run = createRun(pool, length, reserveGame, () => 0.99)
    assert.ok(pool.includes(run.reserve))
    assert.ok(!run.stages.some(s => s.game === run.reserve))
    run.wallet.inventory.push(items.find(i => i.name === 'Broken Compass'))
    assert.ok(useItem(run, 0))
    assert.equal(new Set(run.stages.map(s => s.game.id)).size, length)
    assert.ok(run.stages.every(s => pool.includes(s.game)))
  })
}
