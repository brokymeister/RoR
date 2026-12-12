<script lang="ts">
  import ItemDescription from './ItemDescription.svelte'
  import ItemIcon from './ItemIcon.svelte'
  import GoldIcon from './GoldIcon.svelte'
  import type { Run } from '../engine/run'
  import { owns } from '../engine/relics'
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

<h1>Shop</h1>
<div class="stock">
  {#each stock as offer, index (offer.item.name)}
    {@const reason = unavailable(wallet, offer)}
    {#if index > 0 && offer.item.kind !== stock[index - 1]?.item.kind}
      <hr />
    {/if}
    <section class:sold={offer.sold}>
      <ItemIcon item={offer.item} size={34} />
      <div>
        <div class="offer-heading">
          <strong>{offer.item.name}</strong>
          <span aria-hidden="true">·</span>
          <small>{offer.item.kind === 'relic' ? 'Relic' : 'Item'}</small>
          <span aria-hidden="true">·</span>
          <strong class="cost">{price(wallet, offer.item)} <GoldIcon /></strong>
        </div>
        <p><ItemDescription description={offer.item.description} /></p>
      </div>
      <button class="action" disabled={!!reason} onclick={() => buy(offer)}>
        {reason && reason !== 'Insufficient gold' ? reason : 'Buy'}
      </button>
    </section>
  {/each}
</div>
<footer>
  <p aria-live="polite">{message} {owns(wallet, 'Traveling Merchant’s Tote') ? '20% discount applied.' : ''}</p>
  <button class="action" onclick={leave}>Leave shop →</button>
</footer>

<style>
  .stock { display:grid; gap:6px; margin:12px 0 }
  section { border:1px solid #64527b; background:linear-gradient(160deg,#322844,#17152b); padding:8px 12px; border-radius:10px; grid-template-columns:34px minmax(0,1fr) auto; align-items:center }
  .sold { opacity:.55 }
  .offer-heading { display:flex; flex-wrap:wrap; align-items:baseline; gap:0 6px }
  .cost { color:#ffd276; white-space:nowrap }
  hr { width:100%; border:0; border-top:1px solid #b894ec40; margin:6px 0 }
  p { margin:0; font-size:14px }
  section button { padding:6px 10px; font-size:14px }
</style>
