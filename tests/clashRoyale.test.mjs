import test from 'node:test'
import assert from 'node:assert/strict'
import { games } from '../src/data/games.ts'
import { createRun, finalize, review } from '../src/engine/run.ts'
import { replacements } from '../src/engine/generation.ts'

const game = games.find(game => game.id === 'clash-royale')
const objective = icon => game.objectives.find(o => o.iconId === icon)

test('Clash Royale awards 50 per win and full secondary points even at zero wins', () => {
  const run = createRun([game], 3, () => 0.5, 0, true)
  const stage = run.stages[0]
  stage.secondary = [objective('s1'), objective('n1')]
  assert.deepEqual(stage.secondary[0].thresholds, [3, 5, 7, 9])
  const marks = run.attempt.marks
  marks[objective('n1').id] = true
  for (let i = 1; i <= 4; i++) {
    marks[stage.primary.id] = i
    marks[objective('s1').id] = i
    const { primaryPassed, result } = review(run)
    assert.equal(primaryPassed, true)
    assert.deepEqual(result.outcomes.map(o => o.earned), [(4 - i) * 50, i * 20, 50])
  }
  delete marks[stage.primary.id]
  const primary = finalize(run).results[0].outcomes[0]
  assert.equal(primary.passed, true)
  assert.equal(primary.earned, 0)
})

test('only the random deck curse permits rerolling into the opponent deck objective', () => {
  const [stage] = createRun([game], 3, () => 0.5, 0, true).stages
  stage.secondary = [objective('n1'), objective('e1')]
  for (const curse of game.modifiers.curse) {
    stage.modifiers = [curse]
    const options = replacements(stage, objective('n1').id)
    assert.ok(options.length)
    assert.equal(options.some(o => o.iconId === 'n2'), curse.iconId === 'c1')
  }
})
