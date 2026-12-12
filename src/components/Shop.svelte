<script lang="ts">
  import { purchase, unavailable, type Offer, type Wallet } from '../engine/shop'
  let { wallet = $bindable(), stock = $bindable(), leave }: {
    wallet: Wallet
    stock: Offer[]
    leave: () => void
  } = $props()
</script>

<small>Merchant</small>
<h1>Shop</h1>
<p aria-live="polite">{wallet.gold}g · Consumables {wallet.inventory.length}/3 · Relics {wallet.relics.length}</p>
<div class="stock">
  {#each stock as offer (offer.item.name)}
    {@const reason = unavailable(wallet, offer)}
    <section>
      <small>{offer.item.kind} · {offer.item.price}g</small>
      <strong>{offer.item.name}</strong>
      <p>{offer.item.description}</p>
      <button class="action" disabled={!!reason} onclick={() => purchase(wallet, offer)}>
        {reason || 'Buy for ' + offer.item.price + 'g'}
      </button>
    </section>
  {/each}
</div>
<footer>
  <p>All consumables are usable. Relic effects are in development.</p>
  <button class="action" onclick={leave}>Leave shop →</button>
</footer>

<style>
  .stock { display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:14px; margin:22px 0 }
  section { background:#201d32; padding:18px; border-radius:10px; grid-template-rows:auto auto 1fr auto }
  strong { font-size:20px }
</style>
