<script lang="ts">
  import type { Entry } from '../stores/saves'
  import { modifierStacks } from '../engine/modifiers'
  import GoldIcon from './GoldIcon.svelte'
  import PixelSprite from './PixelSprite.svelte'
  import RecordItem from './RecordItem.svelte'
  let { run }: { run: Pick<Entry, 'results' | 'usedItems' | 'interludes' | 'discardedItems'> } = $props()
</script>

<section class="results">
  {#each run.results as result, i}
    {@const interlude = run.interludes?.[i + 1]}
    <details>
      <summary>Stage {i + 1} · {result.game} — {result.score} pts</summary>
      <small>Attempt {result.attempts}</small>
      {#each modifierStacks(result.modifiers) as stack}
        <p><span class="recap-label">{stack.first.kind}{stack.count > 1 ? ' x' + stack.count : ''}</span> · {stack.name}
        </p>
      {/each}
      {#each result.outcomes as outcome}
        <p><span class="outcome-mark" class:passed={outcome.passed} role="img" aria-label={outcome.passed ? 'Completed' : 'Failed'}>{outcome.passed ? '✓' : '✕'}</span>
          <span class="recap-label">{outcome.objective.difficulty}</span> · {outcome.objective.description}
          {#if outcome.milestone !== undefined && outcome.objective.category === 'primary' && outcome.objective.placements}
            · Placement {outcome.objective.placements[outcome.milestone - 1]?.label}
          {:else if outcome.milestone !== undefined && outcome.objective.category === 'primary' && outcome.objective.matchResults}
            · {outcome.objective.matchResults[outcome.milestone - 1]?.label}
          {:else if outcome.milestone !== undefined && outcome.objective.category === 'secondary' && outcome.objective.kind === 'stretch'}
            · Milestone {outcome.objective.thresholds[outcome.milestone - 1]}
          {/if}
          {#if outcome.objective.category === 'primary'}
            {outcome.objective.blessing ? ' · ' + outcome.objective.blessing : ''}
            {outcome.objective.curse ? ' · ' + outcome.objective.curse : ''}
          {/if}
          (+{outcome.earned})</p>
        {#each outcome.bonuses as bonus}
          <p class="objective-bonus"><RecordItem name={bonus.name} /> {bonus.label}</p>
        {/each}
      {/each}
      {#each run.usedItems.filter(use => use.stage === i + 1) as use}
        <p>Attempt {use.attempt} · Used <RecordItem name={use.name} /></p>
      {/each}
      {#each run.discardedItems?.filter(discard => discard.stage + (discard.phase === 'stage' ? 0 : 1) === i + 1) ?? [] as discard}
        <p>Discarded <RecordItem name={discard.name} /></p>
      {/each}
      {#each result.stageBonuses as bonus}
        <p><RecordItem name={bonus.name} /> +{bonus.percent}% stage score</p>
      {/each}
    </details>
    {#if interlude?.chest || interlude?.shop}
      <details>
        <summary>After Stage {i + 1} · Rewards &amp; Purchases</summary>
        <div class="interlude">
          {#if interlude.chest}
            <section class="interlude-panel" aria-label="Chest Rewards after stage {i + 1}">
              <h3>Chest Rewards</h3>
              <p>+{interlude.chest.gold} <GoldIcon />
                {#if interlude.chest.relic} · <RecordItem name={interlude.chest.relic} />{/if}
                {#if interlude.chest.consumable} · <RecordItem name={interlude.chest.consumable} />{/if}
                {#each interlude.chest.modifiers as modifier}
                  <span class="chest-modifier"><span aria-hidden="true">·</span>
                    <PixelSprite path={'icons/' + modifier.kind + '.png'} />
                    {modifier.kind === 'blessing' ? 'Blessing' : 'Curse'}
                  </span>
                {/each}
              </p>
            </section>
          {/if}
          {#if interlude.shop}
            <section class="interlude-panel" aria-label="Shop after stage {i + 1}">
              <h3>Shop</h3>
              {#each interlude.shop.purchases as purchase}
                <p><RecordItem name={purchase.name} /> · {purchase.gold} <GoldIcon /></p>
              {:else}
                <p>No purchases recorded</p>
              {/each}
              <p>{interlude.shop.rerolls} {interlude.shop.rerolls === 1 ? 'reroll' : 'rerolls'} used</p>
            </section>
          {/if}
        </div>
      </details>
    {/if}
  {/each}
</section>

<style>
  .recap-label { text-transform:capitalize }
  .objective-bonus { margin:4px 0 4px 1.5em; color:#e0c8ff; font-size:14px }
  .outcome-mark { display:inline-block; min-width:1.25em; color:#ff998b; font-size:1.15em; font-weight:900; text-align:center }
  .outcome-mark.passed { color:#78e4ba }
  .interlude { display:grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap:8px }
  .interlude-panel { display:block; padding:10px 14px; border-left:2px solid #64527b; background:#211b30cc }
  h3 { margin:0 0 4px; font-size:15px; color:#ffd276 }
  .interlude-panel p { margin:3px 0; font-size:14px }
  .chest-modifier { display:inline-flex; align-items:center; gap:4px; vertical-align:middle }
</style>
