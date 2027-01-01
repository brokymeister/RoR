import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

test('history recap shows recorded outcomes, expandable stage previews and relic descriptions', async t => {
  const server = await createServer({
    configFile: false, optimizeDeps: { noDiscovery: true },
    plugins: [svelte(), {
      name: 'test-assets',
      resolveId: id => id === 'virtual:public-game-assets' ? id : null,
      load: id => id === 'virtual:public-game-assets' ? 'export default ["/assets/games/balatro/card.webp"]' : null,
    }],
    server: { middlewareMode: true, hmr: false, watch: null },
  })
  t.after(() => server.close())
  const { render } = await server.ssrLoadModule('svelte/server')
  const { default: Recap } = await server.ssrLoadModule('/src/components/RunRecap.svelte')
  const entry = {
    finished: 1, ascension: 0, retries: 1, ticketRetries: 1, gold: 219, objectives: 3,
    relics: ['Loyalty Card'], score: { stages: 30, bonus: 20, total: 50 },
    discardedItems: [
      { stage: 1, phase: 'stage', attempt: 2, name: 'Cursed Scroll' },
      { stage: 1, phase: 'shop', name: 'Chorus Fruit' },
    ],
    usedItems: [
      { stage: 1, attempt: 1, name: 'Old item' },
      { stage: 1, attempt: 2, name: 'Primary Scroll' },
      { stage: 1, attempt: 2, name: 'Secondary Scroll' },
    ],
    results: [1, 2, 3].map(i => ({
      game: 'Game ' + i, score: 10, attempts: 2, modifiers: [], stageBonuses: [],
      outcomes: [{ passed: true, objective: { category: 'secondary', difficulty: 'easy', description: 'Win' }, bonuses: [], earned: 10 }],
    })),
    interludes: { 1: { chest: { gold: 15, modifiers: [] }, shop: { purchases: [], rerolls: 0 } } },
  }
  const recap = (history = true) => render(Recap, { props: { entry, history } }).body.replace(/<!--.*?-->/gs, '')
  const standard = recap()
  assert.match(standard, /Items.*Not recorded/s)
  entry.leftoverItems = []
  assert.match(recap(), /Items.*None/s)
  entry.leftoverItems = ['Small Dice', 'Small Dice']
  assert.equal(recap().match(/aria-label="Small Dice"/g)?.length, 2)
  assert.equal(standard.match(/aria-label="Completed">✓/g)?.length, 3)
  assert.match(standard, /Perfect Run.*Final Score.*>50<.*Ascension.*>0<.*Multiplier.*1×.*Objectives.*3\/3/s)
  assert.match(standard, /Retries left.*>2 .*retry\.webp.*Gold left.*219.*gold\.webp/s)
  assert.match(standard, /Standard.*Perfect Run/s)
  assert.match(standard, /role="tooltip".*Loyalty Card.*discount/s)
  const previews = [...standard.matchAll(/<summary[^>]*>(.*?)<\/summary>/gs)]
  assert.equal(previews.length, 3)
  assert.doesNotMatch(standard, /<details[^>]* open/)
  previews.forEach(([, preview], i) => {
    assert.ok(preview.includes('Game ' + (i + 1)))
    assert.match(preview, /1\/1.*10 pts/s)
    assert.doesNotMatch(preview, /Rewards|Win/)
  })
  entry.results[0].modifiers = [
    { kind: 'blessing', name: 'Extra choice' },
    { kind: 'curse', name: 'Fewer choices' },
    { kind: 'blessing', name: 'Extra time' },
    { kind: 'curse', name: 'No keys' },
  ]
  const outcome = entry.results[1].outcomes[0]
  outcome.objective = { category: 'primary', gameId: 'balatro', difficulty: 'hard', description: 'Finish', curse: 'Extra hazard' }
  outcome.bonuses = [{ name: 'Snowball', label: '+10%' }, { name: 'Penalty', label: '-15%' }]
  entry.interludes[2] = {
    chest: { gold: 20, relic: 'Utility Belt', consumable: 'Primary Scroll',
      modifiers: [{ kind: 'blessing' }, { kind: 'curse' }] },
    shop: { purchases: [{ name: 'Secondary Scroll', gold: 25 }], rerolls: 0 },
  }
  const full = recap(false)
  const second = full.split('</details>')[1]
  const rewards = [...second.matchAll(/<p class="rewards[^"]*">(.*?)<\/p>/gs)]
  assert.equal(rewards.length, 2)
  assert.match(rewards[0][1], /Utility Belt.*Primary Scroll/s)
  assert.match(rewards[1][1], /Blessing.*Curse/s)
  assert.match(second, /Secondary Scroll.*<span class="price[^"]*">25/s)
  assert.match(full, /balatro\/card\.webp"[^>]*>\s*<strong[^>]*>Game 2/)
  assert.match(full, /Finish.*primary.*hard.*\+10/s)
  assert.doesNotMatch(full, /Snowball|Penalty|Extra hazard/)
  assert.equal(full.match(/<details/g)?.length, 3)
  const first = full.split('</details>')[0]
  assert.match(first, /blessing\.gif.*Extra choice.*Extra time.*curse\.gif.*Fewer choices.*No keys.*Win/s)
  assert.doesNotMatch(full.split('</details>')[1], /class="modifiers/)
  assert.doesNotMatch(first, /Chest Rewards/)
  assert.match(first, /Game 1.*10 pts.*Win.*secondary · easy.*\+10.*Used:.*Rewards.*Shop.*No purchases/s)
  assert.equal(full.match(/Used:/g)?.length, 1)
  for (const view of [standard, full]) assert.doesNotMatch(view, /Discarded|Cursed Scroll|Chorus Fruit/)
  assert.match(first, /Used:.*aria-label="Primary Scroll".*role="tooltip".*Reroll the primary objective.*aria-label="Secondary Scroll".*role="tooltip".*Reroll a secondary objective/s)
  assert.doesNotMatch(full, /Attempt|Old item|No purchases recorded|0 rerolls/)
  entry.strippedMode = true
  entry.results[1].outcomes[0].passed = false
  entry.results[1].outcomes[0].earned = 0
  const stripped = recap()
  assert.match(stripped, /aria-label="Failed">✕/)
  assert.match(stripped, /2\/3.*Finish.*>0<\/span>/s)
  assert.match(stripped, /Stripped/)
  assert.doesNotMatch(stripped, /Standard|Perfect Run|Loyalty Card|Small Dice|\+0</)
})
