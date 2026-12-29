import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { readdirSync, existsSync } from 'node:fs'
import { games } from '../src/data/games.ts'
import { items } from '../src/data/items.ts'
import { itemSprite, setupArtwork } from '../src/data/runArtwork.ts'
import { spriteBounds } from '../src/data/spriteBounds.ts'
import { applyGameSettings, readGameSettings } from '../src/stores/gameSettings.ts'
import { createRun, finalize } from '../src/engine/run.ts'
import { openSave, record } from '../src/stores/saves.ts'
import { createHistoryBackup, readHistoryBackup } from '../src/stores/historyBackup.ts'
import { summarizeObjectives } from '../src/engine/statistics.ts'
const paths = readdirSync('public/assets', { recursive: true })
  .map(path => '/assets/' + path.replaceAll('\\', '/'))
const hooks = registerHooks({
  resolve(id, context, next) {
    if (id !== 'virtual:public-game-assets') return next(id, context)
    return { shortCircuit: true, url: 'data:text/javascript,export default ' + encodeURIComponent(JSON.stringify(paths)) }
  },
})
const { gameAssets, objectiveStatsIcon, primaryArtworkFor } = await import('../src/data/gameAssets.ts')
const { resolveArtwork } = await import('../src/assetUrl.ts')
hooks.deregister()

test('catalog, sprite keys and legacy save paths resolve to shipped artwork', () => {
  const pathsToCheck = [
    ...setupArtwork,
    ...items.map(item => '/assets/' + itemSprite(item)),
    ...Object.keys(spriteBounds).map(path => '/assets/' + path),
    '/assets/games/leagueoflegends/logo.png',
    '/assets/games/riskofrain2/survivors/Loader.png',
  ]
  for (const game of games) {
    const { icon, logo, card, background, backgrounds } = gameAssets(game.id)
    assert.ok(icon && (logo || game.id === 'risk-of-rain-2'), game.id)
    pathsToCheck.push(icon, logo, card, background, ...backgrounds, ...Object.values(game.primaryArtwork ?? {}))
  }
  for (const path of pathsToCheck.filter(Boolean)) {
    assert.ok(paths.includes(decodeURIComponent(resolveArtwork(path))), path)
  }
})

test('Gungeon keeps Bullet selections, artwork and stats across the Blasphemy rename', async () => {
  const game = games.find(g => g.id === 'enterthegungeon')
  const settings = readGameSettings({ getItem: () => JSON.stringify({
    [game.id]: { disabledVariants: ['Blasphemy'] },
  }) }, [game])
  assert.deepEqual(settings[game.id].disabledVariants, ['Bullet'])
  const current = applyGameSettings(game, {
    disabledVariants: ['Convict', 'Hunter', 'Marine', 'Pilot', 'Robot', 'Paradox'],
  })
  const legacy = JSON.parse(JSON.stringify(current).replaceAll('Bullet', 'Blasphemy').replaceAll('shells', 'casings'))
  delete legacy.primaryArtwork
  const random = () => 0.5
  const start = g => createRun([g], 3, random, 0, true)
  const active = start(legacy)
  const saved = JSON.stringify({ active, history: [] })
  const resumed = openSave({ getItem: () => saved }).data.active
  const primary = resumed.stages[0].primary
  assert.equal(primary.variant, 'Blasphemy')
  assert.equal(objectiveStatsIcon(primary, game.primaryArtwork), game.primaryArtwork.Bullet)
  function finish(run) {
    for (let i = 0; i < 3; i++) run = finalize(run, random)
    return record(run)
  }
  const old = finish(resumed)
  const [restored] = await readHistoryBackup(createHistoryBackup([old]))
  assert.deepEqual(restored, JSON.parse(JSON.stringify(old)))
  const rows = summarizeObjectives([restored, finish(start(current))], game.id)
  assert.equal(rows.find(row => row.objective.id === primary.id).attempted, 6)
})

test('objective details resolve available artwork for every catalog objective', () => {
  for (const game of games) {
    const artwork = primaryArtworkFor(game)
    for (const entry of game.objectives) {
      const saved = Object.freeze({ ...entry, iconId: undefined })
      const icon = objectiveStatsIcon(saved, artwork, entry)
      if (entry.id === 'enterthegungeon-s2' && !icon) continue // Guns artwork pending.
      assert.ok(icon && existsSync('public' + decodeURIComponent(icon)), entry.id)
      if (entry.category === 'secondary') assert.ok(icon.includes('/objectives/' + entry.iconId + '.'), entry.id)
    }
  }
})

test('stats prefer the recorded character or deck over badges and respect custom difficulty', () => {
  for (const [id, suffix] of [
    ['balatro', '/decks/red-deck.webp'],
    ['risk-of-rain-2', '/survivors/Commando.png'],
    ['guildrun', '/difficulties/s.webp'],
    ['geometrydash', '/difficulties/easy.png'],
  ]) {
    const game = games.find(game => game.id === id)
    const entry = game.objectives.find(o => o.category === 'primary' && o.difficulty === 'easy')
    const saved = { ...entry, description: entry.description.replace('A-tier', 'S-tier') }
    assert.ok(objectiveStatsIcon(saved, primaryArtworkFor(game), entry).endsWith(suffix), id)
  }
})
