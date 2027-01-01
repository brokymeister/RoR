import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { openSave } from '../src/stores/saves.ts'
import { balatro } from '../src/data/balatro.ts'
import { drawObjective, generateStage, replacements } from '../src/engine/generation.ts'
import { addModifier, remaining } from '../src/engine/modifierDraw.ts'
import { choosePrimaryVariant, presentedPrimary, reduceSecondary } from '../src/engine/blessings.ts'
import { review, retry, startRun } from '../src/engine/run.ts'
import { applyModifierItem, modifierMenu } from '../src/engine/modifiers.ts'

const objective = key => balatro.objectives.find(o => o.id === `balatro-${key}`)
const includes = (pool, key) => pool.some(entry => entry.id === `balatro-${key}`)

test('Balatro standard secondaries and modifiers match the game catalog', () => {
  const catalog = readFileSync(new URL('../game-design/BALATRO.md', import.meta.url), 'utf8')
  const lines = new Map([...catalog.matchAll(/^ +([enhcb]\d+): (.+)$/gm)].map(([, id, text]) => [id, text]))
  for (const goal of balatro.objectives.filter(o => o.category === 'secondary' && o.kind === 'normal')) {
    assert.equal(goal.description, lines.get(goal.iconId), goal.id)
  }
  for (const modifier of [...balatro.modifiers.blessing, ...balatro.modifiers.curse]) {
    assert.equal(modifier.name, lines.get(modifier.iconId), modifier.id)
  }
})

test('resuming Balatro preserves the Joker requirement and mark rolled before the wording change', () => {
  const stages = Array.from({ length: 3 }, () => generateStage(balatro, () => 0))
  const old = { ...objective('avoid-jokers-named-joker'), description: 'Never acquire a Joker with "Joker" in its name.' }
  stages[0].secondary[0] = old
  const active = startRun(stages)
  active.attempt.marks[old.id] = true
  const saved = JSON.stringify({ active, history: [] })
  const resumed = openSave({ getItem: () => saved }).data.active
  assert.equal(review(resumed).objectives[1].description, old.description)
  assert.equal(resumed.attempt.marks[old.id], true)
})

test('Balatro rolls a starting deck and excludes suit removal for Checkered Deck', () => {
  const rolls = [0, 0.61, 0.99, 0.99, 0.99, 0.99]
  const stage = generateStage(balatro, () => rolls.shift())
  assert.equal(stage.primary.variant, 'Checkered')
  assert.equal(stage.primary.description, 'Beat Ante 8 on White Stake using the Checkered Deck.')
  assert.ok(!includes(stage.secondary, 'remove-a-starting-suit'))
  assert.ok(!includes(replacements(stage, stage.secondary[0].id), 'remove-a-starting-suit'))
  stage.primary = objective('beat-ante-8-white-stake-red-deck')
  stage.secondary[0] = objective('remove-a-starting-suit')
  assert.ok(replacements(stage, stage.primary.id).every(o => o.variant !== 'Checkered'))
})

test('Balatro filters conflicting hand objectives after simulating the replacement', () => {
  const stage = generateStage(balatro, () => 0)
  stage.secondary[0] = objective('seven-poker-hand-types')
  assert.ok(!includes(replacements(stage, stage.secondary[1].id), 'at-most-two-poker-hand-types'))
  assert.ok(includes(replacements(stage, stage.secondary[0].id), 'at-most-two-poker-hand-types'))
  stage.secondary[0] = objective('at-most-two-poker-hand-types')
  assert.ok(!includes(replacements(stage, stage.secondary[1].id), 'seven-poker-hand-types'))
})

test('Balatro blessing draws and rerolls respect objective requirements', () => {
  const stage = generateStage(balatro, () => 0)
  assert.ok(!includes(remaining(stage, 'blessing'), 'reduce-stake'))
  assert.ok(!includes(remaining(stage, 'blessing'), 'reduce-secondary-difficulty'))
  assert.ok(addModifier(stage, 'blessing', () => 0))
  const [current] = stage.modifiers
  const rerolls = remaining(stage, 'blessing', current)
  assert.ok(!rerolls.some(m => m.id === current.id))
  assert.ok(!includes(rerolls, 'reduce-stake'))
  assert.ok(!includes(rerolls, 'reduce-secondary-difficulty'))
  stage.primary = objective('beat-ante-8-orange-stake-red-deck')
  assert.ok(!includes(remaining(stage, 'blessing'), 'reduce-secondary-difficulty'))
  assert.equal(grant(stage, 'reduce-stake').iconId, 'b3')
  assert.ok(replacements(stage, stage.primary.id).every(o => o.difficulty !== 'easy'))
})

