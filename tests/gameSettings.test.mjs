import test from 'node:test'
import assert from 'node:assert/strict'
import { geometryDash } from '../src/data/geometryDash.ts'
import { riskOfRain2 } from '../src/data/riskOfRain2.ts'
import { primaryVariants } from '../src/engine/blessings.ts'
import { replacements } from '../src/engine/generation.ts'
import { createRun } from '../src/engine/run.ts'
import { applyGameSettings, gameSettingsKey, readGameSettings, sameGameSettings } from '../src/stores/gameSettings.ts'

test('card settings comparison ignores saved defaults and changes to other games', () => {
  const games = [geometryDash, riskOfRain2]
  const saved = JSON.stringify({
    [geometryDash.id]: { attemptLimits: geometryDash.primaryAttemptDefaults },
    [riskOfRain2.id]: { disabledVariants: ['Void Fiend'] },
  })
  const settings = readGameSettings({ getItem: () => saved }, games)
  assert.equal(sameGameSettings([geometryDash], settings, {}), true)
  assert.equal(sameGameSettings([riskOfRain2], settings, {}), false)
  settings[riskOfRain2.id].disabledVariants = []
  assert.equal(sameGameSettings(games, settings, {}), true)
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
