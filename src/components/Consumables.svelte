<script lang="ts">
  import ItemDescription from './ItemDescription.svelte'
  import ItemIcon from './ItemIcon.svelte'
  import { canSwap, objectiveChoices, remoteRerollTargets, useRemoteReroll, rollWildcard, useItem, wildcardChoices } from '../engine/objectives'
  import { capacity } from '../engine/relics'
  import { points, type Run } from '../engine/run'
  import type { Objective, Stage } from '../types/run'
  import { presentedPrimary } from '../engine/blessings'
  import { modifierMenu } from '../engine/modifiers'
  import { unusedObjectives } from '../engine/generation'

  let { run = $bindable(), stage }: { run: Run; stage: Stage } = $props()
  let message = $state('')
  const remoteControl = $derived(run.wallet.relics.find(item => item.name === 'Remote Control'))
  const allEasy = $derived([stage.primary, ...stage.secondary].every(objective => objective.difficulty === 'easy'))

  function displayed(objective: Objective) {
    return objective.category === 'primary' ? presentedPrimary({ ...stage, primary: objective }) : objective
  }

  function spend(slot: number, target = '', choice = '') {
    const name = run.wallet.inventory[slot]?.name
    if (useItem(run, slot, target, choice)) {
      message = name === 'Mystery Box' ? 'Found ' + run.wallet.inventory[slot]?.name + '!' : name + ' used.'
    }
  }
</script>

<section aria-label="Items">
  <small>Items · {run.wallet.inventory.length}/{capacity(run.wallet)}</small>
  <p aria-live="polite">{message}</p>
  {#if run.guaranteedBlessing}<strong>Next chest · Blessing guaranteed</strong>{/if}
  {#if remoteControl}
    <details>
      <summary><ItemIcon item={remoteControl} size={28} /> Remote Control · {run.remoteRerollUsed ? 'Used this stage' : 'Free objective reroll'}</summary>
      {#each remoteRerollTargets(run, stage) as objective (objective.id)}
        {@const target = displayed(objective)}
        {#if target.boost}
          <p>Replacing “{target.description}” removes its {target.boost} bonus.</p>
        {/if}
        <button onclick={() => useRemoteReroll(run, objective.id)}>Reroll · {target.description}</button>
      {:else}
        {#if !run.remoteRerollUsed}<p>No eligible objectives.</p>{/if}
      {/each}
    </details>
  {/if}
  {#each run.wallet.inventory as item, slot}
    {@const menu = modifierMenu(run, item.name)}
    {@const wildcard = item.name === 'Wildcard' ? wildcardChoices(run, stage, slot) : undefined}
    {@const targets = [stage.primary, ...stage.secondary].map(target => ({
      target: displayed(target), options: objectiveChoices(stage, item.name, target.id).map(displayed)
    })).filter(row => row.options.length)}
    {#key item.name}
      <details>
        <summary><ItemIcon {item} size={28} /> {item.name}</summary>
        <p><ItemDescription description={item.description} /></p>
        {#if menu}
          {#each menu.actions as action}
            <button onclick={() => spend(slot, action.target)}>{action.label}</button>
          {:else}
            <button disabled>{menu.reason}</button>
          {/each}
        {:else if item.name === 'Retry Ticket'}
          <button onclick={() => spend(slot)}>Add one retry · Spent first, no score bonus</button>
        {:else if item.name === 'Mystery Box'}
          <button onclick={() => spend(slot)}>Open box · Replace this slot</button>
        {:else if item.name === 'Bounty Contract'}
          {@const available = unusedObjectives(stage, 'secondary').length > 0}
          <button disabled={!available} onclick={() => spend(slot)}>
            {available ? 'Add a random secondary · 2× points' : 'No unused secondary objectives'}
          </button>
        {:else if item.name === 'Broken Compass'}
          <p>Replaces this game and clears all marks. Active modifiers change to match the new game.</p>
          {#if stage.secondary.some(o => o.boost) || stage.secondary.length > 2}
            <p>Any extra objectives and score boosts will be lost.</p>
          {/if}
          <button disabled={!canSwap(run)} onclick={() => spend(slot)}>
            {canSwap(run) ? 'Use Compass and swap game' : 'No spare game available'}
          </button>
        {:else if wildcard}
          {@const target = [presentedPrimary(stage), ...stage.secondary].find(o => o.id === wildcard.targetId)}
          <p>Replace “{target?.description}” with one of these {target?.difficulty} objectives.</p>
          {#if target?.boost}<p>The replacement loses its {target.boost} bonus.</p>{/if}
          {#each wildcard.options as option (option.id)}
            <button onclick={() => spend(slot, wildcard.targetId, option.id)}>{displayed(option).description} · {points(option, run.wallet)} pts</button>
          {/each}
        {:else if !targets.length}
          <button disabled>{item.name === 'Dice' || item.name === 'Golden Dice'
            ? 'All secondary objectives already boosted' : item.name === 'Transmutation Stone' && allEasy
              ? 'All objectives are already Easy' : 'No eligible objectives'}</button>
        {:else}
          {#if item.name === 'Dice' || item.name === 'Golden Dice'}
            <p>Choose a secondary without a dice or bounty bonus.</p>
          {/if}
          {#each targets as { target, options }}
            {#if target.boost && item.name !== 'Transmutation Stone'}
              <p>Replacing “{target.description}” removes its {target.boost} bonus.</p>
            {/if}
            {#if item.name === 'Wildcard'}
              <button onclick={() => rollWildcard(run, slot, target.id)}>Roll replacements · {target.description}</button>
            {:else if item.name === 'Dice' || item.name === 'Golden Dice'}
              <button onclick={() => spend(slot, target.id)}>{target.description} · {points(target, run.wallet)} → {points(options[0]!, run.wallet)} pts</button>
            {:else if item.name === 'Transmutation Stone'}
              <button onclick={() => spend(slot, target.id)}>{target.description} → Random {options[0]?.difficulty} objective · Keep {points(target, run.wallet)} pts</button>
            {:else}
              <button onclick={() => spend(slot, target.id)}>Reroll · {target.description}</button>
            {/if}
          {/each}
        {/if}
      </details>
    {/key}
  {/each}
</section>

<style>
  section { margin-bottom:20px }
  p:empty { display:none }
  button { display:block; margin:10px 0; padding:10px 14px; border:1px solid #cfb6ff; border-radius:8px; text-align:left }
  button:enabled:hover { background:#403953 }
</style>