test('Balatro falls back to b1 and c1 only after exhausting distinct eligible modifiers', () => {
  const { stage, run } = setup()
  for (const [kind, iconId] of [['blessing', 'b1'], ['curse', 'c1']]) {
    const startingPool = remaining(stage, kind)
    for (const option of startingPool) {
      assert.ok(addModifier(stage, kind, () => 0))
      assert.equal(stage.modifiers.at(-1).id, option.id)
    }
    assert.deepEqual(remaining(stage, kind).map(o => o.iconId), [iconId])
    assert.ok(addModifier(stage, kind, () => 0, kind === 'curse' ? 100 : 0))
    assert.equal(stage.modifiers.at(-1).iconId, iconId)
  }
  assert.match(presentedPrimary(stage).description, /^Beat Ante 8 /)
  const [first, second] = modifierMenu(run, 'Purification Powder').actions.filter(action => action.label.includes('Ante requirement'))
  assert.notEqual(first.target, second.target)
  assert.ok(applyModifierItem(run, 'Purification Powder', second.target))
  assert.deepEqual(stage.modifiers.filter(m => m.iconId === 'c1').map(m => m.points), [50])
  assert.match(presentedPrimary(stage).description, /^Beat Ante 7 /)
})

test('Balatro Normal rolls reserve 10% for stretch objectives and none for timed objectives', () => {
  const pool = balatro.objectives.filter(o => o.category === 'secondary')
  for (const [roll, kind] of [[0, 'stretch'], [0.099, 'stretch'], [0.1, 'normal']]) {
    const rolls = [0.5, roll, 0.99]
    const goal = drawObjective(pool, 4, () => rolls.shift(), balatro.normalObjectiveChances)
    assert.equal(goal.difficulty, 'normal')
    assert.equal(goal.kind, kind)
    assert.equal(rolls.length, 0)
    if (kind === 'stretch') assert.equal(goal.id, 'balatro-finish-with-additional-cards')
  }
})

function setup() {
  const stages = Array.from({ length: 3 }, () => generateStage(balatro, () => 0))
  return { stage: stages[0], run: startRun(stages) }
}

function grant(stage, key) {
  const index = remaining(stage, 'blessing').findIndex(o => o.id === `balatro-${key}`)
  assert.ok(index >= 0)
  assert.ok(addModifier(stage, 'blessing', () => (index + 0.5) / remaining(stage, 'blessing').length))
  return stage.modifiers.at(-1)
}

test('stretch reports score only the highest marked milestone and reset on retry', () => {
  const { stage, run } = setup()
  const goal = objective('hold-cash')
  stage.secondary[0] = goal
  run.attempt.marks = { [stage.primary.id]: true, [stage.secondary[1].id]: false, [goal.id]: 5 }
  assert.equal(review(run).result, null)
  for (const milestone of [1, 2, 3, 4]) {
    run.attempt.marks[goal.id] = milestone
    const outcome = review(run).result.outcomes[1]
    assert.equal(outcome.earned, milestone * 20)
    assert.equal(outcome.milestone, milestone)
  }
  run.attempt.marks[stage.primary.id] = false
  assert.equal(review(run).result.outcomes[1].earned, 40)
  assert.deepEqual(retry(run).attempt.marks, {})
})

