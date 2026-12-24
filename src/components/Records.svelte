<script lang="ts">
  import RunRecap from './RunRecap.svelte'
  import { rankings, type Entry } from '../stores/saves'
  import { levels, type Ascension } from '../data/ascensions'
  import type { RunLength } from '../types/run'

  let { history }: { history: Entry[] } = $props()
  type RunType = 'all' | 'stripped' | 'standard'
  let length = $state<RunLength | undefined>()
  let level = $state<Ascension | undefined>()
  let runType = $state<RunType>('all')
  let recent = $state(false)
  let matchingRuns = $derived(runType === 'all' ? history :
    history.filter(entry => !!entry.strippedMode === (runType === 'stripped')))
  let ranked = $derived(rankings(matchingRuns, length, level))
  let rows = $derived(recent ? matchingRuns : ranked)

</script>

<small>{recent ? 'Recent runs' : 'Run History'}</small>
<h1>{recent ? 'Run History' : 'Leaderboard'}</h1>
<nav>
  <button aria-pressed={!recent} onclick={() => recent = false}>Best scores</button>
  <button aria-pressed={recent} onclick={() => recent = true}>All runs ({history.length})</button>
</nav>
<div class="filters">
  {#if !recent}
    <label>Run length
      <select bind:value={length}>
        <option value={undefined}>All</option>
        {#each [3,4,5] as n}<option value={n}>{n} games</option>{/each}
      </select>
    </label>
  {/if}
  <label>Run type
    <select bind:value={runType}>
      <option value="all">All</option>
      <option value="stripped">Stripped</option>
      <option value="standard">Standard</option>
    </select>
  </label>
  {#if !recent}
    <label>Ascension
      <select bind:value={level}>
        <option value={undefined}>All</option>
        {#each levels as n}<option value={n}>{n}</option>{/each}
      </select>
    </label>
  {/if}
</div>
<section class="results">
  {#each rows as entry, i (entry)}
    <details class:best-score={!recent && i === 0}>
      <summary>
        {#if !recent}<small>#{i + 1}</small>{/if}
        {entry.score.total} pts · {entry.length} games · Ascension {entry.ascension}
        {#if entry.strippedMode}{' · Stripped mode'}{/if}
        <time>{new Date(entry.finished).toLocaleString()}</time>
      </summary>
      <RunRecap {entry} />
    </details>
  {:else}
    <p>{history.length ? 'No scores match these filters.' : 'Finish a run to set your first personal best.'}</p>
  {/each}
</section>

<style>
  nav,.filters { display:flex; flex-wrap:wrap; gap:12px; margin:20px 0 }
  button,select { padding:10px 14px; border-radius:8px; background:#30254fcc; color:inherit; font:inherit; border:1px solid #514466 }
  .filters { display:grid; grid-auto-flow:column; grid-auto-columns:1fr; width:fit-content; max-width:100% }
  select { display:block; width:100%; margin-top:4px }
  @media (max-width:370px) { .filters { grid-auto-flow:row } }
  [aria-pressed=true] { background:#ffd276; color:#291d23; font-weight:bold }
  .best-score { border-color:#ffd276 }
  .best-score > summary, .best-score > summary > small { color:#ffd276 }
  time { display:inline-block; margin-left:10px; font-size:14px; color:#cfbfdc }
</style>
