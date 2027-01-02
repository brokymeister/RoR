<script lang="ts">
  import ItemDescription from './ItemDescription.svelte'
  import ItemIcon from './ItemIcon.svelte'
  import type { Item } from '../data/items'
  let { relic, choose }: { relic: Item; choose?: () => void } = $props()
</script>

<section class:flat-panel={!choose} class:choice={!!choose}>
  <ItemIcon item={relic} size={choose ? 80 : 40} />
  <strong>{relic.name}</strong>
  <p><ItemDescription description={relic.description} />
  </p>
  {#if choose}
    <button class="action" aria-label={'Choose ' + relic.name} onclick={choose}>Choose relic</button>
  {/if}
</section>

<style>
  section { padding:16px }
  strong { font-size:18px; color:#ffd276 }
  p { margin:0; color:#fff }
  .choice { text-align:center; padding:12px 4px; gap:12px; grid-template-rows:auto auto 1fr auto }
  .choice p { margin-top:-6px; font-size:14px }
  button { justify-self:center; font-size:16px }
</style>
