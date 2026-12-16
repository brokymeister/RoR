import { canOfferRelic, chooseStarter } from '../src/engine/relics.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { games, reserveGame } from '../src/data/games.ts'
import { items } from '../src/data/items.ts'
import { useItem } from '../src/engine/objectives.ts'
import { createRun, finalize, review, totals } from '../src/engine/run.ts'
import { openChest, collect, leaveShop } from '../src/engine/rewards.ts'

for (const [length, retries, shops] of [[3, 1, [1, 2]], [4, 2, [1, 2, 3]], [5, 2, [1, 2, 3, 4]]]) {
  test(`one selected game fills all ${length} stages with separate objective rolls`, () => {
    const game = games.find(g => g.id === 'balatro')
    let rolls = 0
    const run = createRun([game], length, reserveGame, () => rolls++ < 6 ? 0 : 0.99)
    assert.equal(run.stages.length, length)
    assert.ok(run.stages.every(stage => stage.game === game && stage.secondary.length === 2))
    assert.equal(new Set(run.stages.map(stage => stage.secondary)).size, length)
    assert.equal(run.stages[0].primary.difficulty, 'easy')
    assert.equal(run.stages[1].primary.difficulty, 'hard')
  })

  test(length + ' games follow the correct chest, shop and scoring schedule', () => {
    const selected = games.slice(-length)
    let run = createRun(selected, length, reserveGame, () => 0.5)
    run.phase.choices[0] = items.find(item => item.name === 'Remote Control')
    chooseStarter(run, 'Remote Control')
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
      // Keep this baseline free of score modifiers.
      const pool = items.filter(item => item.kind === 'relic' && canOfferRelic(run, item) && !run.wallet.relics.includes(item))
      const name = ['Utility Belt', 'Money Tree', 'Eraser', 'Necronomicon'][i - 1]
      const rolls = [0.9, (pool.findIndex(item => item.name === name) + 0.5) / pool.length]
      openChest(run, () => rolls.shift() ?? 0.9)
      collect(run)
      if (run.phase.kind === 'shop') {
        actualShops.push(i)
        leaveShop(run)
      }
      assert.equal(run.phase.kind, 'stage')
    }
    assert.deepEqual(actualShops, shops)
    assert.equal(run.phase.kind, 'finished')
    assert.equal(run.wallet.relics.length, length)
    assert.equal(totals(run).total, 200 * length + retries * 10)
  })

  test(length + ' games allow a short pool and keep Compass inside a larger pool', () => {
    const short = games.slice(0, length - 1)
    const shortRun = createRun([...short, short[0]], length, reserveGame, () => 0)
    assert.equal(new Set(shortRun.stages.slice(0, length - 1).map(stage => stage.game.id)).size, length - 1)
    assert.equal(shortRun.stages.length, length)
    const pool = games.slice(-(length + 1))
    const run = createRun(pool, length, reserveGame, () => 0.99)
    chooseStarter(run, run.phase.choices[0].name)
    assert.ok(pool.includes(run.reserve))
    assert.ok(!run.stages.some(s => s.game === run.reserve))
    run.wallet.inventory.push(items.find(i => i.name === 'Broken Compass'))
    assert.ok(useItem(run, 0))
    assert.equal(new Set(run.stages.map(s => s.game.id)).size, length)
    assert.ok(run.stages.every(s => pool.includes(s.game)))
  })
}

test('Compass uses unseen games first and remembers every game rerolled out of', () => {
  const pool = games.slice(-4)
  const run = createRun(pool, 3, reserveGame, () => 0)
  chooseStarter(run, run.phase.choices[0].name)
  const compass = items.find(item => item.name === 'Broken Compass')
  run.wallet.inventory = [compass, compass, compass, compass]
  const appeared = [run.stages[0].game.id]
  for (let i = 0; i < 3; i++) {
    assert.ok(useItem(run, 0, '', '', () => 0))
    const gameId = run.stages[0].game.id
    assert.ok(!appeared.includes(gameId))
    assert.deepEqual(run.rerolledGameIds, appeared)
    appeared.push(gameId)
    if (i === 0) {
      assert.ok(run.stages.slice(1).every(stage => !appeared.includes(stage.game.id)))
    }
  }
  assert.ok(useItem(run, 0, '', '', () => 0))
  assert.ok(appeared.includes(run.stages[0].game.id))
  assert.notEqual(run.stages[0].game.id, appeared.at(-1))
})
