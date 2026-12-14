<script lang="ts">
  import type { Entry } from '../stores/saves'
  import { objectiveBoostBonuses } from '../engine/run'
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
      {#each result.modifiers as modifier}
        <p><span class="recap-label">{modifier.kind}</span> · {modifier.name}
        </p>
      {/each}
      {#if result.outcomes.some(o => o.objective.category === 'primary' && !o.passed)}
        <p>Primary failed. Completed secondaries earned no points.</p>
      {/if}
      {#each result.outcomes as outcome}
        <p><span class="outcome-mark" class:passed={outcome.passed} role="img" aria-label={outcome.passed ? 'Completed' : 'Failed'}>{outcome.passed ? '✓' : '✕'}</span>
          <span class="recap-label">{outcome.objective.difficulty}</span> · {outcome.objective.description}
          {#each objectiveBoostBonuses(outcome.objective) as bonus} · {bonus.label}{/each}
          {#if outcome.milestone !== undefined && outcome.objective.category === 'secondary' && outcome.objective.kind === 'stretch'}
            · Milestone {outcome.objective.thresholds[outcome.milestone - 1]}
          {/if}
          (+{outcome.earned})</p>
      {/each}
      {#each run.usedItems.filter(use => use.stage === i + 1) as use}
        <p>Attempt {use.attempt} · Used <RecordItem name={use.name} /></p>
      {/each}
      {#each run.discardedItems?.filter(discard => discard.stage + (discard.phase === 'stage' ? 0 : 1) === i + 1) ?? [] as discard}
        <p>Discarded <RecordItem name={discard.name} /></p>
      {/each}
      {#if result.stageBonus}<p>Stage relic bonus · +{result.stageBonus}%</p>{/if}
    </details>
    {#if interlude?.chest || interlude?.shop}
      <details>
        <summary>After stage {i + 1} · Chest and shop</summary>
        <div class="interlude">
          {#if interlude.chest}
            <section class="interlude-panel" aria-label="Chest rewards after stage {i + 1}">
              <h3>Chest rewards</h3>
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
  .outcome-mark { display:inline-block; min-width:1.25em; color:#ff998b; font-size:1.15em; font-weight:900; text-align:center }
  .outcome-mark.passed { color:#78e4ba }
  .interlude { display:grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap:8px }
  .interlude-panel { display:block; padding:10px 14px; border-left:2px solid #64527b; background:#211b30 }
  h3 { margin:0 0 4px; font-size:15px; color:#ffd276 }
  .interlude-panel p { margin:3px 0; font-size:14px }
  .chest-modifier { display:inline-flex; align-items:center; gap:4px; vertical-align:middle }
</style>
