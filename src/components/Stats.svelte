<script lang="ts">
  import { assetUrl } from '../assetUrl'
  import { tick } from 'svelte'
  import { games } from '../data/games'
  import { lengthOptions, levelOptions, modeOptions } from '../data/runFilters'
  import { objectiveCountsByAscension } from '../engine/gameStats'
  import { gameAssets, objectiveStatsIcon, primaryArtworkFor } from '../data/gameAssets'
  import { items } from '../data/items'
  import type { Entry } from '../stores/saves'
  import {
    completion, groupCompletion, objectiveType, stageGameId, summarizeGames, summarizeItems,
    summarizeObjectives, summarizeOverview,
  } from '../engine/statistics'
  import ItemIcon from './ItemIcon.svelte'
  import Records from './Records.svelte'
  import StatsFilter from './StatsFilter.svelte'
  import ScoreHistory from './ScoreHistory.svelte'

  let { history }: { history: Entry[] } = $props()
  const tabs = ['Overview', 'Games', 'Objectives', 'Items', 'Run History'] as const
  const showItemsTab = false
  const visibleTabs = tabs.filter(name => showItemsTab || name !== 'Items')
  let tab = $state<typeof tabs[number]>('Overview')
  let lengths = $state<string[]>([])
  let ascensions = $state<string[]>([])
  let modes = $state<string[]>([])
  let gameIds = $state<string[]>([])

  function resetFilters() {
    lengths = []
    ascensions = []
    modes = []
    gameIds = []
  }

  function matchesGame(id?: string) {
    return !gameIds.length || (id !== undefined && gameIds.includes(id))
  }

  let objectiveResults = $state<HTMLElement>()
  let filters = $derived(history.filter(run =>
    (!lengths.length || lengths.includes(String(run.length))) &&
    (!ascensions.length || ascensions.includes(String(run.ascension))) &&
    (tab === 'Items' || !modes.length || modes.includes(run.strippedMode ? 'stripped' : 'standard'))))
  let matchingRuns = $derived(gameIds.length
    ? filters.filter(run => run.results.some(stage => matchesGame(stageGameId(stage, games))))
    : filters)
  let stages = $derived(matchingRuns.flatMap(run => run.results)
    .filter(stage => matchesGame(stageGameId(stage, games))))
  let overview = $derived(summarizeOverview(matchingRuns, stages))
  let objectives = $derived(summarizeObjectives(filters, '').filter(row => matchesGame(row.objective.gameId)))
  let inventory = $derived(summarizeItems(filters))
  let objectiveRuns = $derived(gameIds.length ? filters.filter(run =>
    run.results.some(stage => matchesGame(stageGameId(stage, games))) ||
    run.stats?.objectiveEvents.some(event => matchesGame(event.objective.gameId))) : filters)
  let tracked = $derived(objectiveRuns.filter(run => run.stats).length)
  const catalog = games.map(game => {
    const { icon, card } = gameAssets(game.id)
    return { ...game, icon, card, primaryArtwork: primaryArtworkFor(game) }
  }).sort((a, b) => a.name.localeCompare(b.name))
  const gameById = new Map(catalog.map(game => [game.id, game]))
  const itemByName = new Map(items.map(item => [item.name, item]))

  const objectiveColumns = [
    { key: 'description', label: 'Objective' },
    { key: 'attempted', label: 'Attempted' },
    { key: 'completed', label: 'Completed' },
    { key: 'failed', label: 'Failed' },
    { key: 'rerolled', label: 'Rerolled' },
  ] as const
  let objectiveSort = $state<typeof objectiveColumns[number]['key']>('attempted')
  let objectiveDescending = $state(true)
  const objectiveRows = $derived(objectives.map(row => {
    const game = gameById.get(row.objective.gameId)
    const entry = game?.objectives.find(o => o.id === row.objective.id)
    const description = entry?.description ?? row.objective.description
    return { ...row, game, entry, description, failed: row.attempted - row.completed }
  }))
  const sortedObjectives = $derived([...objectiveRows].sort((a, b) => {
    const difference = objectiveSort === 'description'
      ? a.description.localeCompare(b.description)
      : a[objectiveSort] - b[objectiveSort]
    return (objectiveDescending ? -difference : difference) || a.description.localeCompare(b.description)
  }))

  const columns = [
    { key: 'played', label: 'Times played' },
    { key: 'primary', label: 'Primary rate' },
    { key: 'secondary', label: 'Secondary rate' },
    { key: 'average', label: 'Average Score' },
    { key: 'highest', label: 'Highest Score' },
  ] as const
  let sort = $state<typeof columns[number]['key']>('played')
  let descending = $state(true)
  let gameRows = $derived(summarizeGames(catalog, filters.flatMap(run => run.results))
    .sort((a, b) => {
      const x = a[sort]
      const y = b[sort]
      if (x === undefined && y !== undefined) return 1
      if (y === undefined && x !== undefined) return -1
      return (descending ? -1 : 1) * ((x ?? 0) - (y ?? 0)) || a.game.name.localeCompare(b.game.name)
    }))
  const format = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 })
  const whole = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 })
  const percent = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1 })
  const number = (value?: number) => value === undefined ? '—' : format.format(value)
  const average = (value?: number) => value === undefined ? '—' : whole.format(value)
  const rate = (value?: number) => value === undefined ? '—' : percent.format(value)
  const label = (value: string) => value[0]!.toUpperCase() + value.slice(1)

  function barsFor(field: 'difficulty' | 'category', groups: [string, string][]) {
    return groups.map(([name, color]) => {
      const count = groupCompletion(objectives.filter(row => row.objective[field] === name))
      return completionBar(label(name), color, count)
    })
  }

  function completionBar(name: string, color: string, count: ReturnType<typeof groupCompletion>) {
    const value = completion(count)
    const description = count.attempted
      ? rate(value) + ', ' + count.completed + ' of ' + count.attempted + ' completed'
      : 'No attempts'
    return { name, color, value, display: rate(value), description }
  }
  const difficultyBars = $derived(barsFor('difficulty', [['easy', '#42b780'], ['normal', '#edb84e'], ['hard', '#e46560']]))
  const typeBars = $derived(barsFor('category', [['primary', '#a486e5'], ['secondary', '#529bd4']]))
  const chartMax = $derived(Math.max(...[...difficultyBars, ...typeBars].map(bar => bar.value ?? 0)) || 1)
  const ascensionColors = ['#62c8aa', '#67b2de', '#a486e5', '#d27bb4', '#ed9959', '#e46560']
  const ascensionBars = $derived(objectiveCountsByAscension(matchingRuns, stage => matchesGame(stageGameId(stage, games)))
    .map((count, level) => completionBar(String(level), ascensionColors[level]!, count)))

  let overviewCards = $derived([
    { label: 'Runs', value: number(matchingRuns.length) },
    { label: 'Highest Score', value: number(overview.scores.highest) },
    { label: 'Average Score', value: average(overview.scores.average) },
    { label: 'Highest Ascension', value: number(overview.highestLevel) },
    { label: 'Stages', value: number(stages.length) },
    { label: 'Objective Winrate', value: rate(overview.completion) },
    { label: 'Perfect Stages', value: number(overview.perfectStages) },
    { label: 'Perfect Runs', value: number(overview.perfectRuns) },
  ])
  let itemCards = $derived([
    { label: 'Gold earned', value: number(inventory.earned) },
    { label: 'Gold spent', value: number(inventory.spent) },
    { label: 'Stage rewards received', value: number(inventory.chests) },
    { label: 'Blessings received', value: number(inventory.blessings) },
    { label: 'Curses received', value: number(inventory.curses) },
    { label: 'Retries used', value: number(inventory.retries) },
    { label: 'Objective rerolls', value: number(inventory.rerolls) },
  ])

  async function inspect(id: string) {
    gameIds = [id]
    tab = 'Objectives'
    await tick()
    objectiveResults?.focus()
  }
