import assert from 'node:assert/strict'
import { games } from '../src/data/games.ts'
import { legacyGame } from './fixtures/legacyGame.mjs'
import { items } from '../src/data/items.ts'
import { generateStage, generateStages } from '../src/engine/generation.ts'
import { useItem, objectiveChoices, rollWildcard, useRemoteReroll, wildcardChoices } from '../src/engine/objectives.ts'
import { startRun, retry, finalize, review } from '../src/engine/run.ts'
import { addModifier, modifierMenu } from '../src/engine/modifiers.ts'
import { openChest, collect, leaveShop } from '../src/engine/rewards.ts'

import test from 'node:test'

function setup(...names) {
  const gameIds = ['luck-be-a-landlord', 'dungeons-and-degenerate-gamblers']
  const pool = [legacyGame, ...gameIds.map(id => games.find(game => game.id === id))]
  const run = startRun(pool.map(game => generateStage(game, () => 0.5)))
  run.wallet.inventory = names.map(name => items.find(i => i.name === name))
  for (const o of review(run).objectives) run.attempt.marks[o.id] = true
  return run
}

test('objective rerolls exhaust the stage history before repeating eligible objectives', () => {
  const run = setup('Primary Scroll', 'Wildcard', 'Primary Scroll')
  const stage = run.stages[0]
  const candidates = ['A', 'B', 'C', 'D'].map(id => ({
    id, gameId: stage.game.id, description: id, category: 'primary', difficulty: 'normal',
  }))
  stage.game = { ...stage.game, objectives: candidates }
  stage.primary = candidates[0]
  run.wallet.relics = items.filter(item => item.name === 'Remote Control')

  assert.ok(useItem(run, 0, 'A', '', () => 0))
  assert.equal(stage.primary.id, 'B')
  assert.ok(useRemoteReroll(run, 'B', () => 0))
  assert.equal(stage.primary.id, 'C')
  assert.ok(rollWildcard(run, 0, 'C', () => 0))
  assert.deepEqual(wildcardChoices(run, stage, 0).options.map(objective => objective.id), ['D'])
  assert.ok(useItem(run, 0, 'C', 'D', () => 0))
  assert.ok(useItem(run, 0, 'D', '', () => 0))
  assert.equal(stage.primary.id, 'A')
  assert.equal(run.stages[1].replacedObjectiveIds, undefined)
})

test('Stone credits the score difference and rerolling removes it and Dice while applying Eraser', () => {
  const run = setup('Dice', 'Transmutation Stone', 'Secondary Scroll')
  const stage = run.stages[0]
  const target = stage.secondary[0]
  run.wallet.relics = items.filter(item => item.name === 'Eraser')
  assert.ok(useItem(run, 0, target.id))
  assert.ok(useItem(run, 0, target.id, '', () => 0.5))

  const lowered = stage.secondary[0]
  run.attempt.marks[lowered.id] = true
  const before = review(run).objectiveScores.find(row => row.objective.id === lowered.id)
  assert.equal(before.base, 25)
  assert.deepEqual(before.bonuses, ['Transmutation Stone +25 pts', 'Dice +50%'])
  assert.equal(before.earned, 75)

  assert.ok(useItem(run, 0, lowered.id, '', () => 0.5))
  const rerolled = stage.secondary[0]
  assert.equal(run.attempt.marks[rerolled.id], undefined)
  const after = review(run).objectiveScores.find(row => row.objective.id === rerolled.id)
  assert.deepEqual(after.bonuses, ['Eraser +10 pts'])
})

