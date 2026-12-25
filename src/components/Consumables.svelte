<script lang="ts">
  import type { Item } from '../data/items'
  import ItemDescription from './ItemDescription.svelte'
  import ItemIcon from './ItemIcon.svelte'
  import { objectiveChoices, remoteRerollTargets, useRemoteReroll, rollWildcard, temporaryObjectiveBonuses, useItem, wildcardChoices } from '../engine/objectives'
  import { capacity } from '../engine/relics'
  import { points, type Run } from '../engine/run'
  import type { Objective, Stage } from '../types/run'
  import { presentedPrimary } from '../engine/blessings'
  import { modifierMenu } from '../engine/modifiers'
  import { unusedObjectives } from '../engine/generation'

  let { run = $bindable(), stage }: { run: Run; stage: Stage } = $props()
  let message = $state('')
  const id = $props.id()
  let openPanel: HTMLElement | undefined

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
      if (event.pointerType === 'mouse' && !card.matches(':has(:focus-visible)')) panel.hidePopover()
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
      let widest = width - 24
      let narrowest = Math.min(Math.ceil(rect.width + 24), widest)
      // Measure without a scrollbar so it doesn't change the line wrapping.
      panel.style.maxHeight = 'none'
      panel.style.width = narrowest + 'px'
      if (panel.offsetHeight > available) {
        while (narrowest < widest) {
          const mid = Math.floor((narrowest + widest) / 2)
          panel.style.width = mid + 'px'
          if (panel.offsetHeight > available) narrowest = mid + 1
          else widest = mid
        }
        panel.style.width = narrowest + 'px'
      }
      const left = rect.left + (rect.width - panel.offsetWidth) / 2
      const flip = below < panel.offsetHeight && above > below
      panel.style.maxHeight = available + 'px'
      // Keep the panel touching the card so the pointer can reach its actions.
      const top = flip ? rect.top - panel.offsetHeight : rect.bottom
      panel.style.left = Math.max(12, Math.min(left, width - panel.offsetWidth - 12)) + 'px'
      panel.style.top = Math.max(12, Math.min(top, height - panel.offsetHeight - 12)) + 'px'
    }
    const observer = new ResizeObserver(position)
    const content = new MutationObserver(position)
    content.observe(panel, { childList: true, characterData: true, subtree: true })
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
      content.disconnect()
      card.removeEventListener('pointerenter', enter)
      card.removeEventListener('pointerleave', leave)
      trigger.removeEventListener('focus', focus)
      card.removeEventListener('focusout', blur)
      window.removeEventListener('scroll', position)
      window.removeEventListener('resize', position)
    } }
  }
  const remoteControl = $derived(run.wallet.relics.find(item => item.name === 'Remote Control'))
  const cards = $derived(remoteControl ? [remoteControl, ...run.wallet.inventory] : run.wallet.inventory)
  const allEasy = $derived([stage.primary, ...stage.secondary].every(objective => objective.difficulty === 'easy'))

  function displayed(objective: Objective) {
    return objective.category === 'primary' ? presentedPrimary({ ...stage, primary: objective }) : objective
  }

  const objectives = $derived([stage.primary, ...stage.secondary])
  const compassBonuses = $derived([...new Set(objectives.flatMap(temporaryObjectiveBonuses))])

  function spend(slot: number, target = '', choice = '') {
    const name = run.wallet.inventory[slot]?.name
    if (useItem(run, slot, target, choice)) {
      openPanel?.hidePopover()
      message = name === 'Mystery Box' ? 'Found ' + run.wallet.inventory[slot]?.name + '!' : name + ' used.'
    }
  }
  function replacementWarning(objective: Objective) {
    const bonuses = temporaryObjectiveBonuses(objective)
    if (bonuses.length) return `Replacing “${objective.description}” removes its temporary bonuses from ${bonuses.join(' and ')}.`
  }
</script>

