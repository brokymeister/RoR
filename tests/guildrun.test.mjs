import test from 'node:test'
import assert from 'node:assert/strict'
import { games } from '../src/data/games.ts'
import { presentedPrimary } from '../src/engine/blessings.ts'
import { drawWithinDifficulty, generateStage, replacements } from '../src/engine/generation.ts'
import { addModifier, remaining } from '../src/engine/modifierDraw.ts'
import { adjustPrimaryDescription } from '../src/engine/primaryAdjustments.ts'
import { applyModifierItem } from '../src/engine/modifiers.ts'
import { startRun } from '../src/engine/run.ts'

const guildrun = games.find(game => game.id === 'guildrun')

test('Guildrun normal secondary rolls keep their stretch odds with Stopwatch', () => {
  const pool = guildrun.objectives.filter(o => o.category === 'secondary' && o.difficulty === 'normal')
  assert.ok(guildrun.objectives.every(o => o.kind !== 'timed'))
  for (const bias of [{}, { timed: true }, { timed: true, stretch: true }]) {
    const boundary = bias.stretch ? 0.2 : 0.1
    const roll = value => drawWithinDifficulty(pool, () => value, guildrun.normalObjectiveChances, bias)
    assert.equal(roll(0).kind, 'stretch')
    assert.equal(roll(boundary - 0.001).kind, 'stretch')
    assert.equal(roll(boundary).kind, 'normal')
  }
})

test('Guildrun primary modifiers move one tier from each generated requirement', () => {
  for (const [roll, tier, blessing, curse] of [
    [0, 'A', 'B', 'S'],
    [0.5, 'S', 'A', 'SS'],
    [0.9, 'SS', 'S', 'SSS'],
  ]) {
    const stage = generateStage(guildrun, () => roll)
    assert.equal(stage.primary.description, `Beat Act 2 on ${tier}-tier difficulty.`)
    for (const [kind, expected] of [['blessing', blessing], ['curse', curse]]) {
      assert.ok(addModifier(stage, kind, () => 0))
      assert.equal(presentedPrimary(stage).description, `Beat Act 2 on ${expected}-tier difficulty.`)
      stage.modifiers = []
    }
  }
})

test('Guildrun tier adjustments stop at None and SSS', () => {
  const [blessing] = guildrun.modifiers.blessing
  const [curse] = guildrun.modifiers.curse
  const tiers = ['None', 'C-tier', 'B-tier', 'A-tier', 'S-tier', 'SS-tier', 'SSS-tier']
  const description = tier => `Beat Act 2 on ${tier} difficulty.`
  for (const [index, tier] of tiers.entries()) {
    const artwork = Object.entries(guildrun.primaryArtwork).filter(([label]) => description(tier).includes(label))
    assert.deepEqual(artwork.map(([, src]) => src.split('/').at(-1)), [`${tier.replace('-tier', '').toLowerCase()}.webp`])
    assert.equal(adjustPrimaryDescription(description(tier), blessing.effect), description(tiers[index - 1] ?? tier))
    assert.equal(adjustPrimaryDescription(description(tier), curse.effect), description(tiers[index + 1] ?? tier))
  }
})

test('Guildrun solo combat objective excludes curses c2 and c3 in both draw directions', () => {
  const stage = generateStage(guildrun, () => 0)
  const solo = guildrun.objectives.find(o => o.iconId === 'h3')
  const conflicts = guildrun.modifiers.curse.filter(m => ['c2', 'c3'].includes(m.iconId))
  const original = stage.secondary
  stage.secondary = [solo, original[1]]
  assert.ok(remaining(stage, 'curse').every(m => !conflicts.includes(m)))
  stage.secondary = original
  for (const curse of conflicts) {
    stage.modifiers = [{ ...curse, kind: 'curse', points: 50 }]
    assert.ok(!replacements(stage, original[0].id).includes(solo))
  }
})

test('Guildrun modifier draws repeat the eligible defaults after all distinct choices are active', () => {
  for (const [kind, count, iconId] of [['blessing', 2, 'b1'], ['curse', 5, 'c1']]) {
    const stage = generateStage(guildrun, () => 0.5)
    for (let i = 0; i < count; i++) assert.ok(addModifier(stage, kind, () => 0))
    assert.deepEqual(remaining(stage, kind).map(modifier => modifier.iconId), [iconId])
    const original = stage.modifiers[0]
    const run = startRun([stage, generateStage(guildrun), generateStage(guildrun)])
    assert.ok(applyModifierItem(run, 'Unstable Scroll', original.name, () => 0))
    assert.equal(stage.modifiers.length, count)
    assert.equal(stage.modifiers.at(-1).iconId, iconId)
    assert.equal(stage.modifiers.at(-1).points, original.points)
  }
})

test('Unstable Scroll prefers curses that have not appeared, then revisits eligible curses', () => {
  const stages = Array.from({ length: 3 }, () => generateStage(guildrun, () => 0.5))
  const [stage] = stages
  const run = startRun(stages)
  assert.ok(addModifier(stage, 'curse', () => 0))
  const seen = [stage.modifiers[0].iconId]
  for (let i = 0; i < 5; i++) {
    assert.ok(applyModifierItem(run, 'Unstable Scroll', stage.modifiers[0].name, () => 0))
    seen.push(stage.modifiers[0].iconId)
  }
  assert.deepEqual(seen, ['c1', 'c2', 'c3', 'c4', 'c5', 'c1'])
})
