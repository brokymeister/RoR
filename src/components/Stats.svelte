<script lang="ts">
  import { assetUrl } from '../assetUrl'
  import { tick } from 'svelte'
  import { games } from '../data/games'
  import { levels } from '../data/ascensions'
  import { gameAssets, objectiveStatsIcon, primaryArtworkFor } from '../data/gameAssets'
  import { items } from '../data/items'
  import type { Entry } from '../stores/saves'
  import {
    completion, groupCompletion, objectiveType, stageGameId, summarizeGames, summarizeItems,
    summarizeObjectives, summarizeOverview,
  } from '../engine/statistics'
  import ItemIcon from './ItemIcon.svelte'
  import PixelSprite from './PixelSprite.svelte'
  import ScoreHistory from './ScoreHistory.svelte'

  let { history }: { history: Entry[] } = $props()
  const tabs = ['Overview', 'Games', 'Objectives', 'Items'] as const
  const showItemsTab = false
  const visibleTabs = tabs.filter(name => showItemsTab || name !== 'Items')
  let tab = $state<typeof tabs[number]>('Overview')
  let length = $state(0)
  let level = $state(-1)
  let mode = $state('all')
  let gameId = $state('')

  function resetFilters() {
    length = 0
    level = -1
    mode = 'all'
    gameId = ''
  }

  let objectiveHeading = $state<HTMLHeadingElement>()
  let filters = $derived(history.filter(run => (!length || run.length === length) &&
    (level === -1 || run.ascension === level) && (tab === 'Items' || mode === 'all' || !!run.strippedMode === (mode === 'stripped'))))
  let matchingRuns = $derived(gameId
    ? filters.filter(run => run.results.some(stage => stageGameId(stage, games) === gameId))
    : filters)
  let stages = $derived(matchingRuns.flatMap(run => run.results)
    .filter(stage => !gameId || stageGameId(stage, games) === gameId))
  let overview = $derived(summarizeOverview(matchingRuns, stages))
  let objectives = $derived(summarizeObjectives(filters, gameId))
  let inventory = $derived(summarizeItems(filters))
  let objectiveRuns = $derived(gameId ? filters.filter(run =>
    run.results.some(stage => stageGameId(stage, games) === gameId) ||
    run.stats?.objectiveEvents.some(event => event.objective.gameId === gameId)) : filters)
  let tracked = $derived(objectiveRuns.filter(run => run.stats).length)
  let selectedGame = $derived(games.find(game => game.id === gameId))
  const catalog = games.map(game => {
    const { icon, card } = gameAssets(game.id)
    return { ...game, icon, card, primaryArtwork: primaryArtworkFor(game) }
  }).sort((a, b) => a.name.localeCompare(b.name))
  const gameById = new Map(catalog.map(game => [game.id, game]))
  const itemByName = new Map(items.map(item => [item.name, item]))

  const columns = [
    { key: 'played', label: 'Times played' },
    { key: 'primary', label: 'Primary rate' },
    { key: 'secondary', label: 'Secondary rate' },
    { key: 'average', label: 'Avg. stage score' },
    { key: 'highest', label: 'High stage score' },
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
  const percent = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1 })
  const number = (value?: number) => value === undefined ? '—' : format.format(value)
  const rate = (value?: number) => value === undefined ? '—' : percent.format(value)
  const label = (value: string) => value[0]!.toUpperCase() + value.slice(1)

  let overviewCards = $derived([
    { label: 'Runs played', value: number(matchingRuns.length), icon: 'run length.webp' },
    { label: 'Highest run score', value: number(overview.scores.highest), icon: 'multiplier.webp' },
    { label: 'Average run score', value: number(overview.scores.average) },
    { label: 'Stages played', value: number(stages.length) },
    { label: 'Objective Completion Rate', value: rate(overview.completion) },
    { label: 'Perfect stages', value: number(overview.perfectStages), help: 'Clear every objective in a stage.' },
    { label: 'Perfect runs', value: number(overview.perfectRuns), help: 'Clear every objective in every stage of a run.' },
    { label: 'Highest Ascension completed', value: number(overview.highestLevel), icon: 'ascension.webp' },
  ])
  let itemCards = $derived([
    { label: 'Gold earned', value: number(inventory.earned), icon: 'gold.png' },
    { label: 'Gold spent', value: number(inventory.spent), icon: 'gold.png' },
    { label: 'Chests opened', value: number(inventory.chests), icon: 'chest.png' },
    { label: 'Blessings received', value: number(inventory.blessings), icon: 'blessing.png' },
    { label: 'Curses received', value: number(inventory.curses), icon: 'curse.png' },
    { label: 'Retry tokens consumed', value: number(inventory.retries), icon: 'retry-token.png' },
    { label: 'Objective rerolls', value: number(inventory.rerolls) },
  ])

  async function inspect(id: string) {
    gameId = id
    tab = 'Objectives'
    await tick()
    objectiveHeading?.focus()
  }
