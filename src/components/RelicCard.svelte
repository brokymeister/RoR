<script lang="ts">
  import ItemDescription from './ItemDescription.svelte'
  import ItemIcon from './ItemIcon.svelte'
  import type { Item } from '../data/items'
  let { relic, choose }: { relic: Item; choose?: () => void } = $props()
</script>

<section class="reward-panel" class:choice={!!choose}>
  <ItemIcon item={relic} size={choose ? 74 : 40} />
  <strong>{relic.name}</strong>
  <p><ItemDescription description={relic.description} />
  </p>
  {#if choose}
    <button class="action" aria-label={'Choose ' + relic.name} onclick={choose}>Choose relic</button>
  {/if}
</section>

<style>
  section { padding:16px }
  strong { font-size:19px }
  .choice { text-align:center; padding:20px; grid-template-rows:auto auto 1fr auto;
  }
  button:is(:hover,:active):enabled { transform:none }
</style>
