<script lang="ts">
  import type { Item } from '../data/items'
  import type { Snippet } from 'svelte'
  import { objectiveChoices, remoteRerollTargets, temporaryObjectiveBonuses, usableAnytime, useItem, wildcardChoices } from '../engine/objectives'
  import type { Run } from '../engine/run'
  import type { Objective, Stage } from '../types/run'
  import { presentedPrimary } from '../engine/blessings'
  import { modifierMenu } from '../engine/modifiers'
  import { unusedObjectives } from '../engine/generation'

  let { run, stage, item, slot, close, selectTarget, discardButton }: {
    run: Run; stage: Stage; item: Item; slot: number; close: () => void; selectTarget: () => void; discardButton: Snippet
  } = $props()
  const chip = $derived(item.name === 'Gambling Chip')
  const menu = $derived(modifierMenu(run, item.name))
  const wildcard = $derived(item.name === 'Arcana Pack' ? wildcardChoices(run, stage, slot) : undefined)
  const instant = $derived(usableAnytime(item.name) || ['Chorus Fruit', 'Double Tag'].includes(item.name)
    || menu?.actions[0]?.target === '')
  const allEasy = $derived([stage.primary, ...stage.secondary].every(objective => objective.difficulty === 'easy'))

  function displayed(objective: Objective) {
    return objective.category === 'primary' ? presentedPrimary({ ...stage, primary: objective }) : objective
  }

  const objectives = $derived([stage.primary, ...stage.secondary])
  const compassBonuses = $derived([...new Set(objectives.flatMap(temporaryObjectiveBonuses))])

  const targets = $derived(chip || menu || instant || wildcard ? []
    : objectives.filter(target => objectiveChoices(stage, item.name, target.id).length > 0))
  const unavailable = $derived.by(() => {
    if (chip) {
      if (run.remoteRerollUsed) return 'Used this stage'
      return remoteRerollTargets(run, stage).length ? '' : 'No eligible objectives'
    }
    if (menu) return menu.actions.length ? '' : menu.reason
    if (item.name === 'Double Tag' && !unusedObjectives(stage, 'secondary').length) return 'No unused secondary objectives'
    if (instant || wildcard || targets.length) return ''
    return item.name === 'Staircase' && allEasy ? 'All objectives are already Easy' : 'No eligible objectives'
  })

  function spend(target = '') {
    if (useItem(run, slot, target)) close()
  }

  function start() {
    if (instant) spend()
    else if (item.name === 'Primary Scroll' && targets[0]) spend(targets[0].id)
    else {
      close()
      selectTarget()
    }
  }

  function replacementWarning(objective: Objective) {
    const bonuses = temporaryObjectiveBonuses(objective)
    if (bonuses.length) return `Replacing “${objective.description}” removes its temporary bonuses from ${bonuses.join(' and ')}.`
  }
</script>

{#if item.name === 'Chorus Fruit'}
  {#if compassBonuses.length}<p class="item-warning">Rerolling removes temporary objective bonuses from {compassBonuses.join(', ')}.</p>{/if}
  {#if stage.secondary.length > 2}<p class="item-warning">Extra objectives will be lost.</p>{/if}
{:else if item.name === 'Primary Scroll' && targets[0]}
  {@const warning = replacementWarning(displayed(targets[0]))}
  {#if warning}<p class="item-warning">{warning}</p>{/if}
{/if}
{#if unavailable}<p class="item-warning">{unavailable}</p>{/if}
<div class="actions">
  <button class="use" disabled={!!unavailable} aria-label={'Use ' + item.name} onclick={start}>Use</button>
  {@render discardButton()}
</div>

<style>
  .actions { display:flex; justify-content:center; gap:10px; margin-top:8px }
  .actions :global(button) { margin:0; padding:5px 10px; min-width:74px; font:inherit }
  .item-warning { margin:8px 0 0; color:#ffd276; font-size:13px }
</style>
