import test from 'node:test'
import assert from 'node:assert/strict'
import { games, reserveGame } from '../src/data/games.ts'
import { items } from '../src/data/items.ts'
import { levels } from '../src/data/ascensions.ts'
import { generateStage } from '../src/engine/generation.ts'
import { createRun, finalize, review, retry, totals, points } from '../src/engine/run.ts'
import { acquire, capacity, chooseStarter } from '../src/engine/relics.ts'
import { openChest, collect, leaveShop } from '../src/engine/rewards.ts'
import { useItem } from '../src/engine/objectives.ts'
import { unavailable } from '../src/engine/shop.ts'

const normal = () => 0.5
const item = name => items.find(i => i.name === name)
function start(level, length = 3) {
  const run = createRun(games, length, reserveGame, normal, level)
  chooseStarter(run, 'Excalibur', normal)
  return run
}
function spend(run, name, target = '', roll = 0.5) {
  run.wallet.inventory = [item(name)]
  assert.ok(useItem(run, 0, target, '', () => roll))
}
function mark(run, passed) {
  for (const o of review(run).objectives) run.attempt.marks[o.id] = passed
  return run
}

test('each game and reserve use exact tier boundaries for both categories', () => {
  for (const game of [...games, reserveGame]) {
    for (const level of levels) {
      const counts = { easy: 0, normal: 0, hard: 0 }
      for (let i = 0; i < 100; i++) {
        const { primary, secondary } = generateStage(game, () => i / 100, level)
        counts[primary.difficulty]++
        assert.ok(secondary.every(o => o.difficulty === primary.difficulty))
        assert.equal(new Set(secondary.map(o => o.family ?? o.id)).size, 2)
      }
      assert.deepEqual(counts, level === 0 ? { easy: 25, normal: 50, hard: 25 } :
        level < 4 ? { easy: 20, normal: 60, hard: 20 } :
        { easy: 10, normal: 50, hard: 40 })
    }
  }
})

test('all lengths and levels apply cumulative restrictions and one final multiplier', () => {
  for (const level of levels) {
    for (const length of [3, 4, 5]) {
      let run = start(level, length)
      const tokens = (length === 5 ? 3 : 2) - Number(level > 0)
      assert.equal(run.retries, tokens)
      assert.equal(capacity(run.wallet), level >= 3 ? 2 : 3)
      for (let i = 0; i < length; i++) {
        assert.equal(review(run).stage.modifiers.length, Number(level === 5))
        run = finalize(mark(run, true))
        if (i + 1 === length) break
        assert.equal(totals(run).total, totals(run).stages)
        const owned = run.wallet.relics
        const pool = items.filter(o => o.kind === 'relic' && !owned.includes(o))
        const reward = item(['Golden Tooth', 'Backpack', 'Black Heart', 'Scholar’s Lens'][i])
        const rolls = [0, (pool.indexOf(reward) + 0.5) / pool.length]
        openChest(run, () => rolls.shift() ?? 0.9)
        collect(run)
        leaveShop(run)
      }
      const raw = length * (level === 5 ? 250 : 200) + tokens * 10
      assert.equal(totals(run).total, Math.round(raw * [100, 110, 120, 135, 150, 200][level] / 100))
    }
  }
})

test('blessing chance halves before Feather and Clover overrides it', () => {
  for (const [feather, chance] of [[false, 0.1], [true, 0.25]]) {
    for (const roll of [chance - 0.001, chance, 0.99]) {
      let run = start(2)
      if (feather) acquire(run, item('Angel’s Feather'))
      if (roll === 0.99) spend(run, 'Lucky Clover')
      run = finalize(mark(run, false))
      const rolls = [0, 0.99, 0.9, roll, 0.99]
      openChest(run, () => rolls.shift() ?? 0)
      assert.equal(run.stages[1].modifiers.length, Number(roll < chance || roll === 0.99))
    }
  }
})

test('Backpack expands two slots to three and shop respects the new limit', () => {
  const run = start(3)
  const offer = { item: item('Dice'), sold: false }
  run.wallet.gold = 200
  run.wallet.inventory.push(item('Holy Water'), item('Dice'))
  assert.equal(unavailable(run.wallet, offer), 'Inventory full')
  acquire(run, item('Backpack'))
  assert.equal(capacity(run.wallet), 3)
  assert.equal(unavailable(run.wallet, offer), '')
  run.wallet.inventory.push(item('Holy Water'))
  assert.equal(unavailable(run.wallet, offer), 'Inventory full')
})

test('Ascension 4 weights cover scrolls, Compass, Bow and bounty with two-step transmutation', () => {
  const run = start(4)
  const stage = run.stages[0]
  spend(run, 'Primary Scroll', stage.primary.id, 0.6)
  assert.equal(stage.primary.difficulty, 'hard')
  for (const tier of ['normal', 'easy']) {
    spend(run, 'Transmutation Stone', stage.primary.id)
    assert.equal(stage.primary.difficulty, tier)
    assert.equal(points(stage.primary, run.wallet), 170)
  }
  acquire(run, item('Hunting Bow'), () => 0.6)
  assert.equal(stage.secondary.at(-1).difficulty, 'hard')
  spend(run, 'Broken Compass', '', 0.6)
  spend(run, 'Bounty Contract', '', 0.6)
  const goals = review(run).objectives
  assert.equal(new Set(goals.map(o => o.family ?? o.id)).size, 5)
  assert.ok(goals.every(o => o.difficulty === 'hard'))
})

test('Ascension 5 allows removal or conversion, respects retry and stacks with chest curses', () => {
  for (const name of ['Holy Water', 'Holy Chalice']) {
    let run = start(5)
    spend(run, name, run.stages[0].modifiers[0].name)
    run = retry(mark(run, false))
    spend(run, 'Broken Compass')
    assert.equal(run.stages[0].modifiers.length, Number(name === 'Holy Chalice'))
    assert.ok(run.stages[0].modifiers.every(m => m.kind === 'blessing'))
    run = finalize(mark(run, false))
    acquire(run, item('Black Heart'))
    const rolls = [0, 0.99, 0.9, 0.9, 0]
    openChest(run, () => rolls.shift() ?? 0)
    collect(run)
    leaveShop(run)
    leaveShop(run)
    assert.equal(run.wallet.gold, 200)
    assert.equal(new Set(run.stages[1].modifiers.map(m => m.name)).size, 2)
  }
})
