import test from 'node:test'
import assert from 'node:assert/strict'
import { games } from '../src/data/games.ts'
import { items } from '../src/data/items.ts'
import { createRun, finalize, review } from '../src/engine/run.ts'
import { replacements } from '../src/engine/generation.ts'

test('Valorant scores each placement band without a Yoga Mat bonus', () => {
  const game = games.find(game => game.id === 'valorant')
  const run = createRun([game], 3, () => 0.5, 0, true)
  run.wallet.relics = items.filter(item => item.name === 'Yoga Mat')
  const [stage] = run.stages
  assert.equal(stage.primary.id, 'valorant-p1')
  assert.deepEqual(stage.primary.placements.map(option => option.label), ['1–3', '4–6', '7–9', '10–12'])
  assert.equal(review(run).objectiveScores[0].stretchRange, undefined)
  assert.deepEqual(replacements(stage, stage.primary.id), [])
  for (const objective of stage.secondary) run.attempt.marks[objective.id] = true

  for (const [index, points] of [150, 100, 50, 0].entries()) {
    run.attempt.marks[stage.primary.id] = index + 1
    const { result, primaryPassed } = review(run)
    assert.equal(primaryPassed, true)
    assert.equal(result.outcomes[0].earned, points)
    assert.equal(result.outcomes[0].milestone, index + 1)
    assert.equal(review(run).objectiveScores[0].cardPoints, points)
    assert.ok(result.outcomes.slice(1).every(outcome => outcome.earned > 0))
  }

  for (const invalidMark of [undefined, false, true, 0, 5]) {
    run.attempt.marks[stage.primary.id] = invalidMark
    assert.equal(review(run).result, null)
    const [primary, ...secondaries] = finalize(run).results[0].outcomes
    assert.equal(primary.milestone, 4)
    assert.equal(primary.earned, 0)
    assert.equal(primary.passed, true)
    assert.ok(secondaries.every(outcome => outcome.earned > 0))
  }

  run.attempt.marks[stage.primary.id] = 4
  assert.equal(finalize(run).results[0].outcomes[0].passed, true)
})

test('ranked primary cards include flat and curse bonuses without Snowball', () => {
  for (const gameId of ['valorant', 'clash-royale']) {
    const game = games.find(game => game.id === gameId)
    const run = createRun([game], 3, () => 0.5, 0, true)
    const [stage] = run.stages
    run.wallet.relics = items.filter(item => ['Snowball', 'Textbook'].includes(item.name))
    stage.modifiers = [{ name: 'Test curse', kind: 'curse', points: 50 }]

    assert.equal(review(run).objectiveScores[0].stretchRange, undefined)
    assert.deepEqual(review(run).objectiveScores[0].cardRange, [gameId === 'clash-royale' ? 0 : 55, 205])
    for (const [index, base] of [150, 100, 50, 0].entries()) {
      run.attempt.marks[stage.primary.id] = index + 1
      const [primary] = review(run).objectiveScores
      assert.equal(primary.cardPoints, gameId === 'clash-royale' && base === 0 ? 0 : base + 55)
      if (gameId === 'clash-royale' && base === 0) assert.equal(primary.earned, 0)
      else assert.ok(primary.earned > base)
    }
  }
})
