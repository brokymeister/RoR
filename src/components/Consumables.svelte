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
    const trigger = panel.previousElementSibling!
    function position() {
      if (!panel.matches(':popover-open')) return
      const rect = trigger.getBoundingClientRect()
      const width = document.documentElement.clientWidth
      const height = document.documentElement.clientHeight
      const left = rect.left + (rect.width - panel.offsetWidth) / 2
      const above = rect.top - 18
      const below = height - rect.bottom - 18
      const flip = below < panel.scrollHeight + 2 && above > below
      panel.style.maxHeight = Math.max(150, flip ? above : below) + 'px'
      const top = flip ? rect.top - panel.offsetHeight - 6 : rect.bottom + 6
      panel.style.left = Math.max(12, Math.min(left, width - panel.offsetWidth - 12)) + 'px'
      panel.style.top = Math.max(12, Math.min(top, height - panel.offsetHeight - 12)) + 'px'
      panel.style.transformOrigin = flip ? 'bottom' : 'top'
    }
    const observer = new ResizeObserver(position)
    observer.observe(panel)
    observer.observe(trigger)
    window.addEventListener('scroll', position)
    window.addEventListener('resize', position)
    return { destroy() {
      observer.disconnect()
      window.removeEventListener('scroll', position)
      window.removeEventListener('resize', position)
    } }
  }
  const remoteControl = $derived(run.wallet.relics.find(item => item.name === 'Remote Control'))
  const allEasy = $derived([stage.primary, ...stage.secondary].every(objective => objective.difficulty === 'easy'))

  function displayed(objective: Objective) {
    return objective.category === 'primary' ? presentedPrimary({ ...stage, primary: objective }) : objective
  }

  function spend(slot: number, target = '', choice = '', warning?: string) {
    const name = run.wallet.inventory[slot]?.name
    const objectives = [stage.primary, ...stage.secondary]
    if (name === 'Broken Compass') {
      const bonuses = [...new Set(objectives.flatMap(temporaryObjectiveBonuses))]
      warning = [
        bonuses.length ? `Rerolling removes temporary objective bonuses from ${bonuses.join(', ')}.` : '',
        stage.secondary.length > 2 ? 'Extra objectives will be lost.' : '',
      ].filter(Boolean).join('\n')
    } else if (name === 'Primary Scroll' || name === 'Secondary Scroll' || name === 'Wildcard') {
      const objective = objectives.find(o => o.id === target)
      if (objective) warning = replacementWarning(objective)
    }
    if (warning && !window.confirm(warning)) return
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
  {#if remoteControl && run.remoteRerollUsed}
    <div class="used-remote"><ItemIcon item={remoteControl} size={28} /> Remote Control · Used this stage</div>
  {:else if remoteControl}
    <details>
      <summary><ItemIcon item={remoteControl} size={28} /> Remote Control · Free objective reroll</summary>
      <div class="objective-reroll-choices">
        {#each remoteRerollTargets(run, stage) as objective (objective.id)}
          {@const target = displayed(objective)}
          {@const warning = replacementWarning(target)}
          {#if warning}<p>{warning}</p>{/if}
          <button onclick={() => useRemoteReroll(run, objective.id)}>{target.description}</button>
        {:else}
          <p>No eligible objectives.</p>
        {/each}
      </div>
    </details>
  {/if}
  {#if run.wallet.inventory.length}
    <div class="item-list">
      {#each run.wallet.inventory as item, slot}
        {@const panelId = id + '-item-' + slot}
        {#key item.name}
          <div class="item-card">
            <div class="item-name"><ItemIcon {item} size={32} /> {item.name}</div>
            <button class="use" popovertarget={panelId} aria-label={'Use ' + item.name}>Use</button>
            <div class="item-panel" id={panelId} popover="auto" use:anchorPanel
              onbeforetoggle={event => { if (event.newState === 'open') openPanel = event.currentTarget }}>
              <div class="panel-heading">
                <p class="item-description"><ItemDescription description={item.description} /></p>
                <button class="close" popovertarget={panelId} popovertargetaction="hide" aria-label="Close">×</button>
              </div>
              {@render actions(item, slot)}
            </div>
          </div>
        {/key}
      {/each}
    </div>
  {/if}
</section>

{#snippet actions(item: Item, slot: number)}
  {@const menu = modifierMenu(run, item.name)}
  {@const wildcard = item.name === 'Wildcard' ? wildcardChoices(run, stage, slot) : undefined}
  {@const targets = [stage.primary, ...stage.secondary].map(target => ({
    target: displayed(target), options: objectiveChoices(stage, item.name, target.id).map(displayed)
  })).filter(row => row.options.length)}
  {#if menu}
    <div class:objective-reroll-choices={item.name === 'Unstable Scroll'}>
      {#each menu.actions as action}
        <button onclick={() => spend(slot, action.target, '', action.note)}>{action.target ? action.label : 'Use'}</button>
      {:else}
        <button disabled>{menu.reason}</button>
      {/each}
    </div>
  {:else if item.name === 'Retry Ticket' || item.name === 'Mystery Box' || item.name === 'Broken Compass'}
    <button onclick={() => spend(slot)}>Use</button>
  {:else if item.name === 'Bounty Contract'}
    {@const available = unusedObjectives(stage, 'secondary').length > 0}
    <button disabled={!available} onclick={() => spend(slot)}>
      {available ? 'Use' : 'No unused secondary objectives'}
    </button>
  {:else if wildcard}
    <div class="objective-reroll-choices">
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
  .item-heading,.item-name,.panel-heading { display:flex; align-items:center; gap:8px }
  .item-heading { flex-wrap:wrap }
  .item-heading span { color:#ffd276; font-size:14px }
  .item-list { display:grid; gap:10px; grid-template-columns:repeat(auto-fill,minmax(min(100%,216px),1fr)) }
  .item-card { display:flex; flex-direction:column; gap:8px; padding:12px; border:1px solid #64527b; border-radius:10px; background:linear-gradient(145deg,#302942,#19172b) }
  .item-name { justify-content:center; text-align:center; font-weight:700; line-height:1.2 }
  .item-description { margin:6px 0 10px; color:#ded5eb }
  button.use { align-self:center; margin:auto 0 0; padding:7px 20px; text-align:center; font-weight:700; color:#ffda86; border-color:#997544; background:#352b30 }
  button.use:hover { background:#514032 }
  .item-panel { position:fixed; inset:auto; margin:0; width:min(380px,100vw - 24px); padding:12px; overflow:auto;
    overscroll-behavior:contain; background:#19162c; color:#fff6df; border:1px solid #aa8bd2; border-radius:10px;
    box-shadow:0 10px 32px #080615aa; font-size:14px }
  .item-panel:popover-open { animation:open-panel .14s ease-out }
  @keyframes open-panel { from { opacity:0; transform:scale(.96) } }
  .panel-heading { justify-content:space-between; align-items:flex-start; color:#ffd276 }
  .panel-heading .close { flex:none }
  button.close { margin:0; padding:0; width:30px; text-align:center; font-size:20px; border-color:#64527b }
  .item-panel button:not(.close) { width:100%; margin:8px 0 0; text-transform:none }
  .used-remote { font-weight:700 }
  p:empty { display:none }
  button { display:block; margin:10px 0; padding:10px 14px; border:1px solid #cfb6ff; border-radius:8px; text-align:left }
  button:enabled:hover { background:#403953 }
</style>
