<script lang="ts">
  import type { Run } from '../engine/run'
  import { capacity, owns } from '../engine/relics'
  import { purchase, unavailable, price, type Offer } from '../engine/shop'
  let { run = $bindable(), stock = $bindable(), leave }: {
    run: Run
    stock: Offer[]
    leave: () => void
  } = $props()
  let wallet = $derived(run.wallet)
  let message = $state('')
  function buy(offer: Offer) {
    const gift = purchase(run, offer)
    message = gift ? 'Tote gift · ' + gift.name : offer.item.name + ' purchased.'
  }
</script>

<small>Merchant</small>
<h1>Shop</h1>
<p aria-live="polite">{wallet.gold}g · Consumables {wallet.inventory.length}/{capacity(wallet)} · Relics {wallet.relics.length}</p>
<div class="stock">
  {#each stock as offer (offer.item.name)}
    {@const reason = unavailable(wallet, offer)}
    <section>
      <small>{offer.item.kind} · {price(wallet, offer.item)}g</small>
      <strong>{offer.item.name}</strong>
      <p>{offer.item.description}
      </p>
      <button class="action" disabled={!!reason} onclick={() => buy(offer)}>
        {reason || 'Buy for ' + price(wallet, offer.item) + 'g'}
      </button>
    </section>
  {/each}
</div>
<footer>
  <p>{message} {owns(wallet, 'Traveling Merchant’s Tote') ? '20% discount applied.' : ''}</p>
  <button class="action" onclick={leave}>Leave shop →</button>
</footer>

<style>
  .stock { display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:14px; margin:22px 0 }
  section { background:#201d32; padding:18px; border-radius:10px; grid-template-rows:auto auto 1fr auto }
  strong { font-size:20px }
</style>
