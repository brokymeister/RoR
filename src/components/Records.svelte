<script lang="ts">
  import { untrack } from 'svelte'
  import Breakdown from './Breakdown.svelte'
  import GoldIcon from './GoldIcon.svelte'
  import { rankings, type Entry } from '../stores/saves'
  import { levels, rules, type Ascension } from '../data/ascensions'
  import type { RunLength } from '../types/run'

  let { history, initialLength }: { history: Entry[]; initialLength: RunLength } = $props()
  let length = $state(untrack(() => initialLength))
  let level = $state<Ascension | undefined>()
  let recent = $state(false)
  let ranked = $derived(rankings(history, length, level))
  let rows = $derived(recent ? history : ranked)
</script>

<small>Personal records · This browser</small>
<h1>{recent ? 'Run history' : 'Leaderboard'}</h1>
<nav>
  <button aria-pressed={!recent} onclick={() => recent = false}>Best scores</button>
  <button aria-pressed={recent} onclick={() => recent = true}>All runs ({history.length})</button>
</nav>
{#if !recent}
  <div class="filters">
    <label>Length
      <select bind:value={length}>
        {#each [3,4,5] as n}<option value={n}>{n} games</option>{/each}
      </select>
    </label>
    <label>Ascension
      <select bind:value={level}>
        <option value={undefined}>All levels</option>
        {#each levels as n}<option value={n}>{n}</option>{/each}
      </select>
    </label>
  </div>
  {#if ranked[0]}<strong>Personal best · {ranked[0].score.total} pts</strong>{/if}
{/if}
<section class="results">
  {#each rows as entry, i (entry)}
    <details>
      <summary>
        {#if !recent}<small>#{i + 1}</small>{/if}
        {entry.score.total} pts · {entry.length} games · Ascension {entry.ascension}
        <time>{new Date(entry.finished).toLocaleString()}</time>
      </summary>
      <p>{entry.results.map(r => r.game).join(' → ')}</p>
      <p>{entry.objectives} objectives · {entry.results.reduce((n, r) => n + r.attempts - 1, 0)} retries used · {entry.gold} <GoldIcon /> left</p>
      <p>Relics · {entry.relics.join(', ')}</p>
      <p>{entry.score.stages} stage pts + {entry.score.bonus} retry pts + {entry.greed} gold pts · ×{rules(entry.ascension).scorePercent / 100} final multiplier</p>
      <Breakdown run={entry} />
    </details>
  {:else}
    <p>{history.length ? 'No scores match these filters.' : 'Finish a run to set your first personal best.'}</p>
  {/each}
</section>

<style>
  nav,.filters { display:flex; flex-wrap:wrap; gap:12px; margin:20px 0 }
  button,select { padding:10px 14px; border-radius:8px; background:#30254f; color:inherit; font:inherit; border:1px solid #514466 }
  select { display:block; margin-top:4px }
  [aria-pressed=true] { background:#ffd276; color:#291d23; font-weight:bold }
  strong { color:#ffd276; font-size:22px }
  time { display:inline-block; margin-left:10px; font-size:14px; color:#cfbfdc }
  details :global(details) { background:#161424 }
</style>
