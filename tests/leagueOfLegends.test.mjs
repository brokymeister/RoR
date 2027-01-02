import test from 'node:test'
import assert from 'node:assert/strict'
import { games } from '../src/data/games.ts'
import { items } from '../src/data/items.ts'
import { replacements } from '../src/engine/generation.ts'
import { addModifier } from '../src/engine/modifierDraw.ts'
import { modifierStacks } from '../src/engine/modifiers.ts'
import { rerollBlessedSecondary } from '../src/engine/objectives.ts'
import { basePoints, createRun, finalize, review } from '../src/engine/run.ts'
import { completeStage } from '../src/engine/rewards.ts'
import { summarizeGameStats } from '../src/engine/gameStats.ts'
import { createHistoryBackup, readHistoryBackup } from '../src/stores/historyBackup.ts'
import { openSave, record } from '../src/stores/saves.ts'

const game = games.find(game => game.id === 'league-of-legends')

test('stacked League curses name the number of augments to select randomly', () => {
  const curse = { ...game.modifiers.curse.find(curse => curse.iconId === 'c1'), kind: 'curse', points: 50 }
  for (const [count, augments] of [[1, 'first augment'], [2, 'first 2 augments'], [3, 'first 3 augments']]) {
    const [stack] = modifierStacks(Array(count).fill(curse))
    assert.equal(stack.name, `You must randomly select your ${augments} without rerolling.`)
  }
})

test('ARAM uses a normal 100-point primary without penalizing secondaries on a loss', () => {
  for (const mark of [true, false, undefined]) {
    const run = createRun([game], 3, () => 0.5, 3, true)
    const [stage] = run.stages
    run.wallet.relics = items.filter(item => ['Regal Pillow', 'Master Round'].includes(item.name))
    stage.modifiers = []
    assert.equal(basePoints(stage.primary), 100)
    run.attempt.marks[stage.primary.id] = mark
    for (const objective of stage.secondary) run.attempt.marks[objective.id] = true
    assert.equal(review(run).secondaryPenalty, 0)
    const finished = finalize(run)
    const [result] = finished.results
    const [primary, ...secondaries] = result.outcomes
    assert.equal(primary.earned, mark ? 100 : 0)
    assert.equal(primary.passed, mark === true)
    assert.ok(secondaries.every(outcome => outcome.passed && outcome.earned === basePoints(outcome.objective)))
    assert.equal(result.stageBonuses.some(bonus => bonus.name === 'Master Round'), mark === true)
    assert.equal(primary.milestone, undefined)
  }
})

test('legacy ranked ARAM marks resume and completed ranked and binary ARAM scores round-trip', async () => {
  const random = () => 0.5
  const legacy = createRun([game], 3, random, 0, true)
  const { id } = legacy.stages[0].primary
  for (const stage of legacy.stages) {
    stage.game = { ...stage.game, noPrimaryFailurePenalty: undefined, nonFailablePrimary: true }
    stage.primary = {
      ...stage.primary, description: 'Play a game of ARAM Mayhem. Earn bonus points if you win.',
      matchResults: [{ label: 'Win', points: 125, tone: 'win' }, { label: 'Loss', points: 25, tone: 'lose' }],
    }
    stage.game.objectives = stage.game.objectives.map(objective => objective.id === id ? stage.primary : objective)
  }
  legacy.selectedGames = [legacy.stages[0].game]
  legacy.attempt.marks[id] = 2
  let value = JSON.stringify({ active: legacy, history: [] })
  const storage = { getItem: () => value, setItem: (_, next) => { value = next } }
  const save = openSave(storage)
  const resumed = save.data.active
  assert.equal(resumed.attempt.marks[id], 2)
  assert.equal(review(resumed).objectiveScores[0].earned, 25)

  const current = createRun([game], 3, random, 0, true)
  current.attempt.marks[id] = true
  const complete = run => {
    while (run.phase.kind !== 'finished') run = completeStage(run, () => 0.05)
    return record(run)
  }
  const history = [complete(resumed), complete(current)]
  assert.equal(history[0].results[0].outcomes[0].earned, 25)
  assert.equal(history[1].results[0].outcomes[0].earned, 100)
  save.write({ active: null, history })
  const reloaded = openSave(storage).data.history
  const restored = await readHistoryBackup(createHistoryBackup(reloaded))
  assert.deepEqual(restored, JSON.parse(JSON.stringify(history)))
  assert.deepEqual(summarizeGameStats([game], restored).get(game.id), { played: 6, wins: 1, losses: 5 })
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
