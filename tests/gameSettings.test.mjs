import test from 'node:test'
import assert from 'node:assert/strict'
import { geometryDash } from '../src/data/geometryDash.ts'
import { riskOfRain2 } from '../src/data/riskOfRain2.ts'
import { primaryVariants } from '../src/engine/blessings.ts'
import { replacements } from '../src/engine/generation.ts'
import { createRun } from '../src/engine/run.ts'
import { applyGameSettings, gameSettingsKey, primaryLevelLabel, readGameSettings, sameGameSettings } from '../src/stores/gameSettings.ts'

test('Geometry Dash settings customize primary stars and attempts independently', () => {
  const load = preference => readGameSettings({ getItem: () => JSON.stringify({ geometrydash: preference }) }, [geometryDash])
  const primary = preference => applyGameSettings(geometryDash, load(preference).geometrydash)
    .objectives.filter(o => o.category === 'primary').map(o => o.description)
  const primaryLevels = { easy: 1, normal: 5, hard: 10 }
  const attemptLimits = { easy: 42, normal: 65, hard: 90 }
  assert.deepEqual(primary({ primaryLevels, attemptLimits, disabledDifficulties: ['normal'] }), [
    'Complete 3 rated levels of at least 1 Star within 42 total attempts.',
    'Complete 5 rated levels of at least 10 Stars within 90 total attempts.',
  ])
  assert.equal(primaryLevelLabel(geometryDash.primaryDifficultyScale, 5), '5 Stars')
  assert.deepEqual(load({ attemptLimit: 42 }).geometrydash.attemptLimits, { easy: 42, normal: 42, hard: 42 })
  assert.deepEqual(load({ attemptLimits: { easy: 150, normal: 80, hard: 30 } }).geometrydash.attemptLimits,
    { easy: 80, normal: 80, hard: 80 })
  assert.match(primary({ attemptLimits: { hard: 1 } })[0], /75 total attempts/)
  assert.match(primary({ primaryLevels })[1], /5 Stars within 100 total attempts/)
  assert.match(primary({ attemptLimit: 1 })[0], /within 1 total attempt\./)
  assert.equal(sameGameSettings([geometryDash], load({ attemptLimit: 1 }), {}), false)
  for (const attemptLimit of [0, -1, 1.5, '12', null, 'abc']) {
    assert.deepEqual(primary({ attemptLimits: { normal: attemptLimit } }), primary({}))
  }
})

test('saved game settings limit new primary objectives, replacements, and blessing choices', () => {
  const game = riskOfRain2
  const enabled = 'Void Fiend'
  const disabled = primaryVariants(game).filter(variant => variant !== enabled)
  const storage = new Map([[gameSettingsKey, JSON.stringify({ [game.id]: { disabledVariants: disabled } })]])
  const settings = readGameSettings({ getItem: key => storage.get(key) ?? null }, [game])
  const configured = applyGameSettings(game, settings[game.id])
  const run = createRun([configured], 3, () => 0, 0, true)

  assert.equal(primaryVariants(game).length, 18)
  for (const stage of run.stages) {
    assert.equal(stage.primary.variant, enabled)
    assert.deepEqual(primaryVariants(stage.game), [enabled])
    const alternatives = replacements(stage, stage.primary.id)
    assert.ok(alternatives.length)
    assert.ok(alternatives.every(objective => objective.variant === enabled))
  }
})

test('primary tier settings always preserve a playable tier and all secondaries', () => {
  const disabledDifficulties = ['easy', 'normal', 'hard']
  const storage = { getItem: () => JSON.stringify({ geometrydash: { disabledDifficulties } }) }
  const configured = applyGameSettings(geometryDash, readGameSettings(storage, [geometryDash]).geometrydash)
  assert.deepEqual(configured.objectives.filter(o => o.category === 'primary').map(o => o.difficulty), ['hard'])
  const secondary = game => game.objectives.filter(o => o.category === 'secondary')
  assert.deepEqual(secondary(configured), secondary(geometryDash))
  assert.deepEqual(readGameSettings(storage, [configured]).geometrydash.disabledDifficulties, [])
  assert.deepEqual(applyGameSettings(configured, { disabledDifficulties }).objectives, configured.objectives)
})