test('Balatro deck choice keeps an existing suit challenge and combines with primary reductions', () => {
  const { stage, run } = setup()
  stage.primary = objective('beat-ante-8-black-stake-black-deck')
  stage.secondary[0] = objective('remove-a-starting-suit')
  const deck = grant(stage, 'choose-starting-deck')
  grant(stage, 'reduce-stake')
  grant(stage, 'ante-seven-primary')
  run.attempt.marks[stage.primary.id] = true
  assert.ok(choosePrimaryVariant(run, deck, 'Checkered'))
  assert.equal(choosePrimaryVariant(run, deck, 'Red'), false)
  assert.ok(!modifierMenu(run, 'Cursed Scroll').actions.some(action => action.target === deck.name))
  assert.equal(presentedPrimary(stage).description, 'Beat Ante 7 on Green Stake using the Checkered Deck.')
  assert.equal(stage.secondary[0].id, 'balatro-remove-a-starting-suit')
  assert.equal(run.attempt.marks[stage.primary.id], undefined)
  stage.secondary[0] = objective('destroy-three-glass-cards-through-scoring')
  assert.ok(!includes(replacements(stage, stage.secondary[0].id), 'remove-a-starting-suit'))
  const previews = replacements(stage, stage.primary.id).map(primary => presentedPrimary({ ...stage, primary }))
  assert.ok(previews.length)
  assert.ok(previews.every(o => o.variant === 'Checkered' && o.description !== presentedPrimary(stage).description))
  assert.equal(new Set(previews.map(o => o.description)).size, previews.length)
})

test('secondary reduction preserves rewards for games that define the blessing', () => {
  for (const [key, difficulty, reward] of [['hold-cash', 'easy', 50], ['destroy-three-glass-cards-through-scoring', 'normal', 75]]) {
    const { stage, run } = setup()
    const target = objective(key)
    stage.secondary[0] = target
    const blessing = { kind: 'blessing', points: 0, name: 'Reduce a secondary objective', effect: { kind: 'reduce-secondary' } }
    stage.modifiers.push(blessing)
    const easyId = stage.secondary[1].id
    assert.equal(reduceSecondary(run, blessing, easyId), false)
    run.attempt.marks[target.id] = target.kind === 'stretch' ? 3 : true
    assert.ok(reduceSecondary(run, blessing, target.id, () => 0.99))
    const replacement = stage.secondary[0]
    assert.equal(replacement.kind, 'normal')
    assert.equal(replacement.difficulty, difficulty)
    assert.equal(replacement.preservedPoints, reward)
    assert.equal(run.attempt.marks[target.id], undefined)
    assert.equal(reduceSecondary(run, blessing, replacement.id), false)
  }
})

test('Balatro Ante adjustments stack in either order and both appear on the primary objective', () => {
  const { stage } = setup()
  const curseIndex = remaining(stage, 'curse').findIndex(o => o.id === 'balatro-ante-ten-primary')
  assert.ok(addModifier(stage, 'curse', () => (curseIndex + 0.5) / remaining(stage, 'curse').length))
  assert.match(presentedPrimary(stage).description, /^Beat Ante 9 /)
  grant(stage, 'ante-seven-primary')
  for (let i = 0; i < 2; i++) {
    const primary = presentedPrimary(stage)
    assert.match(primary.description, /^Beat Ante 8 /)
    assert.ok(primary.blessing)
    assert.ok(primary.curse)
    stage.modifiers.reverse()
  }
})

test('Balatro Edition Jokers are Easy and the three seals award the standard Normal score', () => {
  const { stage, run } = setup()
  assert.equal(objective('two-edition-jokers').difficulty, 'easy')
  stage.secondary[0] = objective('purple-blue-and-red-seals')
  for (const goal of review(run).objectives) run.attempt.marks[goal.id] = true
  assert.equal(review(run).result.outcomes[1].earned, 50)
})

test('Balatro Stake curse raises each assigned Stake and stacks with the blessing in either order', () => {
  for (const [assigned, raised] of [['White', 'Red'], ['Black', 'Blue'], ['Orange', 'Gold']]) {
    const { stage } = setup()
    stage.primary = objective(`beat-ante-8-${assigned.toLowerCase()}-stake-red-deck`)
    const curses = remaining(stage, 'curse')
    const index = curses.findIndex(o => o.id === 'balatro-increase-stake')
    assert.ok(index >= 0)
    assert.ok(addModifier(stage, 'curse', () => (index + 0.5) / curses.length))
    assert.equal(presentedPrimary(stage).description, `Beat Ante 8 on ${raised} Stake using the Red Deck.`)
    assert.ok(presentedPrimary(stage).curse)
    if (assigned === 'White') continue
    grant(stage, 'reduce-stake')
    for (let i = 0; i < 2; i++) {
      const primary = presentedPrimary(stage)
      assert.equal(primary.description, stage.primary.description)
      assert.ok(primary.blessing)
      assert.ok(primary.curse)
      stage.modifiers.reverse()
    }
  }
})
