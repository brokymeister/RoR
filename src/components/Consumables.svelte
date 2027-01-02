<script lang="ts">
  import type { Item } from '../data/items'
  import type { Snippet } from 'svelte'
  import { objectiveChoices, remoteRerollTargets, usableAnytime, useItem, wildcardChoices } from '../engine/objectives'
  import type { Run } from '../engine/run'
  import type { Stage } from '../types/run'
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
  const blocked = $derived((!!menu && !menu.actions.length) ||
    (item.name === 'Double Tag' && !unusedObjectives(stage, 'secondary').length))

  const objectives = $derived([stage.primary, ...stage.secondary])

  const targets = $derived(chip || menu || instant || wildcard ? []
    : objectives.filter(target => objectiveChoices(stage, item.name, target.id).length > 0))
  const unavailable = $derived.by(() => {
    if (chip) {
      if (run.remoteRerollUsed) return 'Used this stage'
      return remoteRerollTargets(run, stage).length ? '' : 'No eligible objectives'
    }
    if (menu) return menu.actions.length ? '' : menu.reason
    if (instant || wildcard || targets.length) return ''
    return 'No eligible objectives'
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

</script>

{#if unavailable}<p class="item-warning">{unavailable}</p>{/if}
<div class="actions">
  <button class="neutral-button" disabled={blocked || !!unavailable} aria-label={'Use ' + item.name} onclick={start}>Use</button>
  {@render discardButton()}
</div>

<style>
  .actions { display:grid; grid-auto-flow:column; grid-auto-columns:1fr; width:fit-content; gap:10px; margin:8px auto 0 }
  .actions :global(button) { padding:5px 10px }
  .item-warning { margin:8px 0 0; color:#ffd276; font-size:13px }
</style>
