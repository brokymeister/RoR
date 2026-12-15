<script lang="ts">
  import ItemIcon from './ItemIcon.svelte'
  import { items } from '../data/items'

  let { name }: { name: string } = $props()
  const item = $derived(items.find(entry => entry.name === name))
  const tooltipId = $props.id()
  let tooltipLeft = $state(0)

  function placeTooltip(event: Event) {
    const { left, width } = (event.currentTarget as HTMLButtonElement).getBoundingClientRect()
    const viewport = document.documentElement.clientWidth
    const tooltipWidth = Math.min(240, viewport - 24)
    const centered = left + (width - tooltipWidth) / 2
    tooltipLeft = Math.max(12, Math.min(centered, viewport - tooltipWidth - 12)) - left
  }
</script>

{#if item}
  <span class="record-item">
    <button type="button" aria-describedby={tooltipId} onpointerenter={placeTooltip} onfocus={placeTooltip}>
      <ItemIcon {item} size={18} />{name}
    </button>
    <span class="tooltip" id={tooltipId} role="tooltip" style:left={tooltipLeft + 'px'}>
      {item.description}
    </span>
  </span>
{:else}
  {name}
{/if}

<style>
  .record-item { position:relative; display:inline-flex; vertical-align:middle }
  button {
    display:inline-flex; align-items:center; gap:3px; padding:0; text-align:left; cursor:help;
    text-decoration:underline dotted; text-underline-offset:3px;
  }
  button:hover, button:active { transform:none }
  .tooltip {
    text-align:center;
    visibility:hidden;
    position:absolute;
    z-index:2;
    top:100%;
    width:min(240px, calc(100vw - 24px));
    padding:8px 10px;
    border:1px solid #68547f;
    border-radius:6px;
    background:#17152b;
    color:#fff6df;
    box-shadow:0 4px 12px #0c0d1b;
    font-size:14px;
  }
  .record-item:hover > .tooltip, .record-item:focus-within > .tooltip { visibility:visible }
</style>
