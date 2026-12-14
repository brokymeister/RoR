<script lang="ts">
  import ItemDescription from './ItemDescription.svelte'
  import type { Item } from '../data/items'
  import ItemIcon from './ItemIcon.svelte'

  let { label, items, slots = 0, reverse = false, discard, discardReason }: {
    label: string; items: Item[]; slots?: number; reverse?: boolean; discard?: (index: number) => void
    discardReason?: (index: number) => string | undefined
  } = $props()

  function position(button: HTMLButtonElement) {
    const { left, width } = button.getBoundingClientRect()
    button.parentElement?.style.setProperty('--center', left + width / 2 + 'px')
  }
</script>

<div role="group" aria-label={label} class="inventory-panel" class:reverse>
  <small>{label}</small>
  {#each items as item, index}
    {@const reason = discardReason?.(index)}
    <div class="slot">
    <button class="icon" aria-label={item.name + '. ' + item.description}
      onpointerenter={event => position(event.currentTarget)}
      onfocus={event => position(event.currentTarget)}>
      <ItemIcon {item} size={30} />
    </button>
    <div class="popover">
      <strong>{item.name}</strong><ItemDescription description={item.description} />
      {#if discard}
        <button class="retry" aria-label={'Discard ' + item.name} disabled={!!reason} onclick={() => discard?.(index)}>Discard</button>
        {#if reason}<p>{reason}</p>{/if}
      {/if}
    </div>
    </div>
  {/each}
  {#each Array(Math.max(0, slots - items.length)) as _}
    <i aria-hidden="true"></i>
  {/each}
</div>

<style>
  [role=group] { display:flex; flex-wrap:wrap; gap:6px; align-items:center; padding:8px 12px }
  .reverse { flex-direction:row-reverse; text-align:right }
  small { padding:0 4px; letter-spacing:1px }
  @media(max-width:700px) {
    [role=group] { padding:6px; gap:4px }
    small { width:100% }
    .icon,i { max-width:36px; max-height:36px }
  }
  .slot { position:relative }
  .icon,i { width:42px; height:42px; border:1px solid #65507e; border-radius:7px; background:#302741; display:grid; place-content:center }
  i { background:#100f20; border-style:dashed; border-color:#423855 }
  .icon:enabled:is(:hover,:focus-visible,:active) { border-color:#ffd276; transform:none; filter:none }
  .popover { display:none; position:absolute; z-index:4; top:100%; width:min(260px,90vw); left:50%; translate:clamp(calc(5vw - var(--center)), -50%, calc(95vw - var(--center) - 100%)); text-align:left; background:#151324; border:1px solid #9576bc; border-radius:8px; padding:12px; font-size:14px; box-shadow:0 8px 24px #090815aa }
  .slot:is(:hover,:has(:focus-visible)) .popover { display:block }
  .popover button { display:block; margin:8px 0 0; padding:5px 10px }
  strong { display:block; color:#ffd276; margin-bottom:4px; font-size:16px }
</style>
