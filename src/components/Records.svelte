<script lang="ts">
  import { hoverText } from './hoverText'
  import RunRecap from './RunRecap.svelte'
  import StatsFilter from './StatsFilter.svelte'
  import type { Entry } from '../stores/saves'
  import { lengthOptions, levelOptions, modeOptions } from '../data/runFilters'
  import { columns, historyRows, type Column } from '../engine/historyRows'

  let { history }: { history: Entry[] } = $props()
  const date = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
  let lengths = $state<string[]>([])
  let ascensions = $state<string[]>([])
  let modes = $state<string[]>([])
  let sortBy = $state<Column>('Date')
  let descending = $state(true)
  let expanded = $state.raw<Entry[]>([])
  const rows = $derived(historyRows(history, lengths, ascensions, modes, sortBy, descending))
  const best = $derived(rows.reduce<Entry | undefined>((top, entry) =>
    !top || entry.score.total > top.score.total ||
    (entry.score.total === top.score.total && entry.finished > top.finished) ? entry : top, undefined))

  function resetFilters() {
    lengths = []
    ascensions = []
    modes = []
  }

  function sort(column: Column) {
    descending = sortBy === column ? !descending : column !== 'Mode'
    sortBy = column
  }
</script>

<div class="filters" role="group" aria-label="Run History filters">
  <StatsFilter label="Run length" all="All lengths" options={lengthOptions} bind:selected={lengths} />
  <StatsFilter label="Ascension" all="All ascensions" options={levelOptions} bind:selected={ascensions} />
  <StatsFilter label="Run mode" all="All modes" options={modeOptions} bind:selected={modes} />
  <button type="button" class="filter-button" onclick={resetFilters}
    disabled={!lengths.length && !ascensions.length && !modes.length}>Reset filters</button>
</div>
<section class="results">
  <table aria-label="Run history">
    <colgroup>
      <col /><col /><col style="width:24%" /><col /><col /><col style="width:44px" />
    </colgroup>
    <thead>
      <tr>
        {#each columns as column}
          <th scope="col" aria-sort={sortBy === column ? descending ? 'descending' : 'ascending' : undefined}>
            <button onclick={() => sort(column)}>
              <span>{column}{#if sortBy === column}<i aria-hidden="true">{descending ? '↓' : '↑'}</i>{/if}</span>
            </button>
          </th>
        {/each}
        <th scope="col" aria-label="Details"></th>
      </tr>
    </thead>
    <tbody>
      {#each rows as entry (entry)}
        {@const open = expanded.includes(entry)}
        {@const when = new Date(entry.finished)}
        <tr class="run">
          <td class:best={entry === best}>
            <span class="run-score">
              <strong>{entry.score.total.toLocaleString()}</strong>
              {#if entry === best}<span class="record-star" role="img" aria-label="Best score" use:hoverText={'Best score'}></span>{/if}
            </span>
          </td>
          <td>{entry.length}</td>
          <td>{entry.ascension}</td>
          <td>{entry.strippedMode ? 'Stripped' : 'Standard'}</td>
          <td><time datetime={when.toISOString()} use:hoverText={when.toLocaleString()}>{date.format(when)}</time></td>
          <td>
            <button aria-expanded={open} aria-label={'Run details for ' + when.toLocaleString()}
              onclick={() => expanded = open ? expanded.filter(run => run !== entry) : [...expanded, entry]}>
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                <path d="M6 2l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" />
              </svg>
            </button>
          </td>
        </tr>
        {#if open}
          <tr><td class="recap" colspan="6">
            <RunRecap {entry} history />
          </td></tr>
        {/if}
      {:else}
        <tr><td colspan="6">{history.length ? 'No scores match these filters.' : 'Finish a run to set your first personal best.'}</td></tr>
      {/each}
    </tbody>
  </table>
</section>

<style>
  .filters { display:flex; flex-wrap:wrap; justify-content:center; gap:10px; margin-top:16px; text-align:left }
  .results { margin-top:16px; display:block; overflow-x:auto; background:#1b172b; border-radius:9px }
  table { width:100%; min-width:590px; table-layout:fixed; border-collapse:collapse; font-variant-numeric:tabular-nums }
  th,td { text-align:center; padding:0 }
  th:first-child,.run td:first-child,.recap { text-align:left; padding-left:14px }
  th { color:#cfbfdc; font-size:.9rem }
  td { border-top:1px solid #403652 }
  table button { width:100%; min-height:46px; padding:0; text-align:inherit }
  table button:enabled:is(:hover,:active,:focus-visible) { transform:none; color:#ffe3a9; outline-offset:-3px }
  th span { position:relative }
  i { position:absolute; left:calc(100% + 3px); font-style:normal }
  .best,th[aria-sort],button[aria-expanded=true] { color:#ffd276 }
  .run-score { display:inline-flex; align-items:center; gap:6px }
  .run { position:relative }
  .run:is(:hover,:focus-within) { background:#ffffff08 }
  .run button:enabled { position:static; transform:none; filter:none }
  .run button::after { content:''; position:absolute; inset:0 }
  svg { vertical-align:middle }
  [aria-expanded=true] svg { transform:rotate(90deg) }
  .recap { padding:11px 14px; background:#161424; overflow-wrap:anywhere }
  td[colspan]:not(.recap) { padding-block:14px }
  @media(max-width:700px) {
    table,th { font-size:13px }
    table { min-width:510px }
  }
</style>
