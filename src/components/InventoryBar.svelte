<script lang="ts">
  import ItemDescription from './ItemDescription.svelte'
  import type { Item } from '../data/items'
  import ItemIcon from './ItemIcon.svelte'

  import type { Run } from '../engine/run'
  import { usableAnytime } from '../engine/objectives'
  import Consumables from './Consumables.svelte'

  let { stageRun, onTarget, targeting = false, hiddenSlot, label, items, slots = 0, iconsOnly = false, discard, discardReason }: {
    stageRun?: Run
    onTarget?: (slot: number) => void
    targeting?: boolean
    hiddenSlot?: number
    iconsOnly?: boolean
    label: string; items: Item[]; slots?: number; discard?: (index: number) => void
    discardReason?: (index: number) => string | undefined
  } = $props()

  const id = $props.id()
  let active = $state<HTMLElement>()
  function close() {
    if (active?.matches(':popover-open')) active.hidePopover()
  }

  function anchorPanel(panel: HTMLElement) {
    const trigger = panel.previousElementSibling as HTMLButtonElement
    const card = panel.parentElement!

    function show() {
      if (!panel.matches(':popover-open')) panel.showPopover({ source: trigger })
      position()
    }
    function enter(event: PointerEvent) {
      if (event.pointerType === 'mouse') show()
    }
    function leave(event: PointerEvent) {
      if (event.pointerType === 'mouse') panel.hidePopover()
    }
    function focus(event: FocusEvent) {
      if (panel.contains(event.relatedTarget as Node | null)) return
      if (trigger.matches(':focus-visible')) show()
    }
    function blur(event: FocusEvent) {
      if (!card.contains(event.relatedTarget as Node | null) && !card.matches(':hover')) panel.hidePopover()
    }

    function position() {
      if (!panel.matches(':popover-open')) return
      const rect = trigger.getBoundingClientRect()
      const width = document.documentElement.clientWidth
      const height = document.documentElement.clientHeight
      const above = rect.top - 18
      const below = height - rect.bottom - 18
      const available = Math.floor(Math.max(above, below))
      panel.style.maxHeight = Math.max(80, available) + 'px'
      const left = rect.left + (rect.width - panel.offsetWidth) / 2
      const flip = below < panel.offsetHeight && above > below
      // Keep the panel touching the card so the pointer can reach its actions.
      const top = flip ? rect.top - panel.offsetHeight : rect.bottom
      panel.style.left = Math.max(12, Math.min(left, width - panel.offsetWidth - 12)) + 'px'
      panel.style.top = Math.max(12, Math.min(top, height - panel.offsetHeight - 12)) + 'px'
    }
    const observer = new ResizeObserver(position)
    panel.addEventListener('toggle', position)
    observer.observe(panel)
    observer.observe(trigger)
    card.addEventListener('pointerenter', enter)
    card.addEventListener('pointerleave', leave)
    trigger.addEventListener('focus', focus)
    card.addEventListener('focusout', blur)
    window.addEventListener('scroll', position)
    window.addEventListener('resize', position)
    return { destroy() {
      observer.disconnect()
      panel.removeEventListener('toggle', position)
      card.removeEventListener('pointerenter', enter)
      card.removeEventListener('pointerleave', leave)
      trigger.removeEventListener('focus', focus)
      card.removeEventListener('focusout', blur)
      window.removeEventListener('scroll', position)
      window.removeEventListener('resize', position)
    } }
  }
</script>

<div role="group" inert={targeting} aria-label={label} class="inventory-panel" class:icons-only={iconsOnly}>
  {#if !iconsOnly}<small>{label}</small>{/if}
  {#each items as item, index}
    {@const reason = discardReason?.(index)}
    {@const panelId = id + '-' + index}
    {@const usable = !targeting && (usableAnytime(item.name) ||
      (stageRun?.phase.kind === 'stage' && !stageRun.pendingGift && (item.kind === 'consumable' || item.name === 'Gambling Chip')))}
    {#if hiddenSlot === index}
      <i aria-hidden="true"></i>
    {:else}
      <div class="slot">
        <button class="icon" aria-label={item.name}
          onclick={event => {
            if (event instanceof PointerEvent && event.pointerType === 'mouse') event.preventDefault()
          }}
          popovertarget={panelId} popovertargetaction="show">
          <ItemIcon {item} size={iconsOnly ? 42 : 30} />
        </button>
        <div class="popover hover-panel" id={panelId} popover="auto" tabindex="-1" use:anchorPanel
          onbeforetoggle={event => {
            if (event.newState === 'open') active = event.currentTarget
            else if (active === event.currentTarget) active = undefined
          }}>
          <strong>{item.name}</strong>
          <ItemDescription description={item.description} />
          {#snippet discardButton()}
            {#if discard}
              <button class="discard" aria-label={'Discard ' + item.name} disabled={!!reason}
                onclick={() => { close(); discard?.(index) }}>Discard</button>
            {/if}
          {/snippet}
          {#if active?.id === panelId && stageRun && usable && onTarget}
            <Consumables run={stageRun} stage={stageRun.stages[stageRun.results.length]!}
              {item} slot={index} selectTarget={() => onTarget?.(index)} {close} {discardButton} />
          {:else}
            {@render discardButton()}
          {/if}
          {#if reason}<p>{reason}</p>{/if}
        </div>
      </div>
    {/if}
  {/each}
  {#each Array(Math.max(0, slots - items.length)) as _}
    <i aria-hidden="true"></i>
  {/each}
</div>

<style>
  [role=group] { display:flex; flex-wrap:wrap; gap:6px; align-items:center; padding:var(--inventory-padding-block,4px) 12px }
  small { padding:0 4px; letter-spacing:1px }
  @media(max-width:700px) {
    [role=group] { padding:var(--inventory-padding-block,4px) 6px; gap:4px }
    small { width:100% }
    .icon,i { max-width:36px; max-height:36px }
  }
  .slot { position:relative }
  .icons-only { padding:0 }
  .icons-only .icon { max-width:none; max-height:none; background:transparent; border:0; padding:0 }
  .icon,i { width:42px; height:42px; border:1px solid #65507e; border-radius:7px; background:#302741cc; display:grid; place-content:center }
  i { background:#100f20cc; border-style:dashed; border-color:#423855 }
  .icon:enabled:is(:hover,:focus-visible,:active) { border-color:#ffd276; transform:none; filter:none }
  .popover {
    position:fixed; inset:auto; margin:0; width:min(310px, 100vw - 24px);
    text-align:center; overscroll-behavior:contain; overflow:auto;
  }
  .popover > .discard { display:block; margin:8px auto 0; padding:5px 10px }
  .popover .discard { color:#efa19f; border-color:#8c565f }
  .popover .discard:enabled:is(:hover,:focus-visible) { background:#39212d; border-color:#d98a90 }
  strong { display:block; color:#ffd276; margin-bottom:4px; font-size:16px }
</style>
