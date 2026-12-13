<script lang="ts">
  import type { Entry } from '../stores/saves'
  let { run }: { run: Pick<Entry, 'results' | 'usedItems'> } = $props()
</script>

<section class="results">
  {#each run.results as result, i}
    <details>
      <summary>Stage {i + 1} · {result.game} — {result.score} pts</summary>
      <small>Attempt {result.attempts}</small>
      {#each result.modifiers as modifier}
        <p><span class="recap-label">{modifier.kind}</span> · {modifier.name}
          {#if modifier.kind === 'curse'}(+{result.cursePoints ? modifier.points : 0} pts){/if}
        </p>
      {/each}
      {#if result.outcomes.some(o => o.objective.category === 'primary' && !o.passed)}
        <p>Primary failed. Completed secondaries earned no points.</p>
      {/if}
      {#each result.outcomes as outcome}
        <p>{outcome.passed ? '✓' : '✕'} <span class="recap-label">{outcome.objective.difficulty}</span> · {outcome.objective.description} {outcome.objective.boost ?? ''}
          {#if outcome.milestone !== undefined && outcome.objective.category === 'secondary' && outcome.objective.kind === 'stretch'}
            · Milestone {outcome.objective.thresholds[outcome.milestone - 1]}
          {/if}
          (+{outcome.earned})</p>
      {/each}
      {#each run.usedItems.filter(use => use.stage === i + 1) as use}
        <p>Attempt {use.attempt} · Used {use.name}</p>
      {/each}
      {#if result.stageBonus}<p>Stage relic bonus · +{result.stageBonus}%</p>{/if}
    </details>
  {/each}
</section>

<style>
  .recap-label { text-transform:capitalize }
</style>
