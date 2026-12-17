import test from 'node:test'
import assert from 'node:assert/strict'
import { games } from '../src/data/games.ts'
import { generateStages, replacements } from '../src/engine/generation.ts'

test('each sample stage has distinct tasks and spare choices in both categories', () => {
  for (const roll of [0, 0.5, 0.999]) {
    const stages = generateStages([...games, games[0]], 3, () => roll)
    assert.equal(new Set(stages.map(s => s.game.id)).size, 3)
    for (const stage of stages) {
      const { game, primary, secondary } = stage
      const current = [primary, ...secondary]
      assert.equal(primary.category, 'primary')
      assert.equal(secondary.length, 2)
      assert.ok(secondary.every(o => o.category === 'secondary'))
      assert.equal(new Set(current.map(o => o.id)).size, 3)
      assert.ok(current.every(o => o.gameId === game.id))
      for (const target of current) {
        const choices = replacements(stage, target.id)
        if (target.category === 'secondary' || game.objectives.filter(o => o.category === 'primary').length > 1) {
          assert.ok(choices.length)
        }
        assert.ok(choices.every(o => o.category === target.category &&
          o.gameId === game.id && !current.some(active => active.id === o.id)))
      }
    }
  }
})

test('invalid targets and foreign objectives cannot be selected', () => {
  const [stage, other] = generateStages(games, 3, () => 0.5)
  stage.game = { ...stage.game, objectives: [stage.primary, other.primary] }
  assert.deepEqual(replacements(stage, other.primary.id), [])
  assert.deepEqual(replacements(stage, stage.primary.id), [])
})

test('repeats begin after each distinct selected game has appeared', () => {
  const stages = generateStages([games[0], games[1], games[0]], 3, () => 0)
  assert.deepEqual(stages.map(stage => stage.game.id), [games[0].id, games[1].id, games[0].id])
  assert.throws(() => generateStages([], 3), /Select at least one game/)
})

import { objectiveChoices } from '../src/engine/objectives.ts'
import { points } from '../src/engine/run.ts'

test('scroll and Wildcard previews respect objective category across difficulties', () => {
  for (const stage of generateStages(games, 3, () => 0.5)) {
    for (const target of [stage.primary, ...stage.secondary]) {
      const expected = replacements(stage, target.id)
      for (const category of ['Primary', 'Secondary']) {
        assert.deepEqual(objectiveChoices(stage, category + ' Scroll', target.id),
          target.category === category.toLowerCase() ? expected : [])
      }
      assert.deepEqual(objectiveChoices(stage, 'Wildcard', target.id), expected)
    }
    assert.deepEqual(objectiveChoices(stage, 'Transmutation Stone', 'missing'), [])
  }
})

test('easier previews preserve points and leave the catalog intact', () => {
  const snapshot = structuredClone(games)
  for (const stage of generateStages(games, 3, () => 0.5)) {
    for (const target of [stage.primary, ...stage.secondary]) {
      const [easy] = objectiveChoices(stage, 'Transmutation Stone', target.id)
      assert.equal(easy.difficulty, 'easy')
      assert.notEqual(easy.description, target.description)
      assert.equal(points(easy), points(target))
      const preview = target === stage.primary ? { ...stage, primary: easy } :
        { ...stage, secondary: stage.secondary.map(o => o === target ? easy : o) }
      assert.deepEqual(objectiveChoices(preview, 'Transmutation Stone', easy.id), [])
    }
  }
  assert.deepEqual(games, snapshot)
})
