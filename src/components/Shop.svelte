<script lang="ts">
  import ItemDescription from './ItemDescription.svelte'
  import ItemIcon from './ItemIcon.svelte'
  import PixelSprite from './PixelSprite.svelte'
  import GoldIcon from './GoldIcon.svelte'
  import type { Run } from '../engine/run'
  import { owns } from '../engine/relics'
  import { purchase, unavailable, price, rerollShop, shopRerollPrice, type Offer } from '../engine/shop'
  let { run = $bindable(), leave }: {
    run: Run
    leave: () => void
  } = $props()
  let wallet = $derived(run.wallet)
  const stock = $derived(run.phase.kind === 'shop' ? run.phase.stock : [])
  const rerollCost = $derived(run.phase.kind === 'shop'
    ? shopRerollPrice(wallet, run.phase.rerolls, run.phase.freeRerollUsed)
    : 0)
  const upcomingModifiers = $derived(run.stages[run.results.length]?.modifiers ?? [])
  let message = $state('')
  function buy(offer: Offer) {
    purchase(run, offer)
    if (offer.sold) message = offer.item.name + ' purchased.'
  }

  function restock() {
    if (rerollShop(run)) message = 'Shop rerolled.'
  }
</script>

<div class="shop-heading">
  <h1>Shop</h1>
  {#if upcomingModifiers.length}
    <div class="upcoming" role="group" aria-label="Next stage modifiers">
      {#each ['blessing', 'curse'] as kind}
        {#if upcomingModifiers.some(modifier => modifier.kind === kind)}
          <span class="modifier" class:blessing={kind === 'blessing'} class:curse={kind === 'curse'}>
            <PixelSprite path={'icons/' + kind + '.png'} size="24px" />
            {kind === 'blessing' ? 'Blessing next stage' : 'Curse next stage'}
          </span>
        {/if}
      {/each}
    </div>
  {/if}
</div>
<div class="stock">
  {#each stock as offer, index (offer.item.name)}
    {@const reason = unavailable(wallet, offer)}
    {#if offer.item.kind !== stock[index - 1]?.item.kind}
      <small>{offer.item.kind === 'relic' ? 'Relics' : 'Items'}</small>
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
  <p aria-live="polite">{message} {owns(wallet, 'Loyalty Card') ? '20% discount applied.' : ''}</p>
  <div class="shop-actions">
    <button class="action" disabled={wallet.gold < rerollCost || !!run.pendingGift} onclick={restock}>
      Reroll shop · {#if rerollCost === 0}Free{:else}{rerollCost} <GoldIcon />{/if}
    </button>
    <button class="action" onclick={leave}>Leave shop →</button>
  </div>
</footer>

<style>
  footer { border-top:0; padding-block:6px; row-gap:6px }
  .shop-heading { display:flex; justify-content:space-between; align-items:flex-end; gap:12px; padding-block:4px }
  .shop-heading h1 { margin:0 }
  .upcoming { display:flex; flex-wrap:wrap; justify-content:flex-end; gap:6px }
  .modifier { display:inline-flex; align-items:center; gap:5px; padding:4px 9px; border:1px solid; border-radius:7px; font-size:14px }
  .blessing { background:#193637cc; border-color:#78e4ba; color:#9df2d0 }
  .curse { background:#412433cc; border-color:#ff998b; color:#ffafa1 }
  .stock { display:grid; gap:4px; margin:6px 0 }
  .shop-actions { display:flex; flex-wrap:wrap; gap:4px 8px }
  section { border:1px solid #64527b; background:linear-gradient(160deg,#322844cc,#17152bcc); padding:5px 12px; border-radius:10px; grid-template-columns:34px minmax(0,1fr) auto; align-items:center }
  .sold { opacity:.55 }
  .offer-heading { display:flex; flex-wrap:wrap; align-items:baseline; gap:0 6px }
  .cost { color:#ffd276; white-space:nowrap }
  .stock > section + small { margin-top:4px }
  p { margin:0; font-size:14px }
  section button { padding:6px 10px; font-size:14px }
</style>
