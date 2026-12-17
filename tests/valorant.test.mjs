import test from 'node:test'
import assert from 'node:assert/strict'
import { games } from '../src/data/games.ts'
import { createRun, finalize, review } from '../src/engine/run.ts'
import { replacements } from '../src/engine/generation.ts'

test('Valorant scores each placement band and uses it to unlock secondary points', () => {
  const game = games.find(game => game.id === 'valorant')
  const run = createRun([game], 3, () => 0.5, 0, true)
  const [stage] = run.stages
  assert.equal(stage.primary.id, 'valorant-p1')
  assert.deepEqual(replacements(stage, stage.primary.id), [])
  for (const objective of stage.secondary) run.attempt.marks[objective.id] = true

  for (const [index, points] of [150, 100, 50, 0].entries()) {
    run.attempt.marks[stage.primary.id] = index + 1
    const { result, primaryPassed } = review(run)
    assert.equal(primaryPassed, true)
    assert.equal(result.outcomes[0].earned, points)
    assert.equal(result.outcomes[0].milestone, index + 1)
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
