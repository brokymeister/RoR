import test from 'node:test'
import assert from 'node:assert/strict'
import { games } from '../src/data/games.ts'
import { choosePrimaryVariant, presentedPrimary, primaryVariants } from '../src/engine/blessings.ts'
import { generateStage, replacements } from '../src/engine/generation.ts'
import { addModifier, remaining } from '../src/engine/modifierDraw.ts'
import { applyModifierItem } from '../src/engine/modifiers.ts'
import { startRun } from '../src/engine/run.ts'

const game = games.find(game => game.id === 'risk-of-rain-2')

test('Risk of Rain 2 rolls survivor objectives and combines survivor choice with difficulty shifts', () => {
  assert.equal(primaryVariants(game).length, 18)
  for (const [roll, difficulty] of [[0, 'Drizzle'], [0.3, 'Rainstorm'], [0.9, 'Monsoon']]) {
    assert.equal(generateStage(game, () => roll).primary.description.endsWith(` on ${difficulty}.`), true)
  }

  const stages = Array.from({ length: 3 }, () => generateStage(game, () => 0.3))
  const [stage] = stages
  const run = startRun(stages)
  assert.ok(addModifier(stage, 'blessing', () => 0))
  assert.ok(addModifier(stage, 'blessing', () => 0))
  assert.ok(choosePrimaryVariant(run, stage.modifiers[1], 'Void Fiend'))
  assert.equal(presentedPrimary(stage).description, 'Defeat Mithrix or Obliterate as Void Fiend on Drizzle.')
  assert.ok(addModifier(stage, 'curse', () => 0))
  assert.equal(presentedPrimary(stage).description, 'Defeat Mithrix or Obliterate as Void Fiend on Rainstorm.')
})

test('Artifact of Command and the printer or scrapping objectives exclude one another', () => {
  const stage = generateStage(game, () => 0)
  const command = game.modifiers.blessing.find(modifier => modifier.iconId === 'b3')
  const conflicts = game.objectives.filter(objective => ['e2', 's2'].includes(objective.iconId))
  for (const objective of conflicts) {
    assert.ok(!remaining({ ...stage, secondary: [objective] }, 'blessing').includes(command))
  }

  const [target] = stage.secondary
  const eligible = replacements({ ...stage, secondary: [target] }, target.id)
  assert.ok(conflicts.every(objective => eligible.includes(objective)))
  stage.modifiers = [{ ...command, kind: 'blessing', points: 0 }]
  assert.ok(conflicts.every(objective => !replacements(stage, target.id).includes(objective)))
})

test('Risk of Rain 2 defaults respect the Drizzle and Monsoon bounds when drawn or rerolled', () => {
  for (const [roll, kind, iconId, difficulty] of [
    [0, 'blessing', 'b1', 'Drizzle'],
    [0.9, 'curse', 'c1', 'Monsoon'],
  ]) {
    const stage = generateStage(game, () => roll)
    const run = startRun([stage, generateStage(game), generateStage(game)])
    const before = presentedPrimary(stage).description
    assert.ok(before.endsWith(` on ${difficulty}.`))
    const distinct = remaining(stage, kind)
    assert.ok(distinct.length > 0)
    assert.ok(distinct.every(modifier => modifier.iconId !== iconId))

    for (const modifier of distinct) {
      stage.modifiers.push({ ...modifier, kind, points: 0 })
    }
    assert.deepEqual(remaining(stage, kind).map(modifier => modifier.iconId), [iconId])
    assert.ok(addModifier(stage, kind, () => 0))
    const target = stage.modifiers.at(-1)
    assert.equal(target.iconId, iconId)
    assert.equal(presentedPrimary(stage).description, before)

    assert.ok(applyModifierItem(run, 'Unstable Scroll', target.name, () => 0))
    assert.equal(stage.modifiers.at(-1).iconId, iconId)
    assert.equal(stage.modifiers.at(-1).points, target.points)
    assert.equal(presentedPrimary(stage).description, before)
  }
})