test('scrolls clear only changed marks, spend once and persist through retry', () => {
  const run = setup('Secondary Scroll', 'Primary Scroll')
  const stage = run.stages[0]
  const old = stage.secondary[0].id
  assert.equal(useItem(run, 0, stage.primary.id), false)
  assert.ok(useItem(run, 0, old))
  assert.notEqual(stage.secondary[0].id, old)
  assert.equal(review(run).score, 150)
  assert.equal(review(run).result, null)
  assert.equal(useItem(run, 0, old), false)
  assert.ok(useItem(run, 0, stage.primary.id))
  assert.equal(review(run).score, 25)
  run.attempt.marks[stage.primary.id] = false
  run.attempt.marks[stage.secondary[0].id] = true
  const next = retry(run)
  assert.equal(next.retries, 0)
  assert.deepEqual(next.wallet.inventory, [])
  assert.deepEqual(next.attempt.marks, {})
  assert.deepEqual(next.stages[0], stage)
})

test('Stone keeps points, Wildcard validates the selection and finalized stages lock', () => {
  const run = setup('Transmutation Stone', 'Wildcard', 'Primary Scroll')
  const stage = run.stages[0]
  assert.ok(useItem(run, 0, stage.secondary[0].id))
  const id = stage.secondary[0].id
  assert.equal(stage.secondary[0].difficulty, 'easy')
  run.attempt.marks[id] = true
  assert.equal(review(run).score, 200)
  assert.equal(useItem(run, 0, id, stage.secondary[1].id), false)
  assert.ok(rollWildcard(run, 0, id, () => 0))
  const choice = wildcardChoices(run, stage, 0).options.at(-1)
  assert.ok(useItem(run, 0, id, choice.id))
  assert.deepEqual(stage.secondary[0], { ...choice, rerolled: true })
  run.attempt.marks[choice.id] = true
  run.attempt.marks[stage.primary.id] = false
  const done = finalize(run)
  assert.equal(done.results[0].score, 50)
  assert.equal(useItem(done, 0, stage.primary.id), false)
  assert.equal(done.wallet.inventory.length, 1)
})

test('Wildcard rolls distinct options across difficulties and only accepts its saved shortlist', () => {
  const balatro = games.find(game => game.id === 'balatro')
  let run = startRun(generateStages([balatro], 3, () => 0.5))
  run.wallet.inventory = ['Retry Ticket', 'Wildcard'].map(name => items.find(item => item.name === name))
  const target = run.stages[0].primary
  const rolls = [0, 0, 0.5, 0, 0.99, 0]
  assert.ok(rollWildcard(run, 1, target.id, () => rolls.shift()))
  assert.equal(rollWildcard(run, 1, target.id, () => 0), false)
  const offered = wildcardChoices(run, run.stages[0], 1).options
  assert.equal(new Set(offered.map(o => o.id)).size, 3)
  assert.deepEqual(offered.map(o => o.difficulty), ['easy', 'normal', 'hard'])
  assert.ok(offered.every(o => o.category === target.category))
  const unoffered = objectiveChoices(run.stages[0], 'Wildcard', target.id)
    .find(o => !offered.some(option => option.id === o.id))
  assert.equal(useItem(run, 1, target.id, unoffered.id), false)
  assert.ok(useItem(run, 0))
  run = JSON.parse(JSON.stringify(run))
  assert.deepEqual(wildcardChoices(run, run.stages[0], 0).options.map(o => o.id), offered.map(o => o.id))
  assert.ok(useItem(run, 0, target.id, offered[0].id))
  assert.equal(run.stages[0].primary.id, offered[0].id)
  assert.deepEqual(run.wallet.inventory, [])
})

