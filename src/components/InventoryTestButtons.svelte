<script lang="ts">
  import { items } from '../data/items'
  import { acquire, capacity, owns } from '../engine/relics'
  import type { Run } from '../engine/run'

  let { run }: { run: Run } = $props()
  const available = $derived(items.filter(item => item.kind === 'relic' && !owns(run.wallet, item.name)))
  const consumables = items.filter(item => item.kind === 'consumable')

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

<div role="group" aria-label="Inventory testing">
  <button disabled={!available.length} onclick={addRelic}>+ Relic</button>
  <button onclick={addItem}>+ Item</button>
</div>

<style>
  div { display:flex; gap:8px; margin-right:auto }
  @media (min-width:1180px) {
    div { position:fixed; right:calc(50% + 510px); top:50%; transform:translateY(-50%); flex-direction:column }
  }
  button { white-space:nowrap; padding:3px 8px; border:1px dashed #9576bc; border-radius:6px; font-size:13px }
</style>
