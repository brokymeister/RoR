import test from 'node:test'
import assert from 'node:assert/strict'
import { games } from '../src/data/games.ts'
import { legacyGame } from './fixtures/legacyGame.mjs'
import { items } from '../src/data/items.ts'
import { generateStage } from '../src/engine/generation.ts'
import { useItem } from '../src/engine/objectives.ts'
import { startRun, retry, finalize, review, totals, points } from '../src/engine/run.ts'
import { grantPendingRewards, collect, leaveShop } from '../src/engine/rewards.ts'

function setup(...names) {
  const gameIds = ['luck-be-a-landlord', 'dungeons-and-degenerate-gamblers']
  const pool = [legacyGame, ...gameIds.map(id => games.find(game => game.id === id))]
  const run = startRun(pool.map(game => generateStage(game, () => 0.5)))
  run.wallet.inventory = names.map(name => items.find(i => i.name === name))
  markAll(run)
  return run
}

function markAll(run) {
  for (const o of review(run).objectives) run.attempt.marks[o.id] = true
}

test('Small Dice and Large Dice stack, preserve marks and leave the catalog unchanged', () => {
  const run = setup('Small Dice', 'Large Dice', 'Staircase')
  const stage = run.stages[0]
  const [first, second] = stage.secondary
  assert.equal(useItem(run, 0, stage.primary.id), false)
  assert.ok(useItem(run, 0, first.id))
  assert.equal(review(run).result.score, 225)
  assert.ok(useItem(run, 0, first.id))
  assert.equal(review(run).result.score, 275)
  assert.ok(useItem(run, 0, first.id))
  assert.equal(review(run).result, null)
  assert.equal(points(stage.secondary[0]), 125)
  markAll(run)
  assert.equal(review(run).result.score, 275)
  assert.equal(points(first), 50)
  assert.equal(points(second), 50)
  run.attempt.marks[stage.primary.id] = false
  assert.equal(review(run).subtotal, 87.5)
  assert.equal(finalize(run).results[0].score, 88)
  const next = retry(run)
  markAll(next)
  assert.equal(finalize(next).results[0].score, 275)
})

test('bounties require new marks, stack with multiple Small Dice and stop at pool exhaustion', () => {
  const run = setup('Double Tag', 'Small Dice', 'Double Tag')
  const stage = run.stages[0]
  assert.ok(useItem(run, 0, '', '', () => 0.5))
  const bounty = stage.secondary[2]
  assert.equal(finalize(run).results[0].outcomes.find(outcome => outcome.objective.id === bounty.id).passed, false)
  assert.ok(useItem(run, 0, bounty.id))
  run.wallet.inventory.push(items.find(i => i.name === 'Small Dice'))
  assert.ok(useItem(run, 1, bounty.id))
  assert.ok(useItem(run, 0, '', '', () => 0.5))
  assert.equal(new Set(stage.secondary.map(o => o.id)).size, 4)
  run.wallet.inventory.push(items.find(i => i.name === 'Double Tag'))
  assert.equal(useItem(run, 0, '', '', () => 0.5), false)
  assert.equal(run.wallet.inventory.length, 1)
  markAll(run)
  assert.equal(review(run).score, 450)
  run.wallet.relics.push(items.find(i => i.name === 'Textbook'))
  const scoredBounty = review(run).objectiveScores.find(row => row.objective.id === bounty.id)
  assert.equal(scoredBounty.earned, 165)
  assert.deepEqual(scoredBounty.bonuses, ['Textbook +5 pts', 'Double Tag +100%', 'Small Dice (x2) +100%'])
  run.attempt.marks[bounty.id] = false
  assert.ok(review(run).canRetry)
  const next = retry(run)
  markAll(next)
  assert.equal(review(next).score, 490)
})

test('reroll clears stacked boosts from the replacement', () => {
  const run = setup('Large Dice', 'Small Dice', 'Secondary Scroll')
  const stage = run.stages[0]
  const id = stage.secondary[0].id
  assert.ok(useItem(run, 0, id))
  assert.ok(useItem(run, 0, id))
  assert.equal(points(stage.secondary[0]), 125)
  assert.ok(useItem(run, 0, id, '', () => 0.5))
  assert.equal(review(run).result, null)
  markAll(run)
  assert.equal(review(run).score, 200)
})

test('ticket tokens are spent first and unused ones increase the end bonus', () => {
  let run = setup('Fairy in a Bottle', 'Fairy in a Bottle')
  assert.ok(useItem(run, 0, '', '', () => 0.5))
  assert.ok(useItem(run, 0, '', '', () => 0.5))
  run = retry(run)
  assert.equal(run.ticketRetries, 1)
  assert.equal(run.retries, 1)
  for (let i = 0; i < 3; i++) {
    markAll(run)
    run = finalize(run)
    if (i < 2) {
      const rolls = [0.9, 0]
      grantPendingRewards(run, () => rolls.shift() ?? 0.9)
      collect(run)
      leaveShop(run)
    }
  }
  assert.deepEqual(totals(run), { stages: 600, bonus: 20, total: 620 })
})

test('a ticket restores retry eligibility after all starting retries are spent', () => {
  const run = setup('Fairy in a Bottle')
  run.retries = 0
  run.attempt.marks[run.stages[0].primary.id] = false
  assert.equal(review(run).canRetry, false)
  assert.ok(useItem(run, 0, '', '', () => 0.5))
  const next = retry(run)
  assert.equal(next.attempt.number, 2)
  assert.equal(next.ticketRetries, 0)
  assert.equal(next.retries, 0)
})

test("Pandora's Box fills open slots including Utility Belt and keeps other items", () => {
  const run = setup('Holy Water', "Pandora's Box")
  run.wallet.baseSlots = 3
  run.wallet.relics.push(items.find(i => i.name === 'Utility Belt'))
  const rolls = [0, 0.1, 0.2, 0.99]
  assert.ok(useItem(run, 1, '', '', () => rolls.shift()))
  assert.deepEqual(run.wallet.inventory.map(i => i.name),
    ['Holy Water', 'Primary Scroll', 'Secondary Scroll', 'Cursed Scroll', 'Fairy in a Bottle'])
  assert.equal(run.usedItems.length, 1)
})

test("Pandora's Box replaces its slot at capacity and draws every other consumable", () => {
  const pool = items.filter(i => i.kind === 'consumable' && i.name !== "Pandora's Box")
  for (const [index, prize] of pool.entries()) {
    const run = setup('Small Dice', "Pandora's Box", 'Fairy in a Bottle')
    const [left, , right] = run.wallet.inventory
    assert.ok(useItem(run, 1, '', '', () => (index + 0.5) / pool.length))
    assert.deepEqual(run.wallet.inventory, [left, prize, right])
  }
})