</script>

{#snippet cards(entries: { label: string; value: string; icon?: string; help?: string }[])}
  <dl class="cards">
    {#each entries as entry (entry.label)}
      <div>
        <dt>
          {entry.label}
          {#if entry.help}
            <button class="help" aria-label={entry.help} data-tip={entry.help}>
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.4" />
                <circle cx="8" cy="5" r="1" fill="currentColor" />
                <path d="M8 7v4.5" stroke="currentColor" stroke-width="1.5" />
              </svg>
            </button>
          {/if}
        </dt>
        <dd>
          {#if entry.icon}<PixelSprite path={'icons/' + entry.icon} size="21px" />{/if}
          {entry.value}
        </dd>
      </div>
    {/each}
  </dl>
{/snippet}

{#snippet bar(name: string, count: ReturnType<typeof groupCompletion>, color: string)}
  <div class="bar">
    <span>{name}</span><strong>{rate(completion(count))}</strong>
    <progress aria-label={name + ' objective completion'} max={count.attempted || 1} value={count.completed}
      aria-valuetext={count.attempted ? count.completed + ' of ' + count.attempted + ' completed' : 'No attempts'}
      style:--bar-color={color}></progress>
  </div>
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

<section class="stats" aria-labelledby="stats-title">
  <h1 id="stats-title">Stats</h1>
  <nav aria-label="Stats views" class="views">
    {#each visibleTabs as name}
      <button aria-pressed={tab === name} onclick={() => tab = name}>{name}</button>
    {/each}
  </nav>
  <div class="filters" aria-label="Stats filters" role="group">
    <label>Run length
      <select bind:value={length}>
        <option value={0}>All lengths</option>
        {#each [3, 4, 5] as n}<option value={n}>{n} games</option>{/each}
      </select>
    </label>
    <label>Ascension
      <select bind:value={level}>
        <option value={-1}>All levels</option>
        {#each levels as n}<option value={n}>{n}</option>{/each}
      </select>
    </label>
    {#if tab !== 'Items'}
      <label>Run mode
        <select bind:value={mode}>
          <option value="all">All modes</option>
          <option value="standard">Standard</option>
          <option value="stripped">Stripped</option>
        </select>
      </label>
      {#if tab !== 'Games'}
        <label>{tab === 'Objectives' ? 'Game' : 'Runs Featuring'}
          <select bind:value={gameId}>
            <option value="">Any Game</option>
            {#each catalog as game (game.id)}<option value={game.id}>{game.name}</option>{/each}
          </select>
        </label>
      {/if}
    {/if}
    <button type="button" class="reset-filters" onclick={resetFilters}
      disabled={length === 0 && level === -1 && mode === 'all' && (tab === 'Games' || !gameId)}>Reset filters</button>
  </div>

  {#if tab === 'Overview'}
    {@render cards(overviewCards)}
    <ScoreHistory runs={overview.recent} />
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
              }}>{column.label}{#if sort === column.key}<span class="arrow" aria-hidden="true">{descending ? ' ↓' : ' ↑'}</span>{/if}</button>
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
              <td>{number(row.average)}</td><td>{number(row.highest)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else if tab === 'Objectives'}
    <div class="pair breakdown">
      <section class="panel">
        <h2>Completion rate by difficulty</h2>
        {#each [['easy', '#8cd3a4'], ['normal', '#ffd276'], ['hard', '#ff9c9d']] as [difficulty, color]}
          {@render bar(label(difficulty!), groupCompletion(objectives.filter(row => row.objective.difficulty === difficulty)), color!)}
        {/each}
      </section>
      <section class="panel">
        <h2>Completion rate by objective type</h2>
        {#each ['primary', 'secondary'] as type}
          {@render bar(label(type), groupCompletion(objectives.filter(row => row.objective.category === type)), '#c3a6ff')}
        {/each}
      </section>
    </div>
    <h2 bind:this={objectiveHeading} tabindex="-1">{selectedGame ? selectedGame.name + ' objectives' : 'Objective details'}</h2>
    {#if objectives.length}
      {#if tracked < objectiveRuns.length}
        <p class="note">Older runs contribute finalized results. Rerolls and marked retry results are tracked for {tracked} of {objectiveRuns.length} matching runs.</p>
      {/if}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard access to horizontal scrolling) -->
      <div class="table-scroll panel" role="region" aria-label="Individual objective statistics" tabindex="0">
        <table>
          <thead><tr>
            <th scope="col">Objective</th><th scope="col">Attempted</th><th scope="col">Completed</th>
            <th scope="col">Failed</th><th scope="col">Rerolled</th>
          </tr></thead>
          <tbody>
            {#each objectives as { objective, attempted, completed, rerolled }}
              {@const game = gameById.get(objective.gameId)}
              {@const entry = game?.objectives.find(o => o.id === objective.id)}
              {@const icon = objectiveStatsIcon(objective, game?.primaryArtwork, entry) ?? game?.icon}
              <tr>
                <th scope="row">
                  <span class="objective-name">
                    {#if icon}<img src={assetUrl(icon)} alt="" loading="lazy" draggable="false" />{/if}
                    <span>{entry?.description ?? objective.description}
                      <small>{game?.name ?? objective.gameId} · {label(objective.difficulty)} · {label(objectiveType(objective))}</small>
                    </span>
                  </span>
                </th>
                <td>{number(attempted)}</td><td>{number(completed)}</td><td>{number(attempted - completed)}</td>
                <td>{tracked ? number(rerolled) : '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {:else}
      <p>No objective activity matches these filters.</p>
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
  .stats { gap:16px; font-variant-numeric:tabular-nums }
  h1 { font-size:clamp(30px, 5vw, 42px); color:#ffe3a9 }
  h2 { font:700 18px Consolas,monospace; color:#ffe3a9; margin:0 }
  .views { display:flex; flex-wrap:wrap; gap:4px; border-bottom:1px solid #54446b }
  .views button { padding:9px clamp(8px, 3vw, 22px); border-radius:6px 6px 0 0; color:#d9cbe8; font-weight:650 }
  .views button[aria-pressed=true] { background:#30254fcc; color:#ffd276; box-shadow:inset 0 -2px #ffd276 }
  .filters { display:grid; grid-template-columns:repeat(auto-fill, minmax(clamp(min(100%, 155px), 20% - 8px, 100%), 1fr)); gap:10px }
  .filters .reset-filters { align-self:end; width:fit-content; padding-inline:14px }
  label { display:grid; gap:5px; color:#d9cbe8; font-size:.84rem }
  select, .reset-filters { box-sizing:border-box; width:100%; min-width:0; height:calc(1.25em + 18px); font:inherit; font-size:.84rem; color:#fff6df; background:#29213dcc; border:1px solid #54446b; border-radius:6px; padding:8px }
  .cards { display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:10px; margin:0 }
  .cards div,.panel { background:#1b172bcc; border-radius:9px; padding:13px }
  dt { font-size:.82rem; color:#d9cbe8 }
  dt:has(.help) { display:flex; align-items:center; gap:6px; color:#eeeef2 }
  .help { position:relative; display:grid; place-items:center; padding:3px; margin:-3px; color:inherit; font:inherit; cursor:help; text-transform:none }
  .help:enabled:is(:hover,:focus,:active) { transform:none; filter:none; z-index:2 }
  .help:is(:hover,:focus)::after { content:attr(data-tip); position:absolute; bottom:calc(100% - 1px); right:-8px; width:min(165px,40vw); padding:9px; border:1px solid #796699; border-radius:6px; background:#29213d; line-height:1.4; text-align:left; cursor:default }
  .cards div:nth-child(odd) .help::after { left:-8px; right:auto }
  .pair.breakdown { grid-template-columns:repeat(auto-fit,minmax(min(100%,285px),1fr)) }
  .breakdown .panel { container-type:inline-size }
  .breakdown h2 { font-size:min(18px,5.35cqi); white-space:nowrap }
  dd { display:flex; align-items:center; gap:8px; margin:4px 0 0; font:700 clamp(19px, 4vw, 26px) Consolas,monospace; color:#ffd276 }
  .pair { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; align-items:start }
  .bar { display:grid; grid-template-columns:1fr auto; gap:4px; color:#e0d5ec; font-size:.86rem }
  progress { grid-column:1 / -1; appearance:none; width:100%; height:6px; border:0; border-radius:4px; background:#382e4bcc; accent-color:var(--bar-color) }
  progress::-webkit-progress-bar { background:#382e4bcc; border-radius:4px }
  progress::-webkit-progress-value { background:var(--bar-color); border-radius:4px }
  progress::-moz-progress-bar { background:var(--bar-color); border-radius:4px }
  .table-scroll { overflow:auto; padding:4px 12px }
  table { border-collapse:collapse; width:100%; min-width:540px; font-size:.87rem }
  th,td { padding:7px 8px; text-align:right }
  thead th { color:#dbcaef; font-weight:600; white-space:nowrap }
  thead button { font:inherit; text-transform:none; padding:4px 0 }
  .arrow { color:#ffd276 }
  th:first-child { text-align:left }
  tbody tr { border-top:1px solid #382e4b }
  .game-name,.objective-name { display:flex; align-items:center; gap:9px }
  .game-name { text-align:left; text-transform:none; padding:4px 0; font-weight:650 }
  .game-name img,.fallback,.objective-name img { width:26px; height:26px; flex:none; object-fit:contain; image-rendering:pixelated }
  .game-name img,.fallback { background:color-mix(in srgb, var(--accent) 24%, #201a30cc); border-bottom:2px solid var(--accent); border-radius:4px }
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
