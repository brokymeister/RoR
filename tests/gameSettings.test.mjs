import test from 'node:test'
import assert from 'node:assert/strict'
import { reserveGame } from '../src/data/games.ts'
import { riskOfRain2 } from '../src/data/riskOfRain2.ts'
import { primaryVariants } from '../src/engine/blessings.ts'
import { replacements } from '../src/engine/generation.ts'
import { createRun } from '../src/engine/run.ts'
import { applyGameSettings, gameSettingsKey, readGameSettings } from '../src/stores/gameSettings.ts'

test('saved game settings limit new primary objectives, replacements, and blessing choices', () => {
  const game = riskOfRain2
  const enabled = 'Void Fiend'
  const disabled = primaryVariants(game).filter(variant => variant !== enabled)
  const storage = new Map([[gameSettingsKey, JSON.stringify({ [game.id]: disabled })]])
  const settings = readGameSettings({ getItem: key => storage.get(key) ?? null }, [game])
  const configured = applyGameSettings(game, settings[game.id])
  const run = createRun([configured], 3, reserveGame, () => 0, 0, true)

  assert.equal(primaryVariants(game).length, 18)
  for (const stage of run.stages) {
    assert.equal(stage.primary.variant, enabled)
    assert.deepEqual(primaryVariants(stage.game), [enabled])
    const alternatives = replacements(stage, stage.primary.id)
    assert.ok(alternatives.length)
    assert.ok(alternatives.every(objective => objective.variant === enabled))
  }
})