</script>

{#snippet cards(entries: { label: string; value: string }[])}
  <dl class="cards">
    {#each entries as entry (entry.label)}
      <div>
        <dt>{entry.label}</dt>
        <dd>{entry.value}</dd>
      </div>
    {/each}
  </dl>
{/snippet}

{#snippet chart(title: string, bars: ReturnType<typeof barsFor>, maximum: number)}
  <section class="panel">
    <h2>{title}</h2>
    <div class="plot">
      {#each bars as { name, color, value, display, description }}
        <div class="column" role="img"
          aria-label={name + ': ' + description}>
          {#if value !== undefined}
            <div class="bar" style:height={value / maximum * 100 + '%'} style:background={color}>
              <strong>{display}</strong>
            </div>
          {/if}
          <div class="category">{name}</div>
        </div>
      {/each}
    </div>
  </section>
{/snippet}

{#snippet ranking(title: string, rows: [string, number][], empty: string)}
  <section class="panel">
    <h2>{title}</h2>
    {#if rows.length}
      <ol class="ranking">
        {#each rows as [name, count] (name)}
          {@const item = itemByName.get(name)}
          <li>{#if item}<ItemIcon {item} size={26} />{/if}<span>{name}</span><strong>{number(count)}</strong></li>
        {/each}
      </ol>
    {:else}
      <p>{empty}</p>
    {/if}
  </section>
{/snippet}

<section class="stats" aria-label="Records">
  <nav aria-label="Records views" class="subnav">
    {#each visibleTabs as name}
      <button aria-pressed={tab === name} onclick={() => tab = name}>{name}</button>
    {/each}
  </nav>
  {#if tab !== 'Run History'}
    <div class="filters" aria-label="Stats filters" role="group">
      <StatsFilter label="Run length" all="All lengths" options={lengthOptions} bind:selected={lengths} />
      <StatsFilter label="Ascension" all="All ascensions" options={levelOptions} bind:selected={ascensions} />
      {#if tab !== 'Items'}
        <StatsFilter label="Run mode" all="All modes" options={modeOptions} bind:selected={modes} />
        {#if tab !== 'Games'}
          <StatsFilter wide label="Games" all="All games" options={catalog} bind:selected={gameIds} />
        {/if}
      {/if}
      <button type="button" class="filter-button" onclick={resetFilters}
        disabled={!lengths.length && !ascensions.length && !modes.length && (tab === 'Games' || !gameIds.length)}>Reset filters</button>
    </div>
  {/if}

  {#if tab === 'Run History'}
    <div class="run-history"><Records {history} /></div>
  {:else if tab === 'Overview'}
    {@render cards(overviewCards)}
    <div class="overview-charts">
      <ScoreHistory runs={overview.recent} />
      {@render chart('Objective winrate by ascension', ascensionBars, 1)}
    </div>
  {:else if tab === 'Games'}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard access to horizontal scrolling) -->
    <div class="table-scroll panel" role="region" aria-label="Sortable game statistics" tabindex="0">
      <table>
        <thead><tr>
          <th scope="col">Game</th>
          {#each columns as column}
            <th scope="col" aria-sort={sort === column.key ? descending ? 'descending' : 'ascending' : undefined}>
              <button onclick={() => {
                descending = sort === column.key ? !descending : true
                sort = column.key
              }}>{column.label}<span class="arrow" aria-hidden="true">{descending ? '↓' : '↑'}</span></button>
            </th>
          {/each}
        </tr></thead>
        <tbody>
          {#each gameRows as row (row.game.id)}
            {@const game = gameById.get(row.game.id)}
            {@const icon = game?.card ?? game?.icon}
            <tr>
              <th scope="row">
                <button class="game-name" style:--accent={row.game.color} onclick={() => inspect(row.game.id)}
                  aria-label={row.game.name + ' objective statistics'}>
                  {#if icon}<img src={assetUrl(icon)} alt="" draggable="false" />
                  {:else}<span class="fallback" aria-hidden="true">{row.game.name[0]}</span>{/if}
                  {row.game.name}
                </button>
              </th>
              <td>{number(row.played)}</td><td>{rate(row.primary)}</td><td>{rate(row.secondary)}</td>
              <td>{average(row.average)}</td><td>{number(row.highest)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else if tab === 'Objectives'}
    <div class="pair breakdown">
      {@render chart('Winrate by difficulty', difficultyBars, chartMax)}
      {@render chart('Winrate by objective type', typeBars, chartMax)}
    </div>
    {#if objectives.length}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard access to horizontal scrolling) -->
      <div bind:this={objectiveResults} class="table-scroll panel" role="region" aria-label="Individual objective statistics" tabindex="0">
        <table class="objectives">
          <thead><tr>
            {#each objectiveColumns as column}
              {@const active = objectiveSort === column.key}
              <th scope="col" aria-sort={active ? objectiveDescending ? 'descending' : 'ascending' : undefined}>
                <button onclick={() => {
                  objectiveDescending = active ? !objectiveDescending : column.key !== 'description'
                  objectiveSort = column.key
                }}>{column.label}<span class="arrow" aria-hidden="true">{objectiveDescending ? '↓' : '↑'}</span></button>
              </th>
            {/each}
          </tr></thead>
          <tbody>
            {#each sortedObjectives as { objective, attempted, completed, failed, rerolled, game, entry, description }}
              {@const icon = objectiveStatsIcon(objective, game?.primaryArtwork, entry) ?? game?.icon}
              <tr>
                <th scope="row">
                  <span class="objective-name">
                    {#if icon}<img src={assetUrl(icon)} alt="" loading="lazy" draggable="false" />{/if}
                    <span>{description}
                      <small>{game?.name ?? objective.gameId} · {label(objective.difficulty)} · {label(objectiveType(objective))}</small>
                    </span>
                  </span>
                </th>
                <td>{number(attempted)}</td><td>{number(completed)}</td><td>{number(failed)}</td>
                <td>{tracked ? number(rerolled) : '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {:else}
      <p bind:this={objectiveResults} tabindex="-1">No objective activity matches these filters.</p>
    {/if}
  {:else}
    {@render cards(itemCards)}
    {#if inventory.tracked < filters.length || inventory.economy < filters.length}
      <p class="note">Relic, modifier and reroll tracking covers {inventory.tracked} of {filters.length} matching runs.
        Gold totals cover {inventory.economy} of {filters.length} matching runs.</p>
    {/if}
    <div class="pair">
      {@render ranking('Most acquired relics', inventory.relics, inventory.tracked ? 'No relic acquisitions recorded.' : 'No relic acquisition history available.')}
      {@render ranking('Most used consumables', inventory.consumables, 'No consumable use recorded.')}
    </div>
  {/if}
</section>

<style>
  .stats { gap:16px; text-align:left; font-variant-numeric:tabular-nums }
  .run-history { text-align:center; font-variant-numeric:normal }
  h2 { font:700 18px Consolas,"Segoe UI",system-ui,sans-serif; color:#ffe3a9; margin:0 }
  .subnav { justify-content:center }
  .filters { display:flex; flex-wrap:wrap; justify-content:center; gap:10px }
  .cards { display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:10px; margin:0 }
  .cards div,.panel { background:#1b172b; border-radius:9px; padding:13px }
  dt { font-size:.82rem; color:#d9cbe8 }
  .cards div { display:flex; flex-direction:column; gap:4px }
  .pair.breakdown { grid-template-columns:repeat(auto-fit,minmax(min(100%,285px),1fr)) }
  .breakdown .panel { container-type:inline-size }
  .breakdown h2 { font-size:min(18px,5.35cqi); white-space:nowrap }
  dd { order:-1; margin:0; font:700 clamp(19px, 4vw, 26px) Consolas,"Segoe UI",system-ui,sans-serif; color:#ffd276 }
  .pair { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; align-items:start }
  .overview-charts { display:grid; grid-template-columns:minmax(0,1fr); gap:10px }
  .overview-charts .panel { container-type:inline-size; align-content:start }
  .overview-charts .plot { gap:0; height:140px; font-size:clamp(10px,2.9cqi,14px) }
  .overview-charts .column { width:16.6667% }
  .overview-charts .bar { width:68%; margin-inline:auto }
  .plot { display:flex; justify-content:center; gap:7%; height:100px; margin:24px 0 28px; font-size:14px; color:#d4cce2 }
  .column { position:relative; width:min(22%,76px); display:flex; align-items:end; text-align:center }
  .bar { position:relative; width:100%; border-radius:7px 7px 0 0 }
  .bar strong,.category { position:absolute; left:50%; transform:translateX(-50%); white-space:nowrap }
  .bar strong { bottom:calc(100% + 4px); font-weight:500 }
  .category { top:calc(100% + 5px) }
  .table-scroll { overflow:auto; padding:4px 12px }
  table { border-collapse:collapse; width:100%; min-width:540px; font-size:.87rem }
  th,td { padding:7px 8px; text-align:center }
  th:first-child { text-align:left }
  .objectives { table-layout:fixed; min-width:780px }
  .objectives thead th:not(:first-child) { padding-inline:3px; font-size:13px }
  .objectives thead th:nth-child(2),.objectives thead th:nth-child(3) { width:90px }
  .objectives thead th:nth-child(4) { width:60px }
  .objectives thead th:nth-child(5) { width:76px }
  .objectives th:first-child { padding-right:20px }
  .objective-name > span { min-width:0; line-height:1.55; text-wrap:pretty }
  .objective-name small { margin-top:3px }
  thead th { color:#dbcaef; font-weight:600; white-space:nowrap }
  thead button { font:inherit; text-transform:none; padding:4px 0 }
  thead button:enabled:is(:hover,:active) { transform:none }
  .arrow { display:inline-block; width:1em; text-align:right; color:#ffd276 }
  th:not([aria-sort]) .arrow { visibility:hidden }
  tbody tr { border-top:1px solid #382e4b }
  .game-name,.objective-name { display:flex; align-items:center; gap:9px }
  .game-name { text-align:left; text-transform:none; padding:4px 0; font-weight:650 }
  .game-name img,.fallback,.objective-name img { width:26px; height:26px; flex:none; object-fit:contain; image-rendering:pixelated }
  .game-name img,.fallback { background:color-mix(in srgb, var(--accent) 24%, #201a30); border-bottom:2px solid var(--accent); border-radius:4px }
  .game-name img { object-fit:cover; image-rendering:auto; border-bottom:0 }
  .fallback { display:grid; place-items:center }
  .objective-name small { display:block; font-size:.73rem; text-transform:none; letter-spacing:0; font-weight:400 }
  .ranking { margin:0; padding:0; list-style:none }
  .ranking li { display:flex; align-items:center; gap:8px; padding:4px 0 }
  .ranking strong { margin-left:auto; color:#ffd276 }
  .note { font-size:.83rem; margin:0 }
  @media(max-width:650px) { .cards { grid-template-columns:repeat(2,minmax(0,1fr)) } }
  @media(max-width:480px) { .pair { grid-template-columns:1fr } }
</style>
