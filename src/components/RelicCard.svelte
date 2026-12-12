<script lang="ts">
  import type { Item } from '../data/items'
  let { relic, choose }: { relic: Item; choose?: () => void } = $props()
</script>

<section class:choice={!!choose}>
  <span aria-hidden="true">◆</span>
  <strong>{relic.name}</strong>
  <p>{relic.description}
  </p>
  {#if choose}
    <button class="action" aria-label={'Choose ' + relic.name} onclick={choose}>Choose relic</button>
  {/if}
</section>

<style>
  section { background:#201d32; padding:16px; border:1px solid #504267; border-radius:12px }
  span { color:#ffd276; text-shadow:0 0 20px #ffae4d }
  strong { font-size:19px }
  .choice { text-align:center; padding:24px; grid-template-rows:auto auto 1fr auto;
    background:radial-gradient(ellipse at top,#503765,#201d32 75%); position:relative }
  .choice span { font-size:42px }
  .choice:focus-within,.choice:hover { border-color:#ffd276 }
  button::after { content:''; position:absolute; inset:0 }
  button:hover:enabled { transform:none }
</style>
