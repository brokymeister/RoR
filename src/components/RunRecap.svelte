<script lang="ts">
  import Breakdown from './Breakdown.svelte'
  import GoldIcon from './GoldIcon.svelte'
  import RecordItem from './RecordItem.svelte'
  import RetryToken from './RetryToken.svelte'
  import { rules } from '../data/ascensions'
  import type { Entry } from '../stores/saves'

  let { entry }: { entry: Entry } = $props()
  const tokensLeft = $derived(entry.retries + (entry.ticketRetries ?? 0))
  const completedObjectives = $derived(entry.results.reduce(
    (count, result) => count + result.outcomes.filter(outcome => outcome.passed).length, 0
  ))
</script>

<div class="run-recap">
  {#if entry.strippedMode}<p><strong>Stripped mode</strong></p>{/if}
  <p>{entry.results.map(result => result.game).join(' → ')}</p>
  <p>{completedObjectives}/{entry.objectives} objectives completed · {tokensLeft} <span role="img" aria-label="retry tokens"><RetryToken /></span> left{#if !entry.strippedMode}{' · '}{entry.gold} <GoldIcon /> left{/if}</p>
  {#if !entry.strippedMode}
    <p>Relics · {#each entry.relics as name, i}{#if i > 0}{', '}{/if}<RecordItem {name} />{:else}None{/each}</p>
  {/if}
  <p>({entry.score.stages} stage pts + {entry.score.bonus} retry pts{#if !entry.strippedMode && (entry.greed > 0 || entry.relics.some(name => name === 'Piggy Bank' || name === 'Crown of Greed'))}{' + '}{entry.greed} gold pts{/if}) x {rules(entry.ascension).scorePercent / 100} final multiplier = {entry.score.total} pts</p>
  <Breakdown run={entry} />
</div>

<style>
  .run-recap :global(details) { background:#161424 }
</style>
