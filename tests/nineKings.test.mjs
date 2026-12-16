import test from 'node:test'
import assert from 'node:assert/strict'
import { games } from '../src/data/games.ts'
import { choosePrimaryVariant, presentedPrimary, primaryVariants } from '../src/engine/blessings.ts'
import { generateStage, replacements } from '../src/engine/generation.ts'
import { addModifier, remaining } from '../src/engine/modifierDraw.ts'
import { startRun } from '../src/engine/run.ts'

const game = games.find(entry => entry.id === '9kings')
const objective = iconId => game.objectives.find(entry => entry.iconId === iconId)
const normal = () => 0.5

test('9Kings rolls every King at Squire, Count and King and adjusts one in-game tier', () => {
  const variants = primaryVariants(game)
  assert.equal(variants.length, 9)
  for (const [roll, tier, easier, harder] of [
    [0, 'Squire', 'Peasant', 'Knight'],
    [0.5, 'Count', 'Baron', 'Duke'],
    [0.9, 'King', 'Prince', 'King II'],
  ]) {
    for (const [index, variant] of variants.entries()) {
      const rolls = [roll, (index + 0.5) / variants.length]
      const stage = generateStage(game, () => rolls.shift() ?? 0.5)
      const description = difficulty => `Beat year 33 as ${variant} on ${difficulty} difficulty.`
      assert.equal(stage.primary.description, description(tier))
      assert.ok(addModifier(stage, 'curse', () => 0))
      assert.equal(presentedPrimary(stage).description, description(harder))
      assert.ok(addModifier(stage, 'blessing', () => 0))
      assert.equal(presentedPrimary(stage).description, description(tier))
      stage.modifiers.shift()
      assert.equal(presentedPrimary(stage).description, description(easier))
    }
  }
})

test('9Kings choose-any-King blessing changes the primary variant', () => {
  const stages = Array.from({ length: 3 }, () => generateStage(game, normal))
  const [stage] = stages
  const run = startRun(stages)
  assert.ok(addModifier(stage, 'blessing', normal))
  const [blessing] = stage.modifiers
  assert.equal(blessing.iconId, 'b2')
  assert.ok(choosePrimaryVariant(run, blessing, 'King of Time'))
  assert.equal(presentedPrimary(stage).description, 'Beat year 33 as King of Time on Count difficulty.')
})

test('9Kings excludes the listed objective and curse conflicts in both draw directions', () => {
  const stage = generateStage(game, normal)
  const target = objective('n1')
  for (const conflict of ['e4', 's2', 's3']) {
    for (const [first, second] of [['h1', conflict], [conflict, 'h1']]) {
      stage.secondary = [objective(first), target]
      assert.ok(!replacements(stage, target.id).includes(objective(second)))
      assert.ok(replacements(stage, objective(first).id).includes(objective(second)))
    }
  }
  stage.secondary = [target, objective('h4')]
  assert.ok(!remaining(stage, 'curse').some(modifier => modifier.iconId === 'c2'))
  stage.secondary = [target]
  const curse = remaining(stage, 'curse').find(modifier => modifier.iconId === 'c2')
  assert.ok(curse)
  stage.modifiers = [{ ...curse, kind: 'curse', points: 50 }]
  assert.ok(!replacements(stage, target.id).includes(objective('h4')))
})
