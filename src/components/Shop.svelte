<script lang="ts">
  import ItemDescription from './ItemDescription.svelte'
  import ItemIcon from './ItemIcon.svelte'
  import GoldIcon from './GoldIcon.svelte'
  import type { Run } from '../engine/run'
  import { purchase, unavailable, price, rerollShop, shopRerollPrice } from '../engine/shop'
  let { run = $bindable(), leave }: {
    run: Run
    leave: () => void
  } = $props()
  let wallet = $derived(run.wallet)
  const stock = $derived(run.phase.kind === 'shop' ? run.phase.stock : [])
  const rerollCost = $derived(run.phase.kind === 'shop'
    ? shopRerollPrice(wallet, run.phase.rerolls, run.phase.freeRerollUsed)
    : 0)
</script>

<div class="stock reward-content">
  {#each ['consumable', 'relic'] as kind}
    {@const offers = stock.filter(offer => offer.item.kind === kind)}
    {#if offers.length}
      <section aria-labelledby={'shop-' + kind}>
        <h2 id={'shop-' + kind}><small>{kind === 'relic' ? 'Relics' : 'Items'}</small></h2>
        {#each offers as offer (offer.item.name)}
          {@const reason = unavailable(wallet, offer)}
          <div class="offer" class:sold={offer.sold}>
            <ItemIcon item={offer.item} size={38} />
            <div>
              <strong>{offer.item.name}</strong>
              <p><ItemDescription description={offer.item.description} /></p>
            </div>
            <div class="purchase">
              <strong class="cost">{price(wallet, offer.item)} <GoldIcon size={18} /></strong>
              <button class="action buy stronger-fill" disabled={!!reason}
                aria-label={reason === 'Inventory full' ? 'Buy (inventory full)' : undefined}
                onclick={() => purchase(run, offer)}>
                {offer.sold ? 'Sold' : 'Buy'}
              </button>
            </div>
          </div>
        {/each}
      </section>
    {/if}
  {/each}
</div>
<footer>
  <div class="shop-actions">
    <button class="action stronger-fill" disabled={wallet.gold < rerollCost || !!run.pendingGift} onclick={() => rerollShop(run)}>
      Reroll shop · {#if rerollCost === 0}Free{:else}{rerollCost} <GoldIcon />{/if}
    </button>
    <button class="action filled" onclick={leave}>Leave shop</button>
  </div>
</footer>

<style>
  .stock { display:grid; gap:12px }
  section { gap:0 }
  h2 { margin:0; font-size:14px }
  .offer { display:grid; grid-template-columns:38px minmax(0,1fr) auto; gap:12px; align-items:center; padding:10px 0 }
  .offer + .offer { border-top:1px solid #403953 }
  .sold { opacity:.55 }
  .purchase,.cost,.shop-actions { display:flex; align-items:center }
  .purchase { gap:12px }
  .cost { gap:5px; color:#ffd276 }
  .buy { min-width:64px; padding:8px 10px }
  p { margin:3px 0 0; font-size:14px }
  footer { border-top:0; padding:16px 0 0; margin-top:8px; justify-content:flex-end }
  .shop-actions { flex-wrap:wrap; justify-content:flex-end; gap:8px; flex-shrink:0 }
  .shop-actions button { padding-inline:12px }
  @media(max-width:650px) {
    .offer { gap:8px; padding:6px 0 }
    .purchase { flex-direction:column; gap:4px }
    .buy { max-width:90px }
    .shop-actions button { flex:auto; padding-inline:8px; font-size:14px }
  }
</style>
