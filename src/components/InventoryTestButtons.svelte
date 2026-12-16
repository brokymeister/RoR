<script lang="ts">
  import { items } from '../data/items'
  import { remaining } from '../engine/modifierDraw'
  import { addStageModifier } from '../engine/modifiers'
  import { rerollAllObjectives } from '../engine/objectives'
  import { acquire, capacity, owns } from '../engine/relics'
  import type { Run } from '../engine/run'

  let { run }: { run: Run } = $props()
  const available = $derived(items.filter(item => item.kind === 'relic' && !owns(run.wallet, item.name)))
  const consumables = items.filter(item => item.kind === 'consumable')
  const stage = $derived(run.stages[run.results.length])

  function addRelic() {
    const relic = available[Math.floor(Math.random() * available.length)]
    if (relic) acquire(run, relic)
  }

  function addItem() {
    const item = consumables[Math.floor(Math.random() * consumables.length)]
    if (!item) return
    const { wallet } = run
    wallet.baseSlots += Math.max(0, wallet.inventory.length + 1 - capacity(wallet))
    wallet.inventory.push(item)
  }
</script>

<div role="group" aria-label="Stage testing">
  <button disabled={run.strippedMode || !available.length} onclick={addRelic}>+ Relic</button>
  <button disabled={run.strippedMode} onclick={addItem}>+ Item</button>
  <button disabled={!stage || !remaining(stage, 'curse').length} onclick={() => addStageModifier(run, 'curse')}>+ Curse</button>
  <button disabled={!stage || !remaining(stage, 'blessing').length} onclick={() => addStageModifier(run, 'blessing')}>+ Blessing</button>
  <button class="reroll" onclick={() => rerollAllObjectives(run)}>Reroll all objectives</button>
</div>

<style>
  div { display:grid; grid-template-columns:repeat(2, auto); gap:8px; margin-right:auto }
  .reroll { grid-column:1 / -1 }
  @media (min-width:1320px) {
    div { position:fixed; right:calc(50% + 510px); top:50%; transform:translateY(-50%); grid-template-columns:auto }
  }
  button { white-space:nowrap; padding:3px 8px; border:1px dashed #9576bc; border-radius:6px; font-size:13px }
</style>
