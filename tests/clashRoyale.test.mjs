import test from 'node:test'
import assert from 'node:assert/strict'
import { games } from '../src/data/games.ts'
import { items } from '../src/data/items.ts'
import { createRun, finalize, retry, review } from '../src/engine/run.ts'
import { replacements } from '../src/engine/generation.ts'
import { canOfferRelic, chooseStarter } from '../src/engine/relics.ts'
import { openSave, record } from '../src/stores/saves.ts'
import { createHistoryBackup, readHistoryBackup } from '../src/stores/historyBackup.ts'

const game = games.find(game => game.id === 'clash-royale')
const objective = icon => game.objectives.find(o => o.iconId === icon)

test('Clash Royale awards 50 per win and Yoga Mat only boosts its stretch secondary', () => {
  const run = createRun([game], 3, () => 0.5, 0, true)
  run.wallet.relics = items.filter(item => item.name === 'Yoga Mat')
  const stage = run.stages[0]
  assert.deepEqual(stage.primary.matchResults.map(option => option.label), ['3', '2', '1', '0'])
  assert.equal(review(run).objectiveScores[0].stretchRange, undefined)
  stage.secondary = [objective('s1'), objective('n1')]
  assert.deepEqual(stage.secondary[0].thresholds, [3, 5, 7, 9])
  const marks = run.attempt.marks
  marks[objective('n1').id] = true
  for (let i = 1; i <= 4; i++) {
    marks[stage.primary.id] = i
    marks[objective('s1').id] = i
    const { primaryPassed, result, objectiveScores } = review(run)
    assert.equal(primaryPassed, i < 4)
    assert.deepEqual(result.outcomes.map(o => o.earned), i < 4 ? [(4 - i) * 50, i * 20 + 5, 50] : [0, 42.5, 25])
    assert.equal(objectiveScores[0].cardPoints, (4 - i) * 50)
  }
  delete marks[stage.primary.id]
  const primary = finalize(run).results[0].outcomes[0]
  assert.equal(primary.passed, false)
  assert.equal(primary.earned, 0)
  assert.equal(primary.milestone, 4)
})

test('zero wins triggers failure relics, suppresses success bonuses, and applies the Ascension penalty', () => {
  const run = createRun([game], 3, () => 0.5, 3)
  chooseStarter(run, run.phase.choices[0].name)
  const [stage] = run.stages
  stage.secondary = [objective('n1')]
  stage.modifiers = [{ kind: 'curse', name: 'Test curse', points: 50 }]
  run.attempt.marks = { [stage.primary.id]: 4, [stage.secondary[0].id]: true }
  run.wallet.relics = items.filter(item => ['Band-Aid', 'Regal Pillow', 'Snowball', 'Master Round'].includes(item.name))
  assert.ok(run.wallet.relics.filter(item => ['Band-Aid', 'Regal Pillow'].includes(item.name)).every(item => canOfferRelic(run, item)))
  const current = review(run)
  assert.equal(current.secondaryPenalty, 75)
  assert.equal(current.streak, 1)
  assert.equal(current.result.outcomes[0].earned, 5)
  assert.deepEqual(current.result.outcomes[0].bonuses, [{ name: 'Band-Aid', label: '+5 pts' }])
  assert.deepEqual(current.result.stageBonuses, [])
  assert.equal(current.objectiveScores[0].stretchRange, undefined)
  assert.equal(current.objectiveScores[0].cardPoints, 0)
  assert.equal(retry(run).guaranteedEasyObjective, true)
  assert.equal(finalize(run).guaranteedEasyObjective, true)
  const valuableJunk = items.find(item => item.name === 'Valuable Junk')
  assert.equal(canOfferRelic(run, valuableJunk), true)
  run.wallet.relics.push(valuableJunk)
  assert.equal(review(run).secondaryPenalty, 0)
})

test('old active zero-win marks resume under the new rule and finalized results survive saves and backups', async () => {
  const oldGame = { ...game, nonFailablePrimary: true }
  const legacy = createRun([oldGame], 3, () => 0.5, 0, true)
  legacy.attempt.marks[legacy.stages[0].primary.id] = 4
  const active = finalize(legacy)
  active.attempt.marks[active.stages[1].primary.id] = 4
  const history = [record(finalize(finalize(active)))]
  let value = JSON.stringify({ active, history })
  const storage = { getItem: () => value, setItem: (_, next) => { value = next } }
  const save = openSave(storage)
  const resumed = save.data.active
  assert.equal(resumed.attempt.marks[resumed.stages[1].primary.id], 4)
  assert.deepEqual(resumed.results, JSON.parse(JSON.stringify(active.results)))
  assert.equal(resumed.results[0].outcomes[0].passed, true)
  assert.equal(review(resumed).objectiveScores[0].passed, false)
  const completed = record(finalize(finalize(resumed)))
  assert.equal(completed.results[1].outcomes[0].passed, false)
  save.write({ active: null, history: [...save.data.history, completed] })
  const reloaded = openSave(storage).data.history
  assert.deepEqual(reloaded[0], JSON.parse(JSON.stringify(history[0])))
  assert.deepEqual(await readHistoryBackup(createHistoryBackup(reloaded)), reloaded)
})

test('only the random deck curse permits rerolling into the opponent deck objective', () => {
  const [stage] = createRun([game], 3, () => 0.5, 0, true).stages
  stage.secondary = [objective('n1'), objective('e1')]
  for (const curse of game.modifiers.curse) {
    stage.modifiers = [curse]
    const options = replacements(stage, objective('n1').id)
    assert.ok(options.length)
    assert.equal(options.some(o => o.iconId === 'n2'), curse.iconId === 'c1')
  }
})
