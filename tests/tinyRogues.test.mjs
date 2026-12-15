import test from 'node:test'
import assert from 'node:assert/strict'
import { tinyRogues } from '../src/data/tinyRogues.ts'
import { slayTheSpire2 } from '../src/data/slayTheSpire2.ts'
import { choosePrimaryVariant, presentedPrimary, primaryVariants } from '../src/engine/blessings.ts'
import { generateStage, replacements } from '../src/engine/generation.ts'
import { addModifier, remaining } from '../src/engine/modifierDraw.ts'
import { modifierMenu } from '../src/engine/modifiers.ts'
import { startRun } from '../src/engine/run.ts'

test('Tiny Rogues rolls each class at Cinder 2, 8 and 14 and applies its floor and class blessings', () => {
  const classes = primaryVariants(tinyRogues)
  assert.equal(classes.length, 34)
  for (const [tierRoll, cinder] of [[0, 2], [0.3, 8], [0.8, 14]]) {
    for (const [index, variant] of classes.entries()) {
      const rolls = [tierRoll, (index + 0.5) / classes.length]
      const stage = generateStage(tinyRogues, () => rolls.shift() ?? 0)
      assert.equal(stage.primary.description, `Beat Floor 12 as ${variant} on Cinder ${cinder}.`)
    }
  }
  const stage = generateStage(tinyRogues, () => 0)
  const run = startRun([stage, generateStage(tinyRogues), generateStage(tinyRogues)])
  assert.ok(addModifier(stage, 'blessing', () => 0.4))
  assert.ok(addModifier(stage, 'blessing', () => 0.9))
  assert.ok(choosePrimaryVariant(run, stage.modifiers[1], 'Wizard'))
  assert.equal(presentedPrimary(stage).description, 'Beat Floor 11 as Wizard on Cinder 2.')
})

test('Tiny Rogues excludes the two no-hit objectives in either reroll direction', () => {
  const stage = generateStage(tinyRogues, () => 0)
  const objective = iconId => tinyRogues.objectives.find(o => o.iconId === iconId)
  for (const [active, excluded] of [['e1', 'h2'], ['h2', 'e1']]) {
    stage.secondary = [objective(active), objective('n1')]
    assert.ok(!replacements(stage, stage.secondary[1].id).some(o => o.iconId === excluded))
    assert.ok(replacements(stage, stage.secondary[0].id).some(o => o.iconId === excluded))
  }
})

test('Cinder and Ascension adjustments respect the effective bounds and the modifier being replaced', () => {
  for (const [game, requirement, max] of [[tinyRogues, 'Cinder', 16], [slayTheSpire2, 'Ascension', 10]]) {
    const stage = generateStage(game, () => 0)
    const [decrease] = game.modifiers.blessing
    const [increase] = game.modifiers.curse
    const base = stage.primary.description.replace(/\d+\.$/, '')
    for (const [value, kind, blocked, opposite] of [[0, 'blessing', decrease, increase], [max, 'curse', increase, decrease]]) {
      stage.primary = { ...stage.primary, description: `${base}${value}.` }
      stage.modifiers = []
      assert.ok(!remaining(stage, kind).some(m => m.id === blocked.id), `${requirement} ${value}`)
      const existing = { ...opposite, kind: kind === 'blessing' ? 'curse' : 'blessing', points: 0 }
      stage.modifiers = [existing]
      assert.ok(remaining(stage, kind).some(m => m.id === blocked.id))
      assert.ok(!remaining(stage, kind, existing).some(m => m.id === blocked.id))

      stage.modifiers = remaining({ ...stage, modifiers: [] }, kind)
        .map(modifier => ({ ...modifier, kind, points: 0 }))
      const before = presentedPrimary(stage).description
      assert.deepEqual(remaining(stage, kind).map(modifier => modifier.id), [blocked.id])
      assert.ok(addModifier(stage, kind, () => 0))
      assert.equal(presentedPrimary(stage).description, before)
      assert.deepEqual(remaining(stage, kind, stage.modifiers.at(-1)).map(modifier => modifier.id), [blocked.id])
      assert.ok(addModifier(stage, kind, () => 0, 0, true, stage.modifiers[0]))
      assert.equal(stage.modifiers.at(-1).id, blocked.id)
      assert.equal(presentedPrimary(stage).description, before)
    }
  }

  const stage = generateStage(tinyRogues, () => 0)
  stage.primary = { ...stage.primary, description: 'Beat Floor 12 as Alchemist on Cinder 1.' }
  assert.ok(addModifier(stage, 'blessing', () => 0))
  assert.ok(addModifier(stage, 'blessing', () => 0))
  assert.ok(addModifier(stage, 'blessing', () => 0))
  assert.ok(addModifier(stage, 'curse', () => 0))
  const run = startRun([stage, generateStage(tinyRogues), generateStage(tinyRogues)])
  assert.equal(modifierMenu(run, 'Holy Chalice').actions.length, 1)
})
