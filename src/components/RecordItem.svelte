<script lang="ts">
  import ItemIcon from './ItemIcon.svelte'
  import { items } from '../data/items'

  let { name, iconOnly = false, size = 18 }: {
    name: string; iconOnly?: boolean; size?: number
  } = $props()
  const item = $derived(items.find(entry => entry.name === (name === 'Bribery' ? 'Golden Idol' : name)))
  const tooltipId = $props.id()
  let tooltipLeft = $state(0)

  function placeTooltip(event: Event) {
    const { left, width } = (event.currentTarget as HTMLButtonElement).getBoundingClientRect()
    const viewport = document.documentElement.clientWidth
    const bounds = (event.currentTarget as HTMLElement).closest('table')?.parentElement?.getBoundingClientRect()
    const tooltipWidth = Math.min(240, viewport - 24)
    const centered = left + (width - tooltipWidth) / 2
    tooltipLeft = Math.max((bounds?.left ?? 0) + 12, Math.min(centered, (bounds?.right ?? viewport) - tooltipWidth - 12)) - left
  }
</script>

{#if item}
  <span class="record-item">
    <button type="button" aria-label={name} aria-describedby={tooltipId} onpointerenter={placeTooltip} onfocus={placeTooltip}>
      <ItemIcon {item} {size} />{#if !iconOnly}{name}{/if}
    </button>
    <span class="tooltip" class:above={iconOnly} id={tooltipId} role="tooltip" style:left={tooltipLeft + 'px'}>
      {#if iconOnly}<strong>{name}</strong><br />{/if}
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
  }
  button:hover, button:active { transform:none }
  .tooltip {
    text-align:center;
    display:none;
    position:absolute;
    z-index:2;
    top:100%;
    width:min(240px, calc(100vw - 24px));
  }
  .tooltip.above { top:auto; bottom:100% }
  .record-item:hover > .tooltip, button:focus-visible + .tooltip { display:block }
</style>