test('Compass rerolls only the current stage when a single game is selected', () => {
  const game = games.find(game => game.id === 'luck-be-a-landlord')
  const run = startRun(generateStages([game], 3, () => 0.5))
  const compass = items.find(item => item.name === 'Broken Compass')
  run.wallet.inventory = [compass, compass]
  const [first, ...future] = run.stages
  assert.ok(addModifier(first, 'curse', () => 0, 100))
  run.attempt.marks[first.primary.id] = true
  assert.ok(useItem(run, 0, '', '', () => 0.5))
  assert.equal(run.stages[0].game, game)
  assert.notEqual(run.stages[0].primary.id, first.primary.id)
  assert.ok(run.stages[0].secondary.every(objective => !first.secondary.some(old => old.id === objective.id)))
  assert.notEqual(run.stages[0].modifiers[0].id, first.modifiers[0].id)
  assert.equal(run.stages[0].modifiers[0].points, 100)
  assert.equal(run.stages[0].modifiers.length, 1)
  assert.deepEqual(run.attempt.marks, {})
  assert.ok(review(run).objectives.every(o => o.gameId === game.id))
  assert.deepEqual(run.stages.slice(1), future)
  assert.ok(useItem(run, 0, '', '', () => 0.5))
  assert.equal(run.stages[0].game, first.game)
  assert.equal(run.wallet.inventory.length, 0)
})

test('contract doubles only its own curse and an Unstable Scroll removes the bonus', () => {
  const run = setup('Devil’s Contract', 'Unstable Scroll', 'Broken Compass')
  const stage = run.stages[0]
  addModifier(stage, 'curse', () => 0)
  assert.ok(useItem(run, 0))
  assert.equal(review(run).score, 350)
  const contract = stage.modifiers[1]
  const actions = modifierMenu(run, 'Unstable Scroll').actions
  assert.equal(actions.find(action => action.target === contract.name).note,
    `Replacing “${contract.name}” removes its temporary bonus from Devil’s Contract.`)
  assert.equal(actions.find(action => action.target === stage.modifiers[0].name).note, undefined)
  assert.ok(useItem(run, 0, contract.name))
  assert.equal(stage.modifiers.length, 2)
  assert.ok(stage.modifiers.every(m => m.kind === 'curse' && m.name !== contract.name))
  assert.equal(review(run).result.outcomes[0].earned, 200)
  assert.deepEqual(review(run).result.outcomes.slice(1).map(outcome => outcome.earned), [50, 50])
  run.attempt.marks[stage.primary.id] = false
  assert.equal(review(run).score, 50)
  assert.equal(review(run).result.outcomes[0].earned, 0)
  const next = retry(run)
  assert.equal(next.wallet.inventory.length, 1)
  assert.ok(useItem(next, 0, '', '', () => 0.5))
  assert.deepEqual(next.stages[0].modifiers.map(m => m.points), [50, 50])
  next.attempt.marks[next.stages[0].primary.id] = true
  assert.equal(review(next).score, 200)
})

test('Water and Chalice target individual curses and keep existing blessings and marks', () => {
  const run = setup('Devil’s Contract', 'Holy Water', 'Holy Chalice')
  const stage = run.stages[0]
  addModifier(stage, 'blessing')
  addModifier(stage, 'curse')
  const [blessing, curse] = stage.modifiers
  assert.ok(useItem(run, 0))
  assert.equal(useItem(run, 0, blessing.name), false)
  assert.ok(useItem(run, 0, curse.name))
  assert.equal(review(run).score, 300)
  assert.equal(useItem(run, 0, curse.name), false)
  assert.equal(modifierMenu(run, 'Holy Chalice').actions[0].note,
    `Converting “${stage.modifiers[1].name}” removes its temporary bonus from Devil’s Contract.`)
  assert.ok(useItem(run, 0, stage.modifiers[1].name))
  assert.equal(stage.modifiers[0], blessing)
  assert.equal(stage.modifiers[1].kind, 'blessing')
  assert.notEqual(stage.modifiers[1].name, blessing.name)
  assert.equal(finalize(run).results[0].score, 200)
})

