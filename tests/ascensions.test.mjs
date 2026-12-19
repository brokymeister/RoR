import test from 'node:test'
import assert from 'node:assert/strict'
import { games } from '../src/data/games.ts'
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
  const run = createRun(games, length, normal, level)
  run.phase.choices[0] = item('Remote Control')
  chooseStarter(run, 'Remote Control', normal)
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

test('each game uses exact tier boundaries for both categories', () => {
  for (const game of games) {
    for (const level of levels) {
      const counts = { easy: 0, normal: 0, hard: 0 }
      const secondaryCounts = { easy: 0, normal: 0, hard: 0 }
      for (let i = 0; i < 100; i++) {
        const { primary, secondary } = generateStage(game, () => i / 100, level)
        counts[primary.difficulty]++
        for (const objective of secondary) secondaryCounts[objective.difficulty]++
        assert.equal(new Set(secondary.map(o => o.family ?? o.id)).size, 2)
      }
      const expected = level < 2 ? { easy: 30, normal: 50, hard: 20 } :
        level < 4 ? { easy: 15, normal: 65, hard: 20 } :
        { easy: 15, normal: 45, hard: 40 }
      const fixedPrimary = game.objectives.filter(objective => objective.category === 'primary').length === 1
      assert.deepEqual(counts, fixedPrimary ? { easy: 0, normal: 100, hard: 0 } : expected)
      assert.deepEqual(secondaryCounts, { easy: expected.easy * 2, normal: expected.normal * 2, hard: expected.hard * 2 })
    }
  }
})

test('all lengths and levels apply cumulative restrictions and one final multiplier', () => {
  for (const level of levels) {
    for (const length of [3, 4, 5]) {
      let run = start(level, length)
      const tokens = length === 3 ? 1 : 2
      assert.equal(run.retries, tokens)
      assert.equal(capacity(run.wallet), 3)
      for (let i = 0; i < length; i++) {
        const { stage, objectives } = review(run)
        assert.equal(stage.modifiers.length, 0)
        assert.ok(objectives.every(o => o.difficulty !== 'hard'))
        run = finalize(mark(run, true))
        if (i + 1 === length) break
        assert.equal(totals(run).total, totals(run).stages)
        const owned = run.wallet.relics
        const pool = items.filter(o => o.kind === 'relic' && !owned.includes(o))
        const reward = item(['Money Tree', 'Utility Belt', 'Blood Money', 'Eraser'][i])
        const rolls = [0, (pool.indexOf(reward) + 0.5) / pool.length]
        openChest(run, () => rolls.shift() ?? 0.9)
        collect(run)
        leaveShop(run)
      }
      const raw = totals(run).stages + tokens * 10
      assert.equal(totals(run).total, Math.round(raw * [100, 110, 120, 130, 150, 200][level] / 100))
    }
  }
})

test('blessing chance halves before Feather', () => {
  for (const [feather, chance] of [[false, 0.1], [true, 0.25]]) {
    for (const roll of [chance - 0.001, chance]) {
      let run = start(1)
      if (feather) acquire(run, item('Angel’s Feather'))
      run = finalize(mark(run, false))
      const rolls = [0, 0.99, 0.9, roll, 0.99]
      openChest(run, () => rolls.shift() ?? 0)
      assert.equal(run.stages[1].modifiers.length, Number(roll < chance))
    }
  }
})

test('Utility Belt expands three slots to five and shop respects the new limit', () => {
  const run = start(3)
  const offer = { item: item('Dice'), sold: false }
  run.wallet.gold = 200
  run.wallet.inventory.push(item('Holy Water'), item('Dice'), item('Primary Scroll'))
  assert.equal(unavailable(run.wallet, offer), 'Inventory full')
  acquire(run, item('Utility Belt'))
  assert.equal(capacity(run.wallet), 5)
  assert.equal(unavailable(run.wallet, offer), '')
  run.wallet.inventory.push(item('Holy Water'))
  assert.equal(unavailable(run.wallet, offer), '')
  run.wallet.inventory.push(item('Dice'))
  assert.equal(unavailable(run.wallet, offer), 'Inventory full')
})

test('Ascension 4 weights cover scrolls, Compass and bounty with two-step transmutation', () => {
  const run = start(4)
  acquire(run, item('Black Belt'))
  const stage = run.stages[0]
  spend(run, 'Primary Scroll', stage.primary.id, 0.6)
  assert.equal(stage.primary.difficulty, 'hard')
  for (const tier of ['normal', 'easy']) {
    spend(run, 'Transmutation Stone', stage.primary.id)
    assert.equal(stage.primary.difficulty, tier)
    assert.equal(points(stage.primary, run.wallet), 160)
  }
  assert.ok(review(run).objectiveScores[0].bonuses.includes('Transmutation Stone (x2) +100 pts'))
  spend(run, 'Broken Compass', '', 0.6)
  spend(run, 'Bounty Contract', '', 0.6)
  const goals = review(run).objectives
  assert.equal(new Set(goals.map(o => o.family ?? o.id)).size, 4)
  assert.ok(goals.every(o => o.difficulty === 'hard'))
})

test('Ascension 3 and above quarter secondary completion points while preserving relic effects', () => {
  for (const level of levels) {
    const run = start(level)
    const [primary, completed, failed] = review(run).objectives
    run.attempt.marks = { [primary.id]: false, [completed.id]: true, [failed.id]: false }
    acquire(run, item('Band-Aid'), normal)
    const outcomes = finalize(run).results[0].outcomes
    assert.equal(outcomes[1].passed, true)
    assert.deepEqual(outcomes.map(o => o.earned), [5, points(completed) / (level >= 3 ? 4 : 2), 5])
    acquire(run, item('Spare Parts'), normal)
    assert.deepEqual(review(run).objectiveScores.map(o => o.earned), [5, points(completed), 5])
  }
})

test('final-stage Compass uses ordinary tier rolls at Ascension 3', () => {
  let run = start(3)
  while (run.results.length < run.length - 1) {
    run = finalize(mark(run, true))
    openChest(run, () => 0.99)
    collect(run)
    leaveShop(run)
  }
  spend(run, 'Broken Compass')
  assert.ok(review(run).objectives.every(o => o.difficulty !== 'hard'))
})

test('Ascension 5 adds 25 points per finalized failure to one chest', () => {
  for (const [failedTargets, paw, chance] of [
    [[], false, 0.2], [[0], false, 0.45], [[1], false, 0.45],
    [[0, 1], true, 0.9], [[0, 1, 2], true, 1],
  ]) {
    for (const roll of [chance - 0.001, Math.min(chance, 0.999)]) {
      let run = retry(mark(start(5), false))
      if (paw) acquire(run, item('Monkey’s Paw'))
      const objectives = review(mark(run, true)).objectives
      for (const index of failedTargets) run.attempt.marks[objectives[index].id] = false
      run = finalize(run)
      const rolls = [0, 0.99, 0.9, 0.9, roll]
      openChest(run, () => rolls.shift() ?? 0)
      assert.equal(run.stages[1].modifiers.some(m => m.kind === 'curse'), roll < chance)
      collect(run)
      leaveShop(run)
      run = finalize(mark(run, true))
      const nextRolls = [0, 0.99, 0.9, 0.9, 0.4]
      openChest(run, () => nextRolls.shift() ?? 0)
      assert.equal(run.stages[2].modifiers.length, 0)
    }
  }
})
