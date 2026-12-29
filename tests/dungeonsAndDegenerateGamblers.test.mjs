import assert from 'node:assert/strict'
import test from 'node:test'
import { games } from '../src/data/games.ts'
import { choosePrimaryVariant, presentedPrimary, primaryVariants } from '../src/engine/blessings.ts'
import { generateStage } from '../src/engine/generation.ts'
import { addModifier, remaining } from '../src/engine/modifierDraw.ts'
import { modifierStacks } from '../src/engine/modifiers.ts'
import { review, startRun } from '../src/engine/run.ts'
import { applyGameSettings, clampPrimaryLevel, primaryLevelLabel, readGameSettings } from '../src/stores/gameSettings.ts'

const game = games.find(game => game.id === 'dungeons-and-degenerate-gamblers')

test('D&DG sliders use five ordered difficulties and the blessing lowers a custom requirement', () => {
  const scale = game.primaryDifficultyScale
  assert.deepEqual(scale.options.map((_, index) => primaryLevelLabel(scale, index)),
    ['Play it Safe', 'Double Down!', 'Triple Down!', 'Quadruple Down!', 'ALL IN!'])
  const saved = { [game.id]: { disabledDifficulties: ['hard'], primaryLevels: { easy: 1, normal: 3, hard: 3 } } }
  const settings = readGameSettings({ getItem: () => JSON.stringify(saved) }, [game])
  assert.deepEqual(settings[game.id].disabledDifficulties, ['hard'])
  assert.equal(clampPrimaryLevel(scale, settings[game.id].primaryLevels, 'hard', 0), 3)
  const stage = generateStage(applyGameSettings(game, settings[game.id]), () => 0.99)
  assert.equal(stage.primary.difficulty, 'normal')
  assert.match(stage.primary.description, /Quadruple Down! difficulty/)
  assert.ok(addModifier(stage, 'blessing', () => 0))
  assert.match(presentedPrimary(stage).description, /Triple Down! difficulty/)
})

test('D&DG rolls every enabled deck in each tier and applies deck choice and difficulty relief', () => {
  const decks = primaryVariants(game)
  assert.equal(decks.length, 19)
  for (const [roll, requirement] of [[0, 'Play it Safe'], [0.5, 'Triple Down!'], [0.99, 'ALL IN!']]) {
    for (const [index, deck] of decks.entries()) {
      const rolls = [roll, (index + 0.5) / decks.length]
      const stage = generateStage(game, () => rolls.shift() ?? 0)
      assert.equal(stage.primary.description, `Win a run with ${deck} Deck on ${requirement} difficulty.`)
    }
  }
  const configured = applyGameSettings(game, { disabledVariants: decks.filter(deck => !['Hearts', 'Birthday'].includes(deck)) })
  const stage = generateStage(configured, () => 0.5)
  const run = startRun([stage, generateStage(game), generateStage(game)])
  assert.ok(addModifier(stage, 'blessing', () => 0))
  assert.match(presentedPrimary(stage).description, /Double Down! difficulty/)
  assert.ok(addModifier(stage, 'curse', () => 0.99))
  assert.equal(stage.modifiers.at(-1).iconId, 'c3')
  assert.ok(addModifier(stage, 'blessing', () => 0))
  const chooseDeck = stage.modifiers.at(-1)
  assert.equal(choosePrimaryVariant(run, chooseDeck, 'Clubs'), false)
  run.attempt.marks[stage.primary.id] = true
  assert.ok(choosePrimaryVariant(run, chooseDeck, 'Hearts'))
  assert.equal(run.attempt.marks[stage.primary.id], undefined)
  assert.equal(presentedPrimary(stage).description, 'Win a run with Hearts Deck on Double Down! difficulty.')
  assert.equal(presentedPrimary(stage).difficulty, 'normal')
  run.attempt.marks[stage.primary.id] = true
  assert.equal(review(run).score, 150)
})

test('D&DG repeats and pluralizes defaults after exhausting unique modifiers', () => {
  const stage = generateStage(game, () => 0.99)
  assert.ok(addModifier(stage, 'blessing', () => 0))
  assert.match(presentedPrimary(stage).description, /Quadruple Down! difficulty/)
  for (let i = 0; i < 4; i++) assert.ok(addModifier(stage, 'blessing', () => 0))
  assert.deepEqual(stage.modifiers.map(m => m.iconId), ['b1', 'b2', 'b3', 'b1', 'b1'])
  assert.match(presentedPrimary(stage).description, /Double Down! difficulty/)

  for (let i = 0; i < 5; i++) assert.ok(addModifier(stage, 'curse', () => 0))
  assert.deepEqual(stage.modifiers.slice(5).map(m => m.iconId), ['c1', 'c2', 'c3', 'c1', 'c1'])
  assert.deepEqual(remaining(stage, 'curse', stage.modifiers[5]).map(m => m.iconId), ['c1'])
  assert.deepEqual(remaining(stage, 'blessing', stage.modifiers[0]).map(m => m.iconId), ['b1'])
  assert.ok(addModifier(stage, 'blessing', () => 0))
  assert.match(presentedPrimary(stage).description, /Play it Safe difficulty/)

  const stacks = modifierStacks(stage.modifiers)
  assert.equal(stacks.find(s => s.first.iconId === 'b1').name,
    'Decrease the primary objective’s difficulty requirement by 4 levels.')
  const defaultCurse = stacks.find(s => s.first.iconId === 'c1')
  assert.equal(modifierStacks(defaultCurse.copies.slice(0, 1))[0].name, defaultCurse.first.name)
  assert.equal(defaultCurse.name, 'You must select the leftmost card in card rewards for the first 3 encounters.')
  assert.deepEqual(defaultCurse.copies.map(curse => curse.points), [50, 50, 50])
  const savedCopies = defaultCurse.copies.map(curse => ({ ...curse, stackedName: undefined }))
  assert.equal(modifierStacks(savedCopies)[0].name, defaultCurse.name)
})