test('Clover generates a blessing immediately, including in the final stage', () => {
  let run = setup('Lucky Clover', 'Lucky Clover')
  assert.ok(useItem(run, 0, '', '', () => 0))
  const firstStage = run.stages[0]
  assert.deepEqual(firstStage.modifiers.map(m => m.kind), ['blessing'])
  run.attempt.marks[firstStage.primary.id] = false
  run = retry(run)
  assert.equal(firstStage.modifiers.length, 1)
  for (let i = 0; i < 2; i++) {
    for (const o of review(run).objectives) run.attempt.marks[o.id] = false
    run = finalize(run)
    assert.equal(useItem(run, 0), false)
    const rolls = [0.5, 0, 0.8, 0.99, 0.99]
    openChest(run, () => rolls.shift() ?? 0)
    collect(run)
    leaveShop(run)
    assert.deepEqual(review(run).stage.modifiers, [])
  }
  assert.ok(useItem(run, 0, '', '', () => 0))
  assert.deepEqual(review(run).stage.modifiers.map(m => m.kind), ['blessing'])
  assert.equal(run.wallet.inventory.length, 0)
})

test('Stone replaces unpaired Normal secondaries, preserving reward and clearing marks', () => {
  const game = games.find(game => game.id === 'tiny-rogues')
  const run = startRun(generateStages([game], 3, () => 0.5))
  const stone = items.find(item => item.name === 'Transmutation Stone')
  run.wallet.inventory = [stone, stone]
  const stage = run.stages[0]
  const original = stage.secondary[0]
  assert.equal(original.difficulty, 'normal')
  assert.equal(original.easier, undefined)
  run.attempt.marks[original.id] = true
  const options = objectiveChoices(stage, stone.name, original.id)
  assert.ok(options.length > 1)
  assert.ok(useItem(run, 0, original.id, '', () => 0.99))
  assert.deepEqual(stage.secondary[0], options.at(-1))
  const replacement = stage.secondary[0]
  assert.equal(replacement.difficulty, 'easy')
  assert.equal(replacement.preservedPoints, 50)
  assert.notEqual(replacement.id, original.id)
  assert.equal(run.attempt.marks[original.id], undefined)
  assert.equal(run.attempt.marks[replacement.id], undefined)

  run.stages[0] = generateStages([game], 3, () => 0)[0]
  for (const objective of review(run).objectives) assert.equal(useItem(run, 0, objective.id), false)
  assert.equal(run.wallet.inventory.length, 1)
})

test('Holy Chalice stacks the default blessing when all blessings are active', () => {
  for (const game of games) {
    const run = setup('Holy Chalice')
    const stage = run.stages[0] = generateStage(game, () => 0.5)
    for (const blessing of game.modifiers.blessing) {
      stage.modifiers.push({ ...blessing, kind: 'blessing', points: 0, applied: true })
    }
    assert.ok(addModifier(stage, 'curse', () => 0), game.id)
    const curse = stage.modifiers.at(-1)
    assert.ok(useItem(run, 0, curse.name), game.id)
    assert.equal(stage.modifiers.at(-1).iconId, 'b1', game.id)
    assert.ok(!stage.modifiers.includes(curse))
  }
})

test('empty and exhausted pools without defaults never consume items or duplicate modifiers', () => {
  const run = setup('Unstable Scroll', 'Holy Chalice', 'Devil’s Contract')
  const stage = run.stages[0]
  assert.equal(useItem(run, 0), false)
  addModifier(stage, 'blessing')
  const old = stage.modifiers[0].name
  assert.ok(useItem(run, 0, old))
  assert.equal(stage.modifiers[0].kind, 'blessing')
  assert.notEqual(stage.modifiers[0].name, old)
  for (const kind of ['blessing', 'curse']) {
    for (const name of stage.game.sampleModifiers[kind]) addModifier(stage, kind)
  }
  const curse = stage.modifiers.find(m => m.kind === 'curse')
  assert.equal(useItem(run, 0, curse.name), false)
  assert.equal(useItem(run, 1), false)
  assert.deepEqual(modifierMenu(run, 'Unstable Scroll').actions, [])
  assert.equal(run.wallet.inventory.length, 2)
  assert.equal(new Set(stage.modifiers.map(m => m.name)).size, stage.modifiers.length)
})
