import test from 'node:test'
import assert from 'node:assert/strict'
import { games } from '../src/data/games.ts'
import { items } from '../src/data/items.ts'
import { replacements } from '../src/engine/generation.ts'
import { addModifier } from '../src/engine/modifierDraw.ts'
import { modifierStacks } from '../src/engine/modifiers.ts'
import { rerollBlessedSecondary } from '../src/engine/objectives.ts'
import { createRun, finalize } from '../src/engine/run.ts'

const game = games.find(game => game.id === 'league-of-legends')

test('stacked League curses name the number of augments to select randomly', () => {
  const curse = { ...game.modifiers.curse.find(curse => curse.iconId === 'c1'), kind: 'curse', points: 50 }
  for (const [count, augments] of [[1, 'first augment'], [2, 'first 2 augments'], [3, 'first 3 augments']]) {
    const [stack] = modifierStacks(Array(count).fill(curse))
    assert.equal(stack.name, `You must randomly select your ${augments} without rerolling.`)
  }
})

test('ARAM wins and losses both complete the primary and preserve secondary scoring', () => {
  for (const [mark, expected] of [[1, 125], [2, 25], [undefined, 25]]) {
    const run = createRun([game], 3, () => 0.5, 0, true)
    const [stage] = run.stages
    run.wallet.relics = items.filter(item => ['Band-Aid', 'Pillow', 'Flawless Diamond'].includes(item.name))
    run.attempt.marks[stage.primary.id] = mark
    for (const objective of stage.secondary) run.attempt.marks[objective.id] = true
    const finished = finalize(run)
    const [result] = finished.results
    assert.equal(result.outcomes[0].earned, expected)
    assert.ok(result.outcomes.every(outcome => outcome.passed && outcome.earned > 0))
    assert.ok(result.stageBonuses.some(bonus => bonus.name === 'Flawless Diamond'))
    assert.equal(result.outcomes[0].milestone, mark ?? 2)
    assert.equal(finished.guaranteedEasyObjective, undefined)
  }
})

test('League reroll blessing is single-use and respects the objective pairing restriction', () => {
  const run = createRun([game], 3, () => 0.5, 0, true)
  const [stage] = run.stages
  stage.secondary[0] = game.objectives.find(objective => objective.iconId === 'h2')
  const target = stage.secondary[1]
  const choices = replacements(stage, target.id)
  assert.ok(!choices.some(objective => objective.iconId === 'e3'))
  assert.ok(choices.some(objective => objective.iconId === 'h3'))
  const tankItem = game.objectives.find(objective => objective.iconId === 'e3')
  const tankStage = { ...stage, secondary: [tankItem, target] }
  assert.ok(!replacements(tankStage, target.id).some(objective => objective.iconId === 'h2'))
  assert.ok(addModifier(stage, 'blessing', () => 0))
  const [blessing] = stage.modifiers
  run.attempt.marks[target.id] = true
  assert.ok(rerollBlessedSecondary(run, blessing, target.id, () => 0.9))
  assert.equal(run.attempt.marks[target.id], undefined)
  assert.ok(!rerollBlessedSecondary(run, blessing, stage.secondary[1].id, () => 0))
})
