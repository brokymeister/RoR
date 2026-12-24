<script lang="ts">
  import ItemDescription from './ItemDescription.svelte'
  import ItemIcon from './ItemIcon.svelte'
  import type { Item } from '../data/items'
  let { relic, choose }: { relic: Item; choose?: () => void } = $props()
</script>

<section class:choice={!!choose}>
  <ItemIcon item={relic} size={choose ? 74 : 40} />
  <strong>{relic.name}</strong>
  <p><ItemDescription description={relic.description} />
  </p>
  {#if choose}
    <button class="action" aria-label={'Choose ' + relic.name} onclick={choose}>Choose relic</button>
  {/if}
</section>

<style>
  section { background:#201d32cc; padding:16px; border:1px solid #504267; border-radius:12px }
  strong { font-size:19px }
  .choice { text-align:center; padding:24px; box-shadow:inset 0 2px #b58cea44,0 8px 0 #090916; grid-template-rows:auto auto 1fr auto;
    background:radial-gradient(ellipse at top,#503765cc,#201d32cc 75%); position:relative }
  .choice:focus-within,.choice:hover { border-color:#ffd276 }
  button:is(:hover,:active):enabled { transform:none }
</style>