<section aria-label="Items">
  {#if run.wallet.inventory.length}
    <div class="item-heading">
      <strong>Items {run.wallet.inventory.length}/{capacity(run.wallet)}</strong>
      <span aria-live="polite">{message}</span>
    </div>
  {/if}
  {#if run.guaranteedBlessing}<strong>Next chest · Blessing guaranteed</strong>{/if}
  {#if cards.length}
    <div class="item-list">
      {#each cards as item, slot}
        {@const panelId = id + '-item-' + slot}
        {@const used = item === remoteControl && run.remoteRerollUsed}
        {#key item.name}
          <div class="item-card">
            <button class="item-name" class:used popovertarget={panelId} popovertargetaction="show"
              aria-label={used ? 'Remote Control used this stage' : 'Use ' + item.name}>
              <ItemIcon {item} size={32} /> {item.name}{used ? ' · Used' : ''}
            </button>
            <div class="item-panel" id={panelId} popover="auto" use:anchorPanel
              onbeforetoggle={event => { if (event.newState === 'open') openPanel = event.currentTarget }}>
              <p class="item-description"><ItemDescription description={item.description} /></p>
              {#if item === remoteControl}
                {@render remoteActions()}
              {:else}
                {@render actions(item, remoteControl ? slot - 1 : slot)}
              {/if}
            </div>
          </div>
        {/key}
      {/each}
    </div>
  {/if}
</section>

{#snippet remoteActions()}
  {#if run.remoteRerollUsed}
    <button disabled>Used this stage</button>
  {:else}
    <div class="objective-reroll-choices">
      {#each remoteRerollTargets(run, stage) as objective (objective.id)}
        {@const target = displayed(objective)}
        {@const warning = replacementWarning(target)}
        {#if warning}<p class="item-warning">{warning}</p>{/if}
        <button onclick={() => {
          if (useRemoteReroll(run, objective.id)) openPanel?.hidePopover()
        }}>{target.description}</button>
      {:else}
        <button disabled>No eligible objectives</button>
      {/each}
    </div>
  {/if}
{/snippet}

{#snippet actions(item: Item, slot: number)}
  {@const menu = modifierMenu(run, item.name)}
  {@const wildcard = item.name === 'Wildcard' ? wildcardChoices(run, stage, slot) : undefined}
  {@const targets = objectives.map(target => ({
    target: displayed(target), options: objectiveChoices(stage, item.name, target.id).map(displayed)
  })).filter(row => row.options.length)}
  {#if menu}
    <div class:objective-reroll-choices={item.name === 'Unstable Scroll'}>
      {#each menu.actions as action}
        {#if action.note}<p class="item-warning">{action.note}</p>{/if}
        <button onclick={() => spend(slot, action.target)}>{action.target ? action.label : 'Use'}</button>
      {:else}
        <button disabled>{menu.reason}</button>
      {/each}
    </div>
  {:else if item.name === 'Retry Ticket' || item.name === 'Mystery Box' || item.name === 'Broken Compass'}
    {#if item.name === 'Broken Compass'}
      {#if compassBonuses.length}<p class="item-warning">Rerolling removes temporary objective bonuses from {compassBonuses.join(', ')}.</p>{/if}
      {#if stage.secondary.length > 2}<p class="item-warning">Extra objectives will be lost.</p>{/if}
    {/if}
    <button onclick={() => spend(slot)}>Use</button>
  {:else if item.name === 'Bounty Contract'}
    {@const available = unusedObjectives(stage, 'secondary').length > 0}
    <button disabled={!available} onclick={() => spend(slot)}>
      {available ? 'Use' : 'No unused secondary objectives'}
    </button>
  {:else if wildcard}
    {@const selected = objectives.find(o => o.id === wildcard.targetId)}
    {@const warning = selected && replacementWarning(displayed(selected))}
    <div class="objective-reroll-choices">
      {#if warning}<p class="item-warning">{warning}</p>{/if}
      {#each wildcard.options as option (option.id)}
        <button onclick={() => spend(slot, wildcard.targetId, option.id)}>{displayed(option).description} · {points(option, run.wallet)} pts</button>
      {/each}
    </div>
  {:else if !targets.length}
    <button disabled>{item.name === 'Transmutation Stone' && allEasy
        ? 'All objectives are already Easy' : 'No eligible objectives'}</button>
  {:else}
    <div class:objective-reroll-choices={item.name !== 'Dice' && item.name !== 'Golden Dice'}>
      {#each targets as { target, options }}
        {#if item.name === 'Primary Scroll' || item.name === 'Secondary Scroll' || item.name === 'Wildcard'}
          {@const warning = replacementWarning(target)}
          {#if warning}<p class="item-warning">{warning}</p>{/if}
        {/if}
        {#if item.name === 'Wildcard'}
          <button onclick={() => rollWildcard(run, slot, target.id)}>{target.description}</button>
        {:else if item.name === 'Dice' || item.name === 'Golden Dice'}
          <button onclick={() => spend(slot, target.id)}>{target.description} · {points(target, run.wallet)} → {points(options[0]!, run.wallet)} pts</button>
        {:else if item.name === 'Transmutation Stone'}
          <button onclick={() => spend(slot, target.id)}>{target.description} → Random {options[0]?.difficulty} objective · Keep {points(target, run.wallet)} pts</button>
        {:else}
          <button onclick={() => spend(slot, target.id)}>{target.description}</button>
        {/if}
      {/each}
    </div>
  {/if}
{/snippet}

<style>
  section { margin-bottom:8px }
  .item-heading,.item-name { display:flex; align-items:center; gap:8px }
  .item-heading { flex-wrap:wrap }
  .item-heading span { color:#ffd276; font-size:14px }
  .item-list { display:grid; gap:10px; grid-template-columns:repeat(auto-fill,minmax(min(100%,216px),1fr)) }
  .item-card { display:grid }
  .item-name { margin:0; padding:12px; border:1px solid #64527b; border-radius:10px; background:linear-gradient(145deg,#302942cc,#19172bcc);
    justify-content:center; text-align:center; font-weight:700; line-height:1.2; text-transform:none }
  .item-name:enabled:is(:hover,:focus-visible,:active), .item-card:has(:popover-open) .item-name {
    border-color:#ffd276; transform:none; filter:none }
  .item-warning { margin:8px 0 0; color:#ffd276; font-size:13px }
  .item-description { margin:0; }
  .item-panel { position:fixed; inset:auto; margin:0; width:min(260px,90vw); padding:12px; overflow:auto;
    overscroll-behavior:contain; background:#151324; color:#fff6df; border:1px solid #9576bc; border-radius:8px;
    box-shadow:0 8px 24px #090815aa; font-size:14px; text-align:center }
  .item-panel .objective-reroll-choices { margin-inline:auto }
  .item-panel button { max-width:100%; margin:8px auto 0; padding:5px 10px; text-align:center; text-transform:none; overflow-wrap:anywhere }
  .item-name.used { color:#bdb7d1 }
  p:empty { display:none }
  button { display:block; margin:10px 0; padding:10px 14px; border:1px solid #cfb6ff; border-radius:8px; text-align:left }
  button:enabled:hover { background:#403953cc }
</style>
