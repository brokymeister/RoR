import test from 'node:test'
import assert from 'node:assert/strict'
import { games } from '../src/data/games.ts'
import { applyGameSettings, clampPrimaryLevel, readGameSettings } from '../src/stores/gameSettings.ts'
import { compatible } from '../src/engine/compatibility.ts'
import { modifierStacks } from '../src/engine/modifiers.ts'
import { adjustPrimaryDescription } from '../src/engine/primaryAdjustments.ts'

const game = games.find(g => g.id === 'lethal-company')
const primary = game.objectives.filter(o => o.category === 'primary')
const objective = icon => game.objectives.find(o => o.iconId === icon)

test('sales settings allow equal tiers and enforce positive ordered whole dollars', () => {
  const levels = { easy: 300, normal: 600, hard: 900 }
  const clamp = (tier, value) => clampPrimaryLevel(game.primaryDifficultyScale, levels, tier, value)
  assert.equal(clamp('easy', 0), 1)
  assert.equal(clamp('easy', 601), 600)
  assert.equal(clamp('normal', 299), 300)
  assert.equal(clamp('normal', 901), 900)
  assert.equal(clamp('hard', 599), 600)
  const load = primaryLevels => readGameSettings({
    getItem: () => JSON.stringify({ [game.id]: { primaryLevels } }),
  }, [game])[game.id]
  assert.deepEqual(load({ easy: 0, normal: 1.5, hard: -1 }).primaryLevels, {})
  const configured = applyGameSettings(game, load({ ...levels, normal: 300 }))
  assert.deepEqual(configured.objectives.filter(o => o.category === 'primary')
    .map(o => o.description.match(/\$\d+/)[0]), ['$300', '$300', '$900'])
})

test('Lethal Company stacks sales adjustments without changing the quota count', () => {
  for (const [kind, delta] of [['blessing', -300], ['curse', 300]]) {
    const modifier = { ...game.modifiers[kind][0], kind }
    const [stack] = modifierStacks([modifier, modifier])
    assert.ok(stack.name.endsWith('by $300.'))
    assert.deepEqual(primary.map(o => stack.copies.reduce((text, m) =>
      adjustPrimaryDescription(text, m.effect), o.description)),
    [500, 800, 1200].map(target =>
      `Complete 2 quotas and sell at least $${target + delta} worth of scrap in total.`))
  }
})

test('Lethal Company enforces the catalog exclusions and stretch milestones', () => {
  const stage = { primary: primary[0], modifiers: [] }
  for (const pair of [['n5', 'h2'], ['n5', 'h3'], ['h2', 'h3']]) {
    assert.equal(compatible({ ...stage, secondary: pair.map(objective) }), false)
  }
  stage.modifiers = [game.modifiers.curse.find(m => m.iconId === 'c5')]
  assert.equal(compatible({ ...stage, secondary: [objective('n1')] }), false)
  assert.equal(compatible({ ...stage, secondary: [objective('n2'), objective('h2')] }), true)
  assert.deepEqual(objective('s1').thresholds, [6, 8, 10, 12])
})
