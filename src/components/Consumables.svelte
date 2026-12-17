<script lang="ts">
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

{#snippet replacementWarning(objective: Objective, item?: string)}
  {@const bonuses = temporaryObjectiveBonuses(objective)}
  {#if bonuses.length && item !== 'Transmutation Stone' && item !== 'Dice' && item !== 'Golden Dice'}
    <p>Replacing “{objective.description}” removes its temporary bonuses from {bonuses.join(' and ')}.</p>
  {/if}
{/snippet}

<section aria-label="Items">
  <p aria-live="polite">{message}</p>
  {#if run.guaranteedBlessing}<strong>Next chest · Blessing guaranteed</strong>{/if}
  {#if remoteControl && run.remoteRerollUsed}
    <div class="used-remote"><ItemIcon item={remoteControl} size={28} /> Remote Control · Used this stage</div>
  {:else if remoteControl}
    <details>
      <summary><ItemIcon item={remoteControl} size={28} /> Remote Control · Free objective reroll</summary>
      <div class="objective-reroll-choices">
        {#each remoteRerollTargets(run, stage) as objective (objective.id)}
          {@const target = displayed(objective)}
          {@render replacementWarning(target)}
          <button onclick={() => useRemoteReroll(run, objective.id)}>{target.description}</button>
        {:else}
          <p>No eligible objectives.</p>
        {/each}
      </div>
    </details>
  {/if}
  {#if run.wallet.inventory.length}
    <details class="item-list">
      <summary>Items · {run.wallet.inventory.length}/{capacity(run.wallet)}</summary>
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
              <div class:objective-reroll-choices={item.name === 'Unstable Scroll'}>
                {#each menu.actions as action}
                  {#if action.note}<p>{action.note}</p>{/if}
                  <button onclick={() => spend(slot, action.target)}>{action.label}</button>
                {:else}
                  <button disabled>{menu.reason}</button>
                {/each}
              </div>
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
              {@const sameGame = run.selectedGames.length === 1}
              {@const bonuses = [...new Set([stage.primary, ...stage.secondary].flatMap(temporaryObjectiveBonuses))]}
              <p>{sameGame ? 'Rerolls objectives and active modifiers for this game.' : 'Changes the game and rerolls its objectives and active modifiers.'} Clears all marks.</p>
              {#if bonuses.length}
                <p>Rerolling removes temporary objective bonuses from {bonuses.join(', ')}.</p>
              {/if}
              {#if stage.secondary.length > 2}
                <p>Extra objectives will be lost.</p>
              {/if}
              <button onclick={() => spend(slot)}>Use Compass</button>
            {:else if wildcard}
              {@const target = [presentedPrimary(stage), ...stage.secondary].find(o => o.id === wildcard.targetId)}
              <p>Replace “{target?.description}” with one of these {target?.difficulty} objectives.</p>
              {#if target}{@render replacementWarning(displayed(target))}{/if}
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
                  {@render replacementWarning(target, item.name)}
                  {#if item.name === 'Wildcard'}
                    <button onclick={() => rollWildcard(run, slot, target.id)}>Roll replacements · {target.description}</button>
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
          </details>
        {/key}
      {/each}
    </details>
  {:else}
    <div class="empty-items">Items · 0/{capacity(run.wallet)}</div>
  {/if}
</section>

<style>
  section { margin-bottom:20px }
  .item-list > details + details { margin-top:8px }
  .empty-items { padding:18px; border:1px solid #493e61; background:linear-gradient(135deg,#242139,#171729); border-radius:8px; font-weight:700 }
  @media(max-width:650px) { .empty-items { padding:12px } }
  .used-remote { font-weight:700 }
  p:empty { display:none }
  button { display:block; margin:10px 0; padding:10px 14px; border:1px solid #cfb6ff; border-radius:8px; text-align:left }
  button:enabled:hover { background:#403953 }
</style>
