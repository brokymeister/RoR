<script lang="ts">
  import Breakdown from './Breakdown.svelte'
  import GoldIcon from './GoldIcon.svelte'
  import RecordItem from './RecordItem.svelte'
  import RetryToken from './RetryToken.svelte'
  import { rules } from '../data/ascensions'
  import type { Entry } from '../stores/saves'

  import { perfectRun } from '../engine/statistics'

  let { entry, history = false }: { entry: Entry; history?: boolean } = $props()
  const perfect = $derived(perfectRun(entry))
  const tokensLeft = $derived(entry.retries + entry.ticketRetries)
  const completedObjectives = $derived(entry.results.reduce(
    (count, result) => count + result.outcomes.filter(outcome => outcome.passed).length, 0
  ))
</script>

{#if history}
  {@const when = new Date(entry.finished)}
  <div class="overview">
    <time datetime={when.toISOString()}>{when.toLocaleDateString(undefined, { dateStyle: 'medium' })} · {when.toLocaleTimeString(undefined, { timeStyle: 'short' })}</time>
    <span class="mode">{entry.strippedMode ? 'Stripped' : 'Standard'}</span>
    {#if perfect}<span class="perfect">Perfect Run</span>{/if}
  </div>
  <dl>
    <div><dt>Final Score</dt><dd class="gold">{entry.score.total.toLocaleString()}</dd></div>
    <div><dt>Ascension</dt><dd>{entry.ascension}</dd></div>
    <div><dt>Multiplier</dt><dd>{rules(entry.ascension).scorePercent / 100}×</dd></div>
    <div><dt>Objectives</dt><dd class:perfect>{completedObjectives}/{entry.objectives}</dd></div>
    <div><dt>Retries left</dt><dd>{tokensLeft} <RetryToken /></dd></div>
    <div>
      <dt>Gold left</dt>
      <dd class:gold={!entry.strippedMode}>
        {#if entry.strippedMode}—{:else}{entry.gold} <GoldIcon />{/if}
      </dd>
    </div>
  </dl>
  <div class="inventory">
    <div class="holdings">
      <strong>Relics</strong>
      {#if entry.strippedMode}
        —
      {:else}
        {#each entry.relics as name}<RecordItem {name} iconOnly size={32} />{:else}None{/each}
      {/if}
    </div>
    <div class="holdings items">
      <strong>Items</strong>
      {#if entry.strippedMode}
        —
      {:else if !entry.leftoverItems}
        Not recorded
      {:else}
        {#each entry.leftoverItems as name}<RecordItem {name} iconOnly size={32} />{:else}None{/each}
      {/if}
    </div>
  </div>
  <h3>Stage Breakdown</h3>
  <Breakdown run={entry} compact />
{:else}
<div class="run-recap">
  {#if entry.strippedMode}<p><strong>Stripped mode</strong></p>{/if}
  <p>{entry.results.map(result => result.game).join(' → ')}</p>
  <p>{completedObjectives}/{entry.objectives} objectives completed · {tokensLeft} <span role="img" aria-label="retries"><RetryToken /></span> left{#if !entry.strippedMode}{' · '}{entry.gold} <GoldIcon /> left{/if}</p>
  {#if !entry.strippedMode}
    <p>Relics · {#each entry.relics as name, i}{#if i > 0}{', '}{/if}<RecordItem {name} />{:else}None{/each}</p>
  {/if}
  <p>({entry.score.stages} stage pts + {entry.score.bonus} retry pts) x {rules(entry.ascension).scorePercent / 100} final multiplier = {entry.score.total} pts</p>
  <Breakdown run={entry} />
</div>
{/if}

<style>
  h3 { margin:0; padding-top:12px; border-top:1px solid #403652; font-size:inherit; color:#cfbfdc }
  .overview,.holdings { display:flex; align-items:center; flex-wrap:wrap; gap:8px; color:#cfbfdc }
  time { margin-right:auto }
  .overview span { padding:3px 11px; border-radius:20px; font-size:.87rem; font-weight:600 }
  .overview .mode { background:#392e52; color:#e2ccff }
  .overview .perfect { background:#143b33 }
  .overview .perfect,dd.perfect { color:#78e4ba }
  dl { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; margin:10px 0; text-align:center; color:#cfbfdc }
  dd { display:flex; align-items:center; justify-content:center; gap:6px; margin:2px 0 0; font-size:1.45rem; font-weight:700; color:#fff6df }
  .gold { color:#ffd276 }
  .inventory { display:flex; justify-content:space-between; gap:16px; padding:10px 0; border-top:1px solid #403652 }
  .items { flex-direction:row-reverse; text-align:right }
  .run-recap :global(details) { background:#161424cc }
</style>
