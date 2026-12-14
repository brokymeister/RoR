import test from 'node:test'
import assert from 'node:assert/strict'
import { slayTheSpire2 } from '../src/data/slayTheSpire2.ts'
import { choosePrimaryVariant, presentedPrimary, primaryVariants } from '../src/engine/blessings.ts'
import { generateStage, replacements } from '../src/engine/generation.ts'
import { addModifier, remaining } from '../src/engine/modifierDraw.ts'
import { objectiveChoices } from '../src/engine/objectives.ts'
import { startRun } from '../src/engine/run.ts'

const objective = iconId => slayTheSpire2.objectives.find(o => o.iconId === iconId)

test('Slay the Spire 2 rolls all six characters at A1, A5 and A8', () => {
  const variants = primaryVariants(slayTheSpire2)
  assert.deepEqual(variants, ['The Ironclad', 'The Silent', 'The Regent', 'The Necrobinder', 'The Defect', 'The Fool'])
  for (const [roll, ascension] of [[0, 1], [0.30, 5], [0.80, 8]]) {
    for (const [index, name] of variants.entries()) {
      const rolls = [roll, (index + 0.5) / variants.length]
      const { primary } = generateStage(slayTheSpire2, () => rolls.shift() ?? 0)
      assert.equal(primary.description, `Beat Act 3 as ${name} on Ascension ${ascension}.`)
    }
  }
})

test('Slay the Spire 2 excludes conflicting objectives and Act 1 curse in both draw directions', () => {
  const stage = generateStage(slayTheSpire2, () => 0)
  const target = objective('n5')
  for (const pair of [['n2', 's2'], ['h5', 's1'], ['h5', 'e3']]) {
    for (const [first, second] of [pair, [...pair].reverse()]) {
      stage.secondary = [objective(first), target]
      assert.ok(!replacements(stage, target.id).some(o => o.iconId === second))
      assert.ok(replacements(stage, stage.secondary[0].id).some(o => o.iconId === second))
    }
  }
  stage.secondary = [objective('e1'), target]
  assert.ok(replacements(stage, target.id).some(o => o.iconId === 'h2'))
  stage.secondary = [objective('n2'), target]
  assert.ok(addModifier(stage, 'curse', () => 0))
  assert.ok(!remaining(stage, 'curse', stage.modifiers[0]).some(m => m.iconId === 'c3'))
  stage.secondary = [target]
  assert.ok(remaining(stage, 'curse', stage.modifiers[0]).some(m => m.iconId === 'c3'))
  stage.modifiers = [{ ...slayTheSpire2.modifiers.curse[2], kind: 'curse', points: 50 }]
  assert.ok(!replacements(stage, target.id).some(o => o.iconId === 'n2'))
})

test('Slay the Spire 2 stacks Ascension modifiers with character choice and transmutation', () => {
  const stages = Array.from({ length: 3 }, () => generateStage(slayTheSpire2, () => 0.8))
  const [stage] = stages
  const run = startRun(stages)
  assert.ok(addModifier(stage, 'blessing', () => 0))
  assert.equal(presentedPrimary(stage).description, 'Beat Act 3 as The Defect on Ascension 7.')
  assert.ok(addModifier(stage, 'curse', () => 0))
  assert.ok(addModifier(stage, 'blessing', () => 0))
  assert.ok(choosePrimaryVariant(run, stage.modifiers[2], 'The Fool'))
  assert.equal(presentedPrimary(stage).description, 'Beat Act 3 as The Fool on Ascension 8.')
  const [primary] = objectiveChoices(stage, 'Transmutation Stone', stage.primary.id)
  assert.equal(presentedPrimary({ ...stage, primary }).description, 'Beat Act 3 as The Fool on Ascension 5.')
})
