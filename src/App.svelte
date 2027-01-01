<script lang="ts">
  import { hoverText } from './components/hoverText'
  import { centerTooltip } from './components/centerTooltip'
  import Feedback from './components/Feedback.svelte'
  import UpcomingGames from './components/UpcomingGames.svelte'

  function fitGameTitle(title: HTMLHeadingElement) {
    const container = title.parentElement!
    const text = title.firstElementChild!
    function fit() {
      title.style.fontSize = ''
      // Flex layout reserves the rules button and gap before we measure the title.
      const available = title.clientWidth
      const width = text.getBoundingClientRect().width
      if (available > 0 && width > available) {
        const fontSize = parseFloat(getComputedStyle(title).fontSize)
        title.style.fontSize = `${fontSize * (available - 1) / width}px`
      }
    }
    const resize = new ResizeObserver(fit)
    resize.observe(container)
    const content = new MutationObserver(fit)
    content.observe(container, { childList: true, characterData: true, subtree: true })
    fit()
    return { destroy() { resize.disconnect(); content.disconnect() } }
  }
  import { rulesForGame } from './data/gameRules'
  import { gameSorts, sortGames, summarizeGameStats, type GameSort } from './engine/gameStats'
  import { discardInventoryItem, objectiveChoices, remoteRerollTargets, rollWildcard, useItem, useRemoteReroll, wildcardChoices } from './engine/objectives'
  import { presentedPrimary, choosePrimaryVariant, primaryVariants, reduceSecondary, reductionTargets } from './engine/blessings'
  import { modifierMenu, modifierStacks, modifierTargets } from './engine/modifiers'
  import { blessingRerollTargets, rerollBlessedSecondary, temporaryObjectiveBonuses } from './engine/objectives'
  import PrimaryVariantPicker from './components/PrimaryVariantPicker.svelte'
  import GameSettings from './components/GameSettings.svelte'
  import { applyGameSettings, gameSettingsKey, readGameSettings, type GameSettings as GameSettingsData } from './stores/gameSettings'
  import NormalizedIcon from './components/NormalizedIcon.svelte'
  import ItemDescription from './components/ItemDescription.svelte'
  import ItemIcon from './components/ItemIcon.svelte'
  import PixelSprite from './components/PixelSprite.svelte'
  import GoldIcon from './components/GoldIcon.svelte'
  import StageOverview from './components/StageOverview.svelte'
  import RetryToken from './components/RetryToken.svelte'
  import InventoryBar from './components/InventoryBar.svelte'
  import InventoryTestButtons from './components/InventoryTestButtons.svelte'
  import Landscape from './components/Landscape.svelte'
  import { backgroundStage } from './lib/backgroundStage'
  import MainMenu from './components/MainMenu.svelte'
  import Records from './components/Records.svelte'
  import Stats from './components/Stats.svelte'
  import HistorySettings from './components/HistorySettings.svelte'
  import SettingRow from './components/SettingRow.svelte'
  import RecordItem from './components/RecordItem.svelte'
  import { openSave, record, revealStage, type Entry } from './stores/saves'
  import RelicCard from './components/RelicCard.svelte'
  import { capacity, chooseStarter, curseValue, discardRelic, owns, relicDiscardReason, resolveGift } from './engine/relics'
  import { levels, rules, startingRetries, type Ascension } from './data/ascensions'
  import GameCard from './components/GameCard.svelte'
  import { difficultyIcon, gameAssets, gameIcon, primaryArtworkFor } from './data/gameAssets'
  import { createArtworkPreloader } from './preloadArtwork'
  import ShopModifiers from './components/ShopModifiers.svelte'
  import Shop from './components/Shop.svelte'
  import { completeStage, grantPendingRewards, collect, leaveShop, takeRewardItem } from './engine/rewards'
  import { hasShop, shopCount } from './engine/shop'
  import ObjectiveCard from './components/ObjectiveCard.svelte'
  import { games } from './data/games'
  import type { Game, Modifier, RunLength } from './types/run'
  import { points as objectivePoints, createRun, remainingRetries, retryValue, retry, review, roundPointsUp, startingGold, totals, type Run } from './engine/run'

  let pool = $state.raw<typeof games>([])
  let gameSearch = $state('')
  let gameGrid = $state<HTMLDivElement>()
  let gameSort = $state<GameSort>('alphabetical')
  let reverseGameSort = $state(false)
  const lengths: RunLength[] = [3, 4, 5]
  let length = $state<RunLength>(3)
  let ascension = $state<Ascension>(0)
  let strippedMode = $state(false)
  let runConfiguration = $state<HTMLDialogElement>()
  let settings = $derived(rules(ascension))
  let tokens = $derived(startingRetries(length))
  const ascensionDescriptions = [
    'No modifiers.',
    'Blessings are less common.',
    'Easy objectives are less common.',
    'Secondary objectives give even less score when failing the primary objective.',
    'Harder objectives are more common.',
    'Failed objectives increase the chance of receiving a curse.',
  ]
  let save: ReturnType<typeof openSave> | undefined
  let warning = $state('')
  try {
    save = openSave()
  } catch {
    warning = 'Local storage is unavailable or unreadable. Playing without saving. Existing data will be left untouched.'
  }
  const canImport = !!save
  let run = $state<Run | null>(save?.data.active ?? null)
  let history = $state.raw<Entry[]>(save?.data.history ?? [])
  const gameStats = $derived(summarizeGameStats(games, history))
  function searchKey(text: string) {
    return text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  }
  const searchTerm = $derived(searchKey(gameSearch))
  const sortedGames = $derived(sortGames(games, gameStats, gameSort, reverseGameSort))
  const displayedGames = $derived(searchTerm
    ? sortedGames.filter(game => searchKey(game.name).includes(searchTerm))
    : sortedGames)
  let backgroundCycles = $state(save?.data.backgroundCycles ?? {})
  const preloadArtwork = createArtworkPreloader(games)
  $effect(() => {
    const index = run?.results.length ?? 0
    const stages = screen === 'play' && run ? run.stages.slice(index, index + 2) : []
    preloadArtwork(stages, backgroundCycles, screen === 'play' && !run, run?.strippedMode)
  })
  type Screen = 'menu' | 'settings' | 'records' | 'stats' | 'play'
  let screen = $state<Screen>('menu')
  let back = $state<'menu' | 'play'>('menu')
  let reduced = $state(false)
  let quiet = $state(false)
  let preferenceError = $state(false)
  let gameSettings = $state.raw<GameSettingsData>({})
  let gameSettingsError = $state(false)
  try { gameSettings = readGameSettings(localStorage, games) }
  catch { gameSettingsError = true }
  try {
    reduced = localStorage.getItem('ror.reduced') === 'true'
    quiet = localStorage.getItem('ror.quiet') === 'true'
  } catch { preferenceError = true }

  const lastRunSetupKey = 'ror.lastRunSetup'
  try {
    const setup = JSON.parse(localStorage.getItem(lastRunSetupKey) ?? 'null')
    if (setup) {
      if (lengths.includes(setup.length)) length = setup.length
      strippedMode = setup.strippedMode === true
      if (levels.includes(setup.ascension)) ascension = setup.ascension
      if (gameSorts.includes(setup.sort)) {
        gameSort = setup.sort
        reverseGameSort = setup.reverseSort === true
      }
      if (Array.isArray(setup.gameIds)) {
        pool = [...new Set<unknown>(setup.gameIds)].flatMap(id => games.find(game => game.id === id) ?? [])
      }
    }
  } catch { preferenceError = true }

  function saveGameSettings(settings: GameSettingsData) {
    try {
      localStorage.setItem(gameSettingsKey, JSON.stringify(settings))
      gameSettings = settings
      gameSettingsError = false
    } catch { gameSettingsError = true }
  }

  function startSelectedRun() {
    const enabledPool = pool.map(game => applyGameSettings(game, gameSettings[game.id]))
    run = createRun(enabledPool, length, Math.random, ascension, strippedMode)
    gameSearch = ''
    try {
      localStorage.setItem(lastRunSetupKey, JSON.stringify({
        length, ascension, strippedMode, sort: gameSort, reverseSort: reverseGameSort, gameIds: pool.map(game => game.id),
      }))
    } catch { preferenceError = true }
  }

  function navigate(next: Screen) {
    cancelTarget()
    if (next === screen) return
    if ((next === 'records' || next === 'stats' || next === 'settings') && (screen === 'menu' || screen === 'play')) {
      back = screen
    }
    if (next === 'play' && run) grantPendingRewards(run)
    screen = next
    pendingFinish = null
  }

  function replaceHistory(entries: Entry[]) {
    if (!save && entries.length) throw new Error('Storage unavailable')
    save?.write({ active: run?.phase.kind === 'finished' ? null : run, history: entries, backgroundCycles })
    history = entries
  }

  function setSetting(name: 'reduced' | 'quiet', value: boolean) {
    if (name === 'reduced') reduced = value
    else quiet = value
    try { localStorage.setItem('ror.' + name, String(value)) }
    catch { preferenceError = true }
  }

  $effect(() => {
    if (!save) return
    try {
      save.write({ active: run?.phase.kind === 'finished' ? null : run, history, backgroundCycles })
      warning = ''
    } catch {
      warning = 'Changes are only in memory. Storage may be full or another tab changed this save.'
    }
  })

  // Reset scrolling on navigation, never while reporting an objective.
  let view = $derived(screen === 'play' ? run?.pendingGift ? 'gift' : run?.phase.kind ?? 'setup' : screen)
  const inRun = $derived(screen === 'play' && !!run && run.phase.kind !== 'finished')
  const scrollView = $derived(view === 'stage' && run?.strippedMode ? view + run.results.length : view)
  $effect(() => {
    if (scrollView) window.scrollTo(0, 0)
  })

  let runPlace = $state(1)
  const ordinalRules = new Intl.PluralRules('en', { type: 'ordinal' })
  const ordinalSuffixes = { one: 'st', two: 'nd', few: 'rd', other: 'th', zero: 'th', many: 'th' }

  // A changed mark, reroll or retry produces a new review and needs fresh confirmation.
  let pendingFinish = $state.raw<ReturnType<typeof review>>(null)
  function finishStage(active: Run) {
    if (active.phase.kind !== 'stage' || !current) return
    if (!current.result && pendingFinish !== current) {
      pendingFinish = current
      return
    }
    pendingFinish = null
    const next = completeStage(active)
    if (next.phase.kind === 'finished') {
      const entry = record(next)
      runPlace = 1 + history.filter(previous => previous.length === entry.length &&
        previous.score.total >= entry.score.total).length
      history = [entry, ...history]
    }
    run = next
  }
  let current = $derived(run && review(run))
  let selection = $state<{ slot: number; chip: boolean }>()
  const targeting = $derived.by(() => {
    if (!selection || !run || !current || view !== 'stage') return
    const { slot, chip } = selection
    const item = (chip ? run.wallet.relics : run.wallet.inventory)[slot]
    if (!item) return
    const stage = current.stage
    const menu = modifierMenu(run, item.name)
    const wildcard = item.name === 'Arcana Pack' ? wildcardChoices(run, stage, slot) : undefined
    const eligible = chip ? remoteRerollTargets(run, stage)
      : menu ? [] : current.objectives.filter(o => wildcard
        ? o.id === wildcard.targetId : objectiveChoices(stage, item.name, o.id).length > 0)
    const actions = new Map(modifierTargets(stage).map(({ modifier, target }) =>
      [modifier, menu?.actions.find(action => action.target === target)]))
    const reroll = chip || item.name.endsWith(' Scroll') || item.name === 'Arcana Pack'
    return { slot, chip, item, menu, actions, wildcard, eligible, reroll }
  })

  function cancelTarget() {
    selection = undefined
  }

  function applyTarget(id: string, choice = '') {
    if (!run || !targeting) return
    const { chip, slot, item } = targeting
    if (item.name === 'Arcana Pack' && !choice) {
      rollWildcard(run, slot, id)
      return
    }
    if (chip ? useRemoteReroll(run, id) : useItem(run, slot, id, choice)) cancelTarget()
  }
  $effect.pre(() => {
    const stage = current?.stage
    if (view === 'stage' && run && stage && !stage.revealedSlots) {
      revealStage(stage, backgroundCycles, run.wallet)
    }
  })
  const stageGame = $derived(current?.stage.game)
  const stageGameData = $derived(stageGame && (games.find(game => game.id === stageGame.id) ?? stageGame))
  const stagePrimaryArtwork = $derived(stageGameData && primaryArtworkFor(stageGameData))
  const showStageScenery = $derived(screen === 'play' && !!run && view !== 'starter')
  const scenery = $derived(showStageScenery && run ? backgroundStage(run) : undefined)
  const visibleAssets = $derived(scenery && gameAssets(scenery.game.id))
  const backgroundCount = $derived(visibleAssets?.backgrounds.length ?? 0)
  const backgroundIndex = $derived(backgroundCount ? (scenery?.backgroundSequence ?? 0) % backgroundCount : 0)
  const stageBackground = $derived(visibleAssets?.backgrounds[backgroundIndex] ?? visibleAssets?.background)
  let score = $derived(run && totals(run))
</script>

{#snippet stageProgress(run: Run)}
  <div class="route" role="group" aria-label="Stage progress">
    {#each run.stages as _, i}
      {@const result = run.results[i]}
      {#if i > 0}<i aria-hidden="true"></i>{/if}
      <span class:cleared={!!result} class:here={i === run.results.length}
        aria-current={i === run.results.length ? 'step' : undefined}
        aria-label={'Stage ' + (i + 1) + (result ? ' complete: ' + result.game : '')}>
        {result ? '✓' : i + 1}
        {#if result}<span class="stage-game-name centered-tooltip hover-panel" use:centerTooltip aria-hidden="true">{result.game}</span>{/if}
      </span>
    {/each}
  </div>
{/snippet}

<svelte:window onkeydown={event => { if (event.key === 'Escape') cancelTarget() }} />

{#snippet modifierActions(copies: Modifier[])}
  <div class="modifier-actions">
    {#each copies as copy, index}
      {@const action = targeting?.actions.get(copy)}
      {#if action}
        <button class="standard-button target-button" use:hoverText={action.label} onclick={() => applyTarget(action.target)}>
          {targeting?.reroll ? 'Reroll' : 'Apply'}{copies.length > 1 ? ' #' + (index + 1) : ''}
        </button>
      {/if}
    {/each}
  </div>
{/snippet}

<svelte:head>
  <title>{screen === 'menu' ? 'RoR – Roguelike of Roguelikes' : `Roguelike of Roguelikes · ${screen === 'play' ? (view === 'stage' ? stageGame?.name : undefined) ?? run?.phase.kind ?? 'Run setup' : screen}`}</title>
</svelte:head>
<main class:reduced class:quiet class:home={screen === 'menu'} class:game-setup={view === 'setup'}
  class:secondary-page={screen === 'records' || screen === 'stats' || screen === 'settings'}
  class:run-screen={screen === 'play' && !!run} class:reward-spacing={view === 'loot'}>
  <Landscape bright={view === 'menu'} stage={showStageScenery} background={stageBackground} />
  {#if screen !== 'menu'}
    <header class:stage-header={screen === 'play' && !!run}>
      <div class="top-bar">
        <button class="brand" aria-label="Roguelike of Roguelikes main menu" onclick={() => navigate('menu')}>RoR</button>
        {#if screen === 'play' && run && score}
          {@const activeRules = rules(run.ascension)}
          <div class="hud">
            <div class="hud-detail">
              <button aria-describedby="level-effects">
                <small>Ascension</small><strong>{run.ascension}</strong>
              </button>
              <ul class="centered-tooltip" use:centerTooltip id="level-effects" role="tooltip">
                {#if run.ascension === 0}
                  <li>{ascensionDescriptions[0]}</li>
                {:else}
                  <li class="score-multiplier">x{activeRules.scorePercent / 100} Final score multiplier</li>
                  {#each ascensionDescriptions.slice(1, run.ascension + 1) as description}
                    <li>{description}</li>
                  {/each}
                {/if}
              </ul>
            </div>
            <div class="hud-detail">
              <button type="button" aria-describedby="stage-scores">
                <small>Score</small><strong>{score.total}</strong>
              </button>
              <ul class="centered-tooltip" use:centerTooltip id="stage-scores" role="tooltip">
                {#each run.results as result, index}
                  <li><span>Stage {index + 1} · {result.game}</span><b>{result.score} pts</b></li>
                {:else}
                  <li>No stages completed yet.</li>
                {/each}
              </ul>
            </div>
            <div><small>Retries</small><strong class="hud-amount">{remainingRetries(run)}<span class="hud-coin"><RetryToken /></span></strong>
            </div>
            {#if !run.strippedMode}
              <div><small>Gold</small><strong class="hud-amount">{run.wallet.gold}<span class="hud-coin"><GoldIcon /></span></strong></div>
            {/if}
          </div>
          {#if !run.strippedMode || run.wallet.inventory.length}
            <div class="top-items">
              <InventoryBar label="Items" items={run.wallet.inventory} slots={capacity(run.wallet)}
                targeting={!!targeting} hiddenSlot={targeting?.chip ? undefined : targeting?.slot}
                onTarget={slot => selection = { slot, chip: false }}
                stageRun={inRun ? run : undefined}
                discard={inRun ? index => { if (run) discardInventoryItem(run, index) } : undefined} />
            </div>
          {/if}
        {/if}
        <nav aria-label="Main navigation">
          {#if screen !== 'play' || !run}
            {#if screen !== 'play' && back === 'play'}
              <button onclick={() => navigate('play')}>Back</button>
            {/if}
            <button aria-current={screen === 'records' ? 'page' : undefined} onclick={() => navigate('records')}>Run History</button>
            <button aria-current={screen === 'stats' ? 'page' : undefined} onclick={() => navigate('stats')}>Stats</button>
            <button aria-current={screen === 'settings' ? 'page' : undefined} onclick={() => navigate('settings')}>Settings</button>
          {/if}
          <button onclick={() => navigate('menu')}>Menu</button>
        </nav>
      </div>
      {#if screen === 'play' && run && (!run.strippedMode || run.wallet.relics.length)}
        {@const canDiscard = run.phase.kind !== 'finished'}
        <div class="bars">
          {#if run.wallet.relics.length}
            <InventoryBar label="Relics" items={run.wallet.relics} iconsOnly
              targeting={!!targeting} onTarget={slot => selection = { slot, chip: true }}
              stageRun={view === 'stage' ? run : undefined}
              discard={canDiscard ? index => { if (run) discardRelic(run, index) } : undefined}
              discardReason={canDiscard ? index => run ? relicDiscardReason(run.wallet, index) : undefined : undefined} />
          {/if}
        </div>
      {/if}
    </header>
    {#if inRun && run}
      <div class="game-heading">
        <div class="game-title" class:shop-heading={view === 'shop'}>
          {#if view === 'stage' && current}
            {@const stage = current.stage}
            {@const rulesDescription = rulesForGame(stage.game)}
            {@const curses = stage.modifiers.filter(m => m.kind === 'curse')}
            {@const blessings = stage.modifiers.filter(m => m.kind === 'blessing')}
            <h1 use:fitGameTitle aria-live="polite">
              <span>{stage.game.name}</span>
            </h1>
            {#if rulesDescription}
              <div class="game-rules">
                <button type="button" aria-describedby="game-rules-tooltip">Game Rules</button>
                <div class="game-rules-tooltip centered-tooltip" use:centerTooltip id="game-rules-tooltip" role="tooltip">
                  {rulesDescription}
                </div>
              </div>
            {/if}
            {#if curses.length || blessings.length}
              <div class="modifier-counts">
                {#if curses.length}
                  <span><PixelSprite path="icons/curse.gif" size="26px" alt="Curses" />{curses.length}</span>
                {/if}
                {#if blessings.length}
                  <span><PixelSprite path="icons/blessing.gif" size="26px" alt="Blessings" />{blessings.length}</span>
                {/if}
              </div>
            {/if}
          {:else if view === 'starter'}
            <h1 class="starter-title">Choose your starting relic</h1>
          {:else if view === 'gift' && run.pendingGift}
            <h1><ItemIcon item={run.pendingGift} /> {run.pendingGift.name}</h1>
          {:else if view === 'loot'}
            <h1>Rewards</h1>
          {:else if view === 'shop'}
            <h1>Shop</h1>
            <ShopModifiers {run} />
          {/if}
        </div>
        {@render stageProgress(run)}
      </div>
    {/if}
  {/if}
  {#if warning}<p role="alert">{warning}</p>{/if}
  {#if screen === 'menu'}
    <MainMenu {run} prepareSetup={() => preloadArtwork([], backgroundCycles, true)}
      play={() => navigate('play')} start={() => { run = null; navigate('play') }}
      records={() => navigate('records')} stats={() => navigate('stats')} settings={() => navigate('settings')} />
  {:else if screen === 'settings'}
    {#snippet preference(name: 'reduced' | 'quiet', title: string, enabled: boolean)}
      <SettingRow {title}>
        <div class="choices" role="group" aria-label={title}>
          {#each [false, true] as value}
            <button aria-pressed={enabled === value} onclick={() => setSetting(name, value)}>{value ? 'On' : 'Off'}</button>
          {/each}
        </div>
      </SettingRow>
    {/snippet}
    <div class="results settings-panel">
      <section aria-labelledby="display-heading">
        <h2 id="display-heading">Display</h2>
        {@render preference('reduced', 'Reduced Motion', reduced)}
        {@render preference('quiet', 'Dim Scenery', quiet)}
        {#if preferenceError}<p role="alert">Preferences are temporary in this browser.</p>{/if}
      </section>
      <section aria-labelledby="data-heading">
        <h2 id="data-heading">Run Data</h2>
        <HistorySettings {history} {replaceHistory} {canImport} />
      </section>
    </div>
  {:else if screen === 'records'}
    <Records {history} />
  {:else if screen === 'stats'}
    <Stats {history} />
  {:else if run && run.phase.kind === 'starter'}
    {@const active = run}
    <div class="grid">
      {#each run.phase.choices as relic}
        <RelicCard {relic} choose={() => chooseStarter(active, relic.name)} />
      {/each}
    </div>
  {:else if run && run.pendingGift}
    {@const active = run}
    <small>Traveling Merchant’s Tote · Gift</small>
    <p><ItemDescription description={run.pendingGift.description} /></p>
    <section class="results">
      {#if active.wallet.inventory.length < capacity(active.wallet)}
        <button class="action" onclick={() => resolveGift(active, active.wallet.inventory.length)}>Take gift</button>
      {:else}
        {#each active.wallet.inventory as item, i}
          <button class="action" onclick={() => resolveGift(active, i)}>Replace {item.name}</button>
        {/each}
      {/if}
      <button class="action" onclick={() => resolveGift(active)}>Decline gift</button>
    </section>
  {:else if run && run.phase.kind === 'loot'}
    {@const active = run}
    {@const loot = run.phase}
    {@const inventoryFull = active.wallet.inventory.length >= capacity(active.wallet)}
    <section class="loot flat-panel reward-content" aria-live="polite">
      <div class="reward">
        <GoldIcon size={38} />
        <div><small>Gold</small> <strong class="gold-amount">+{loot.gold}</strong></div>
      </div>
      {#each [loot.relic, loot.consumable] as item, i}
        {#if item}
          <div class="reward">
            <ItemIcon {item} size={38} />
            <div><small>{item.kind === 'relic' ? 'Relic' : 'Item'}</small> <strong>{item.name}</strong>
              <p><ItemDescription description={item.description} /></p>
            </div>
            {#if i === 1 && loot.overflow}
              <div class="reward-item-actions">
                {#if inventoryFull}
                  <p>Inventory full! Discard an item to make space.</p>
                {/if}
                <button class="action compact" disabled={inventoryFull} onclick={() => takeRewardItem(active)}>Take item</button>
              </div>
            {/if}
          </div>
        {/if}
      {/each}
      {#each active.stages[active.results.length]?.modifiers ?? [] as modifier}
        <div class="reward">
          <PixelSprite path={'icons/' + modifier.kind + '.gif'} size="38px" />
          <div><small data-kind={modifier.kind}>{modifier.kind}</small>
            <p>Revealed in the next stage.</p>
          </div>
        </div>
      {/each}
    </section>
    {@const visitingShop = hasShop(run.length, run.results.length)}
    <footer class="loot-actions reward-actions">
      <button class="action" class:filled={visitingShop} onclick={() => collect(active)}>
        {visitingShop ? 'Visit shop' : 'Next stage →'}
      </button>
    </footer>
  {:else if run && run.phase.kind === 'shop'}
    {@const active = run}
    <Shop bind:run leave={() => leaveShop(active)} />
  {:else if run && current}
    {@const active = run}
    {@const stage = current.stage}
    {@const lastStage = active.results.length + 1 === active.stages.length}
    {@const curses = stage.modifiers.filter(m => m.kind === 'curse')}
    {@const blessings = stage.modifiers.filter(m => m.kind === 'blessing')}
    {#each targeting?.menu?.actions ?? [] as action}
      {#if action.note}<p class="target-warning">{action.note}</p>{/if}
    {/each}
    <div class="stage">
      <div class="slot game-slot">
        <GameCard game={stage.game} selected />
      </div>
      <section>
        {#each current.objectiveScores as { objective, cardPoints, stretchRange } (objective.id)}
          {@const iconId = stageGameData?.objectives.find(entry => entry.id === objective.id)?.iconId ?? objective.iconId}
          {@const icon = gameIcon(objective.gameId, iconId)}
          {@const eligible = targeting?.eligible.some(o => o.id === objective.id) ?? false}
          <div class="slot">
            {#snippet targetAction()}
              {#if targeting && eligible && !targeting.wildcard}
                <button class="action" onclick={() => applyTarget(objective.id)}>{targeting.reroll ? 'Reroll' : 'Apply'}</button>
              {/if}
            {/snippet}
            <ObjectiveCard targeting={!!targeting && !targeting.menu} {eligible} {targetAction} {objective} {cardPoints} {stretchRange} wallet={active.wallet} primaryArtwork={stagePrimaryArtwork}
              curseBonus={objective.category === 'primary' ? current.curseBonus : 0}
              objectiveIcon={icon ?? (objective.category === 'primary' && !stagePrimaryArtwork
                ? difficultyIcon(objective.gameId, objective.difficulty) : undefined)}
              bind:mark={active.attempt.marks[objective.id]} />
            {#if eligible && targeting?.reroll}
              {@const bonuses = temporaryObjectiveBonuses(objective)}
              {#if bonuses.length}<p class="target-warning">Replacing this objective removes bonuses from {bonuses.join(' and ')}.</p>{/if}
              {#if targeting.wildcard}
                <div class="objective-reroll-choices">
                  {#each targeting.wildcard.options as option}
                    {@const replacement = option.category === 'primary' ? presentedPrimary({ ...stage, primary: option }) : option}
                    <button class="standard-button" onclick={() => applyTarget(objective.id, option.id)}>
                      {replacement.description} · {objectivePoints(replacement, active.wallet)} pts
                    </button>
                  {/each}
                </div>
              {/if}
            {/if}
          </div>
        {/each}
      </section>
    </div>
    {#each modifierStacks(curses) as stack}
      {@const modifier = stack.first}
      {@const points = stack.copies.reduce((total, copy) => total + curseValue(active.wallet, copy), 0)}
      {@const definition = stageGameData?.modifiers?.curse.find(entry => entry.id === modifier.id) ?? modifier}
      {@const icon = gameIcon(stage.game.id, definition.artworkId ?? definition.iconId)}
      <article class="curse" class:with-modifier-art={!!icon}>
        {#if icon}
          <span class="modifier-art" aria-hidden="true">{#key icon}<NormalizedIcon src={icon} />{/key}</span>
        {/if}
        <div class="modifier-description"><small>Curse{stack.count > 1 ? ' x' + stack.count : ''}</small>{stack.name}</div>
        {#if stack.copies.some(copy => targeting?.actions.get(copy))}
          {@render modifierActions(stack.copies)}
        {:else}
          <strong class="curse-points">+{points} pts to primary</strong>
        {/if}
      </article>
    {/each}
    {#each modifierStacks(blessings) as stack}
      {@const modifier = stack.copies.find(copy => !copy.applied) ?? stack.first}
      {@const definition = stageGameData?.modifiers?.blessing.find(entry => entry.id === modifier.id) ?? modifier}
      {@const blessingIcon = gameIcon(stage.game.id, definition.artworkId ?? definition.iconId)}
      {@const flippedCurseIcon = !blessingIcon && stage.game.id === '9kings' && definition.iconId === 'b1'
        ? gameIcon(stage.game.id, 'c1') : undefined}
      {@const icon = blessingIcon ?? flippedCurseIcon}
      {@const variantLabel = (stageGameData ?? stage.game).primaryVariantLabel ?? 'starting deck'}
      {@const variantSuffix = variantLabel === 'starting deck' ? ' Deck' : ''}
      {@const selectable = stack.copies.some(copy => targeting?.actions.get(copy))}
      <article class="blessing" class:with-modifier-art={!!icon}>
        {#if icon}
          <span class="modifier-art" class:upside-down={!!flippedCurseIcon} aria-hidden="true">
            {#key icon}<NormalizedIcon src={icon} />{/key}
          </span>
        {/if}
        <div class="blessing-content" class:selectable class:variant-choice={modifier.effect?.kind === 'choose-primary-variant'}>
          <div class="modifier-description"><small>Blessing{stack.count > 1 ? ' x' + stack.count : ''}</small>{stack.name}</div>
          {#if selectable}
            {@render modifierActions(stack.copies)}
          {:else if modifier.effect?.kind === 'choose-primary-variant'}
            {#if modifier.selectedVariant}
              <p class="variant-chosen">{modifier.selectedVariant}{variantSuffix} chosen</p>
            {:else}
              <PrimaryVariantPicker variants={primaryVariants(stage.game)} label={variantLabel} suffix={variantSuffix}
                gameId={stage.game.id} artwork={stagePrimaryArtwork}
                choose={variant => choosePrimaryVariant(active, modifier, variant)} />
            {/if}
          {:else if modifier.effect?.kind === 'reroll-secondary'}
            {#if modifier.applied}
              <p class="blessing-choices">Applied</p>
            {:else}
              <div class="blessing-choices objective-reroll-choices" role="group" aria-label="Choose a secondary objective to reroll">
                {#each blessingRerollTargets(stage, modifier) as target (target.id)}
                  {@const bonuses = temporaryObjectiveBonuses(target)}
                  {#if bonuses.length}
                    <p>Replacing “{target.description}” removes its temporary bonuses from {bonuses.join(' and ')}.</p>
                  {/if}
                  <button onclick={() => rerollBlessedSecondary(active, modifier, target.id)}>{target.description}</button>
                {:else}
                  <p>No eligible replacements</p>
                {/each}
              </div>
            {/if}
          {:else if modifier.effect?.kind === 'reduce-secondary'}
            {#if modifier.applied}
              <p class="blessing-choices">Applied</p>
            {:else}
              <div class="blessing-choices objective-reroll-choices" role="group" aria-label="Choose a secondary objective to reduce">
                {#each reductionTargets(stage, modifier) as target (target.id)}
                  {@const bonuses = temporaryObjectiveBonuses(target)}
                  {#if bonuses.length}
                    <p>Replacing “{target.description}” removes its temporary bonuses from {bonuses.join(' and ')}.</p>
                  {/if}
                  <button onclick={() => reduceSecondary(active, modifier, target.id)}>Reduce {target.description}</button>
                {:else}
                  <p>No eligible replacements</p>
                {/each}
              </div>
            {/if}
          {/if}
        </div>
      </article>
    {/each}
    {#if active.guaranteedBlessing}<strong>Next stage rewards · Blessing guaranteed</strong>{/if}
    {#key active.results.length}
      <StageOverview {current} {lastStage} confirming={pendingFinish === current}
        onRetry={() => { cancelTarget(); run = retry(active) }}
        onFinish={() => { cancelTarget(); finishStage(active) }} />
    {/key}
  {:else if run && score && run.phase.kind === 'finished'}
    {@const subtotal = roundPointsUp(score.stages + score.bonus)}
    {@const multiplier = rules(run.ascension).scorePercent / 100}
    {@const completed = history.filter(entry => entry.length === run?.length).length}
    <div class="completion">
      <h1>RUN COMPLETE</h1>
      <strong class="final">{score.total}</strong>
      <small>FINAL SCORE</small>
      {#if runPlace === 1}<strong class="personal-best">New Personal Record!</strong>{/if}
      <p>{runPlace}{ordinalSuffixes[ordinalRules.select(runPlace)]} out of {completed} completed {run.length}-stage {completed === 1 ? 'run' : 'runs'}</p>
    </div>
    <ol class="played-games" role="list" aria-label="Games played in order">
      {#each run.stages as stage, index}
        <li>
          {#if index > 0}<span class="game-arrow" aria-hidden="true">→</span>{/if}
          <GameCard game={stage.game} selected compact />
          <strong>{run.results[index]?.score} pts</strong>
        </li>
      {/each}
    </ol>
    <section class="flat-panel run-end" aria-labelledby="run-score-heading">
      <h2 id="run-score-heading">Run Score Breakdown</h2>
      <dl>
        <div><dt>Stage scores</dt><dd>{score.stages} pts</dd></div>
        <div>
          <dt>Unused retries
            <small>{remainingRetries(run)} × {retryValue(run)} pts
              {#if owns(run.wallet, 'Dio’s Best Friend')}
                <RecordItem name="Dio’s Best Friend" iconOnly size={20} />
              {/if}
            </small>
          </dt>
          <dd>+{score.bonus} pts</dd>
        </div>
        <div class="subtotal"><dt>Subtotal</dt><dd>{subtotal} pts</dd></div>
        <div><dt>Ascension {run.ascension}</dt><dd class="highlight">×{multiplier}</dd></div>
        <div><dt>Final score</dt><dd class="highlight">{score.total} pts</dd></div>
      </dl>
    </section>
    <footer>
      <button class="action" onclick={() => navigate('menu')}>Main menu</button>
    </footer>
  {:else}
    <div class="game-selection-panel">
      <div class="run-summary" role="group" aria-label="Run summary">
        {#snippet summary(label: string, value: string, description: string)}
          {@const id = 'summary-' + label.replace(' ', '-')}
          <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard access to summary tooltips.) -->
          <div role="group" tabindex="0" aria-describedby={id} aria-label={label + ' ' + value}>
            <div class="summary-label">{label}</div>
            <div class="summary-value">{value}</div>
            <div class="summary-tip centered-tooltip" use:centerTooltip {id} role="tooltip">
              {description}
              {#if label === 'Ascension'}
                <ul>
                  {#each ascensionDescriptions as effect, level}
                    {#if level > 0 || ascension === 0}
                      <li class:applied={level <= ascension}>
                        <strong>Level {level}</strong> · {effect}
                      </li>
                    {/if}
                  {/each}
                </ul>
              {/if}
            </div>
          </div>
        {/snippet}
        {@render summary('Run length', length + ' Stages', "How many games you'll play this run.")}
        {@render summary('Ascension', 'Level ' + ascension, 'The difficulty modifiers applied to your run.')}
        {@render summary('Multiplier', settings.scorePercent / 100 + 'x', 'What your final score will be multiplied by.')}
        {@render summary('Mode', strippedMode ? 'Stripped' : 'Standard',
          strippedMode ? 'No relics or items, just play games and complete objectives.' : 'The standard RoR experience.')}
      </div>

      <div class="game-list-controls">
        <label class="game-search">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" />
          </svg>
          <input type="search" aria-label="Search games" placeholder="Search games" bind:value={gameSearch}
            oninput={() => gameGrid?.scrollTo(0, 0)} />
        </label>
        <div class="game-sort-controls">
          <select class="game-sort" aria-label="Sort games" bind:value={gameSort}
            onchange={() => reverseGameSort = false}>
            <option value="alphabetical">Alphabetical</option>
            <option value="most-played">{gameSort === 'most-played' && reverseGameSort ? 'Least played' : 'Most played'}</option>
            <option value="highest-winrate">{gameSort === 'highest-winrate' && reverseGameSort ? 'Lowest winrate' : 'Highest winrate'}</option>
          </select>
          <button class="reverse-game-sort" aria-label="Reverse sort order" aria-pressed={reverseGameSort}
            use:hoverText={'Reverse sort order'} onclick={() => reverseGameSort = !reverseGameSort}>
            <span aria-hidden="true">{(gameSort === 'alphabetical') !== reverseGameSort ? '↑' : '↓'}</span>
          </button>
        </div>
        <label class="select-all">
          <input type="checkbox" checked={pool.length === games.length}
            indeterminate={pool.length > 0 && pool.length < games.length}
            onchange={event => pool = event.currentTarget.checked ? [...games] : []} />
          {searchTerm ? 'Select all games' : 'Select all'}
        </label>
        <div class="game-selection-status" role="status">
          <strong>{pool.length} {pool.length === 1 ? 'game' : 'games'} selected</strong>
        </div>
      </div>

      <div class="grid game-grid" bind:this={gameGrid} role="region" aria-label="Available games">
        {#each displayedGames as game (game.id)}
          <GameCard {game} settings={gameSettings} selected={pool.includes(game)}
            toggle={() => pool = pool.includes(game) ? pool.filter(g => g !== game) : [...pool, game]} />
        {:else}
          <p class="no-games" role="status">No games found. Try another name.</p>
        {/each}
      </div>
      <footer class="game-selection">
        <div class="selection-settings">
          <button class="settings-trigger" aria-haspopup="dialog" onclick={() => runConfiguration?.showModal()}>Run settings</button>
          <GameSettings games={sortedGames} settings={gameSettings} save={saveGameSettings} storageError={gameSettingsError} />
        </div>
        <UpcomingGames />
        <button class="action" disabled={!pool.length} onclick={startSelectedRun}>Start Run</button>
      </footer>
    </div>

    <dialog class="run-configuration" bind:this={runConfiguration} aria-labelledby="run-configuration-title">
      <h2 id="run-configuration-title">Run settings</h2>
      <div class="run-setup">
        <div class="run-length">
          <div class="setup-heading">
            <small id="run-length-label">Run length</small>
          </div>
          <div class="length" role="group" aria-labelledby="run-length-label">
            {#each lengths as count}
              <button aria-pressed={length === count} onclick={() => length = count}>{count} stages</button>
            {/each}
          </div>
          <p><strong class="token-count">{tokens} {tokens === 1 ? 'retry' : 'retries'} <RetryToken /></strong>{#if !strippedMode}{' · '}<strong class="gold-amount">{startingGold} <GoldIcon /></strong> · <strong class="shop-count">{shopCount(length)} shops</strong>{/if}</p>
        </div>
        <div class="ascension">
          <div class="setup-heading">
            <small id="ascension-label">Ascension</small>
            <strong>×{settings.scorePercent / 100} final score</strong>
          </div>
          <div class="length" role="group" aria-labelledby="ascension-label">
            {#each levels as level}
              <button aria-pressed={ascension === level} onclick={() => ascension = level}>{level}</button>
            {/each}
          </div>
          <div aria-live="polite">
            <ol class="ascension-descriptions" start={ascension === 0 ? 0 : 1}>
              {#each ascensionDescriptions.slice(ascension === 0 ? 0 : 1, ascension + 1) as description}
                <li>{description}</li>
              {/each}
            </ol>
          </div>
        </div>
      </div>
      <div class="run-mode" role="group" aria-label="Run mode">
        <label><input type="radio" name="run-mode" value={false} bind:group={strippedMode} /> Standard mode</label>
        <label><input type="radio" name="run-mode" value={true} bind:group={strippedMode} /> Stripped mode</label>
      </div>
      <form method="dialog"><button class="action">Done</button></form>
    </dialog>
  {/if}
  {#if import.meta.env.VITE_SHOW_DEBUG_BUTTONS === 'true' && screen === 'play' && run && run.phase.kind === 'stage'}
    <InventoryTestButtons {run} />
  {/if}
</main>

<Feedback />

<style>
  main { --game-reveal-duration:.65s }
  main:not(.home) { padding-block:0 2.5svh }
  main.run-screen {
    --run-width:clamp(1000px,72%,1440px);
    --run-max-width:calc(100% - 48px);
    width:var(--run-width); max-width:var(--run-max-width); margin-inline:auto;
  }
  main.run-screen { padding-bottom:clamp(5px,1.25svh,12px) }
  header { flex-wrap:wrap; gap:0; padding-bottom:0 }
  .top-bar { display:contents }
  :is(.run-screen,.secondary-page) > header { border-bottom:0 }
  :is(.run-screen,.secondary-page) .top-bar {
    position:relative; display:flex; flex-wrap:wrap; align-items:center; width:100%; padding-bottom:1px;
  }
  :is(.run-screen,.secondary-page) .top-bar::before {
    content:''; position:absolute; inset:0 calc(50% - 50vw); z-index:-1; pointer-events:none;
    background:#100f2059; border-bottom:1px solid #403953;
  }
  main.reward-spacing { padding-bottom:2.5svh }
  .game-heading { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:start; width:100%; column-gap:clamp(8px,2vw,16px) }
  .game-title h1 { margin-block:0 }
  .game-title.shop-heading { flex-wrap:wrap; gap:8px 32px }
  .game-heading:has(.shop-heading) { align-items:center }
  .game-heading .route { margin-top:10px }
  .shop-heading + .route { margin-top:0 }
  .stage-header .bars { min-height:50px }
  .stage-header :global(.inventory-panel) { flex-wrap:nowrap; overflow-x:auto; scrollbar-width:none }
  .stage-header :global(.inventory-panel > *) { flex-shrink:0 }
  .stage-header :global(.inventory-panel > small) { width:auto }
  .stage { margin:6px 0 12px; row-gap:8px }
  .stage > section { gap:0; min-width:0 }
  .stage > section .slot + .slot { border-top:1px solid #544669 }
  header.stage-header { margin-bottom:8px }
  .bars { display:flex; justify-content:flex-start; gap:10px; width:100%; min-width:0; order:4 }
  .bars :global(.inventory-panel) { min-width:0; max-width:100% }
  .loot-actions { justify-content:flex-end }
  .reward-actions { border-top:0; padding-top:0 }
  .loot,.reward-actions { animation:reward-fade-in .3s ease-out }
  @keyframes reward-fade-in { from { opacity:0 } to { opacity:1 } }
  .completion { display:grid; justify-items:center; text-align:center; line-height:1.25 }
  .completion h1 { margin:0; font-size:clamp(22px,4svh,32px); letter-spacing:.05em }
  .completion .final { font:700 clamp(52px,9svh,80px)/1 Georgia,serif; color:#ffe066; text-shadow:0 3px #803f42 }
  .completion small { margin:2px 0 5px; font-family:Consolas,monospace }
  .completion p { margin:0 }
  .run-end { width:min(100%,600px); margin:auto; padding:6px 16px; gap:2px }
  .run-end h2 { margin:0; font-size:18px }
  .run-end dl,.run-end dd { margin:0 }
  .run-end dl > div { display:flex; justify-content:space-between; align-items:center; gap:10px; padding:3px 0 }
  .run-end dl > div:not(.subtotal) + div { border-top:1px solid #544669 }
  .run-end dd { font:700 16px Consolas,monospace; white-space:nowrap }
  .run-end small { display:flex; align-items:center; gap:6px; letter-spacing:0; text-transform:none }
  .run-end .highlight { color:#ffe066 }
  .run-end + footer { justify-content:center; border-top:0; padding:8px 0 0 }
  .personal-best { display:inline-flex; align-items:center; gap:6px; color:#ffd276; font-weight:700 }
  .personal-best::before {
    content:''; flex:none; width:16px; height:16px; background:currentColor;
    clip-path:polygon(43.75% 0,56.25% 0,56.25% 18.75%,62.5% 18.75%,62.5% 37.5%,100% 37.5%,
      100% 50%,87.5% 50%,87.5% 56.25%,75% 56.25%,75% 68.75%,81.25% 68.75%,81.25% 93.75%,
      68.75% 93.75%,68.75% 87.5%,56.25% 87.5%,56.25% 75%,43.75% 75%,43.75% 87.5%,
      31.25% 87.5%,31.25% 93.75%,18.75% 93.75%,18.75% 68.75%,25% 68.75%,25% 56.25%,
      12.5% 56.25%,12.5% 50%,0 50%,0 37.5%,37.5% 37.5%,37.5% 18.75%,43.75% 18.75%);
  }
  .target-button { background:#303030; border-color:#888; color:#fff }
  .curse .target-button { background:#323234; border-color:#69696d; color:#ceced2 }
  .target-button:enabled:is(:hover,:focus-visible) { background:#444; border-color:#ccc }
  .modifier-actions { display:flex; justify-self:end; gap:4px; max-width:100%; overflow-x:auto; scrollbar-width:none }
  .modifier-actions button { min-height:30px; padding:3px 10px; font-size:14px; white-space:nowrap }
  .blessing-content.selectable { display:grid; grid-template-columns:minmax(0,1fr) fit-content(42%); align-items:center; gap:6px }
  .target-warning { color:#ffd276; font-size:14px }
  .curse,.blessing { display:grid; grid-template-columns:minmax(0,1fr); align-items:center; gap:12px; min-height:42px; padding:5px 16px 5px 12px; margin:5px 0; border-radius:0 }
  .with-modifier-art { grid-template-columns:30px minmax(0,1fr); column-gap:14px }
  article.curse {
    grid-auto-flow:column; grid-auto-columns:auto;
    --modifier-color:#ff897e; color:var(--modifier-color); background:#401b29cc; border:1px solid #734552; border-left:4px solid #ff8079;
  }
  article.blessing { --modifier-color:#9df2d0; background:#17372fcc; border:1px solid #416958; border-left:4px solid #78e4ba }
  .modifier-description { display:flex; align-items:baseline; gap:14px; color:#fff }
  .modifier-description small { flex:none; margin:0; color:var(--modifier-color); font-size:15px; letter-spacing:1.5px }
  .curse-points,.variant-chosen { text-align:right; font:700 16px/1.3 Consolas,"Segoe UI",system-ui,sans-serif }
  .curse-points { white-space:nowrap }
  @media(max-width:650px) {
    article.curse,article.blessing { padding-inline:10px; row-gap:4px; grid-auto-flow:row }
    .modifier-description { display:block }
    .modifier-description small { display:inline; margin-right:8px; font-size:13px }
    .curse-points,.variant-chosen { font-size:14px }
    article.curse:has(.modifier-actions) { grid-auto-flow:column }
    .curse-points { grid-column:1 / -1 }
  }
  .modifier-art { display:grid; align-self:center; --normalized-icon-size:30px }
  .modifier-art.upside-down { transform:rotate(180deg) }
  .blessing-content { min-width:0 }
  .variant-choice { display:grid; grid-template-columns:minmax(0,1fr) fit-content(42%); align-items:center; gap:12px }
  .variant-chosen { margin:0 }
  .blessing-choices { display:grid; gap:10px; margin:12px 0 0 }
  .blessing-choices button {
    width:100%; min-height:44px; padding:9px 12px; font:inherit; text-align:left;
  }
  .blessing-choices p { margin:0 }
  .loot { width:max-content; min-width:min(100%,560px); max-width:100%; margin-inline:auto;
    grid-template-columns:minmax(0,1fr); gap:0; padding:4px 16px; text-align:center }
  .gold-amount { color:#ffd276 }
  .reward { display:flex; align-items:center; justify-content:safe center; gap:10px; padding:7px 0;
    white-space:nowrap; overflow-x:auto; border-top:1px solid #403953 }
  .reward > :global(:first-child) { flex:none }
  .reward:first-child { border-top:0 }
  .reward small:has(+ strong) { margin-right:6px }
  .reward small[data-kind=curse] { color:#78e4ba }
  .reward small[data-kind=blessing] { color:#ff897e }
  .reward p { display:inline; margin:0 0 0 6px; font-size:14px }
  .game-title h1.starter-title { font-size:clamp(22px,3vw,30px); white-space:normal }
  .reward-item-actions { display:flex; align-items:center; gap:8px }
  .reward-item-actions button { white-space:nowrap }
  .game-title { min-height:54px; display:flex; align-items:center; gap:clamp(8px,2vw,16px); min-width:0; container-type:inline-size }
  .game-title h1 { min-width:0; font-size:clamp(18px,7cqi,46px); white-space:nowrap }
  .game-rules { position:relative; flex:none; white-space:nowrap }
  .modifier-counts { display:flex; flex:none; gap:10px; font:700 16px Consolas,"Segoe UI",system-ui,sans-serif }
  .modifier-counts span { display:flex; align-items:center; gap:3px }
  @container (max-width:520px) {
    .game-title h1:has(~ .modifier-counts) { flex-basis:100% }
  }
  .game-title:has(.modifier-counts) { flex-wrap:wrap; row-gap:4px }
  @media(max-width:650px) {
    .game-heading { grid-template-columns:minmax(0,1fr) }
  }
  .game-rules button,.variant-choice :global(.variant-trigger) {
    padding:7px 10px; border:1px solid #8062a3; border-radius:4px;
    background:#281e39; color:#d6b5ff; font:700 clamp(12px,2vw,14px) Consolas,"Segoe UI",system-ui,sans-serif;
  }
  .game-rules button:hover { background:#3b2954; transform:none }
  .variant-choice :global(.variant-trigger) { background:#15332a; border-color:#509c7b; color:#9df2c4 }
  .variant-choice :global(.variant-trigger:enabled:hover) { background:#22503d }
  @media(max-width:650px) {
    .game-title h1 { font-size:clamp(18px,6.5cqi,30px); line-height:1.05 }
    .game-rules button { padding-block:3px; line-height:1.2 }
    .game-heading .route { grid-row:1; margin:0 0 4px }
    .game-title { min-height:32px }
  }
  .game-rules-tooltip.centered-tooltip {
    display:none; position:absolute; top:100%; z-index:5;
    width:min(340px, calc(100vw - 24px)); max-height:50vh; overflow:auto;
    line-height:1.4; text-align:left; white-space:pre-wrap; overflow-wrap:anywhere;
  }
  .game-rules:hover .game-rules-tooltip,
  .game-rules:focus-within .game-rules-tooltip { display:block }
  .slot { display:grid }
  .game-slot { min-height:206px }
  .home { width:min(1140px,90%); display:grid; min-height:100dvh; align-content:center; padding-block:20px }
  .brand { font:900 clamp(19px,3vw,29px) Georgia,serif; color:#ffdb91; text-shadow:0 3px #985833; letter-spacing:-.025em; text-align:left }
  nav { display:flex; flex-wrap:wrap; align-self:stretch; margin-left:auto }
  .secondary-page { text-align:center }
  .secondary-page > header {
    --header-width:min(clamp(1000px,72vw,1440px), 100vw - 48px);
    margin-inline:calc(50% - var(--header-width) / 2);
    justify-content:flex-start; margin-bottom:0;
  }
  .secondary-page nav { margin:0; justify-content:flex-start }
  header :is(.brand,nav button) {
    align-self:stretch; min-height:56px; padding:10px clamp(10px,2vw,22px);
    border:0; border-radius:0; white-space:nowrap;
    transition:background-color .16s,box-shadow .16s,color .16s;
  }
  header :is(.brand,nav button):is(:hover,:focus-visible) {
    transform:none; filter:none; color:#ffe3a5; background-color:#ffd27620;
    box-shadow:inset 0 0 22px #ffd27621,0 0 16px #ffc96812;
  }
  header :is(.brand,nav button):focus-visible { outline-offset:-3px }
  nav button { font-family:Consolas,"Segoe UI",system-ui,sans-serif }
  .game-selection-panel {
    display:flex; flex:1; flex-direction:column; min-height:0;
  }
  .run-summary { font-family:Consolas,"Segoe UI",system-ui,sans-serif }
  .selection-settings { display:flex; gap:8px; flex-wrap:wrap }
  .run-summary {
    position:relative;
    display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px;
    margin-bottom:6px; padding:5px 16px; background:#211e2e; border:1px solid #3d384c; border-radius:6px;
    text-align:center; line-height:1.3;
  }
  .run-summary > div { position:relative }
  .summary-label { color:#c8c3d1; font-size:16px; font-weight:700 }
  .summary-value { font-weight:700; font-size:17px; color:#f4edf5 }
  .summary-tip {
    visibility:hidden; position:absolute; top:calc(100% + 1px); z-index:8;
    width:min(320px,calc(100vw - 24px));
    font:14px/1.4 "Segoe UI",system-ui,sans-serif;
  }
  .run-summary > div:is(:hover,:focus-visible) .summary-tip { visibility:visible }
  .summary-tip ul { list-style:none; text-align:left; padding:0; margin:8px 0 0; color:#c8c3d1 }
  .summary-tip li + li { margin-top:5px }
  .summary-tip .applied { color:#ffd276 }
  .select-all input {
    appearance:none; margin:0; width:16px; height:16px; border-radius:0;
    background:#191725; border:1px solid #93899f; cursor:pointer;
  }
  .select-all input:is(:checked,:indeterminate) { background:#ffd276; border-color:#ffd276 }
  .select-all input:is(:checked,:indeterminate)::before {
    content:''; display:block; width:9px; margin:6px auto; border-bottom:2px solid #291d23;
  }
  .select-all input:checked:not(:indeterminate)::before {
    width:8px; height:4px; border-left:2px solid #291d23; margin-top:3px; transform:rotate(-45deg);
  }
  @media (forced-colors:active) { .select-all input { appearance:auto } }
  .game-list-controls {
    display:flex; flex-wrap:wrap; align-items:center; gap:8px 14px;
    padding-bottom:4px; border-bottom:1px solid #403b4e;
  }
  .select-all,.run-mode label { display:inline-flex; align-items:center; gap:6px; cursor:pointer }
  .select-all input,.run-mode input { accent-color:#ffd276 }
  .game-sort-controls { display:flex; align-items:stretch; gap:4px }
  .game-search { position:relative; flex:0 1 185px; max-width:100%; min-width:0 }
  .game-search svg { position:absolute; left:9px; top:50%; transform:translateY(-50%); color:#ffd276; pointer-events:none }
  .game-search input,.game-sort,.reverse-game-sort,.select-all {
    max-width:100%; padding:4px 7px; color:inherit; font:inherit; font-size:14px;
    background:#191725; border:1px solid #373244; border-radius:0;
  }
  .select-all { color:#ffd276; border:0; background:none; padding-inline:0 }
  .game-search input { width:100%; padding-left:32px; color-scheme:dark }
  .game-search input::placeholder { color:#c8c3d1 }
  .game-search input:focus,.game-sort:focus-visible,.reverse-game-sort:focus-visible { outline:1px solid #ffd276; outline-offset:-1px }
  .no-games { grid-column:1/-1; text-align:center; color:#c8c3d1 }
  .reverse-game-sort { min-width:28px; color:#ffd276 }
  .reverse-game-sort[aria-pressed=true] { background:#332a3a; border-color:#79603f }
  .game-selection-status { flex:1 1 155px; text-align:right; color:#e8e1ef; font-size:14px }
  .run-configuration {
    width:min(440px, calc(100% - 24px)); max-height:calc(100dvh - 24px); overflow:auto;
    padding:12px 20px;
  }
  .run-configuration h2 { margin:0 0 14px }
  .ascension,.run-mode { border-top:1px solid #504267; padding-top:14px }
  .run-mode { display:flex; flex-direction:column; align-items:flex-start; gap:10px; margin-top:14px; font-size:14px }
  .run-mode input { margin:0 }
  @media(max-width:600px) {
    .game-search input { font-size:16px }
    .run-summary { grid-template-columns:repeat(2,minmax(0,1fr)) }
    .game-selection-status { flex-basis:100%; text-align:left }
  }
  nav button[aria-current="page"] { color:#ffd276 }
  .hud { flex:1 0 auto; min-width:0; display:flex; justify-content:space-evenly;
    align-items:center; gap:6px 12px; padding:10px 8px }
  .hud { align-self:stretch }
  .top-items { display:grid; align-self:stretch; align-items:center; min-width:0; max-width:44% }
  .bars { padding-top:8px }
  @media(min-width:981px) {
    .stage-header .top-bar { flex-wrap:nowrap }
  }
  @media(max-width:980px) {
    .top-items { order:2; flex:0 0 100%; max-width:none }
    .top-items :global(.inventory-panel) { justify-content:safe center; text-align:center }
  }
  @media(max-width:730px) {
    .hud { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); flex-basis:0 }
  }
  @media(max-width:600px) {
    header .hud { order:1; flex:0 0 100%; min-width:0; border-top:1px solid #403953 }
  }
  .hud > div,.hud-detail button { display:flex; align-items:center; justify-content:center; gap:10px }
  .bars :global(.inventory-panel:not(.icons-only)) { border:1px solid #68547f; border-radius:8px; background:#242039cc }
  .hud-detail { position:relative }
  .hud-detail button { padding:0; text-align:center; cursor:help }
  .hud-detail button:enabled:hover { transform:none }
  .hud-detail .centered-tooltip { display:none; position:absolute; top:100%; z-index:6; width:min(320px,89vw); list-style:disc; text-align:left;
    margin:0 }
  #level-effects { padding-left:26px }
  .hud-detail li + li { margin-top:6px }
  #level-effects .score-multiplier { color:#ffd276 }
  .hud-detail:is(:hover,:focus-within) .centered-tooltip { display:block }
  #stage-scores { width:min(370px,89vw) }
  #stage-scores li { display:flex; justify-content:space-between; gap:12px }
  #stage-scores b { color:#ffd276; white-space:nowrap; font-variant-numeric:tabular-nums }
  .hud small, .top-items :global(.inventory-panel > small) { font-size:16px; letter-spacing:1px }
  .hud strong { font:700 18px/1.2 Consolas,"Segoe UI",system-ui,sans-serif; letter-spacing:0; color:#fff6df }
  .hud div:last-child strong { color:#ffda86 }
  .hud-amount { display:inline-flex; align-items:center; gap:6px }
  .hud-coin { display:inline-grid; place-items:center; width:20px; height:20px; font-size:19px; line-height:1 }
  .settings-panel { --setting-gap:16px; text-align:left; margin-block:var(--setting-gap);
    padding:var(--setting-gap) clamp(14px,3vw,24px); border-radius:9px; background:#1b172b }
  .settings-panel section { display:block }
  .settings-panel section + section { margin-top:var(--setting-gap); padding-top:var(--setting-gap); border-top:1px solid #625276 }
  .settings-panel [role=alert] { margin:var(--setting-gap) 0 0 }
  .settings-panel h2 { margin:0; font-size:1.3rem; color:#ffd276 }
  .choices { display:flex; flex:none; gap:3px }
  .choices button { width:clamp(42px,8vw,58px); padding:6px 0; border-radius:6px; font-weight:650; color:#b6abc8 }
  .choices button[aria-pressed=true] { background:#403454; color:#fff6df }
  .choices button:enabled:is(:hover,:active) { transform:none; color:#ffe3a9 }
  @media(max-width:730px), (min-width:901px) and (max-width:1050px) {
    .hud { column-gap:8px; padding-inline:4px }
    .hud strong { font-size:16px }
    .hud > div,.hud-detail button { gap:8px }
    .hud-amount { gap:4px }
  }
  [role=alert] { color:#ff998b; margin-bottom:18px }
  .run-setup { display:grid; gap:14px; color:#cfbfdc; font-size:14px }
  .run-length,.ascension { display:grid; gap:10px; min-width:0; container-type:inline-size }
  .setup-heading { display:flex; align-items:center; justify-content:space-between; gap:4px 8px;
    flex-wrap:wrap; line-height:20px }
  .setup-heading > *, .run-setup p { text-box:trim-both cap alphabetic }
  .setup-heading small { font-size:inherit; line-height:inherit }
  .length { display:grid; gap:5px }
  .run-length .length { grid-template-columns:repeat(3,minmax(0,1fr)) }
  .ascension .length { grid-template-columns:repeat(6,minmax(0,1fr)) }
  .length button { min-height:32px; padding:4px 0; font-weight:700; border:1px solid #514466; border-radius:0; background:#252232 }
  .run-setup button:is(:hover,:active) { transform:none }
  .ascension strong { color:#ffd276 }
  .run-setup p { margin:0; padding-inline:5px; line-height:20px }
  .run-length p { text-align:center; font-size:13px }
  .ascension [aria-live] { font-size:13px; line-height:1.4 }
  .ascension-descriptions { margin:0; padding-inline:21px 5px }
  .ascension-descriptions li + li { margin-top:4px }
  .token-count,.ascension-descriptions[start="1"] { color:#ff998b }
  .shop-count { color:#a5d4ff }
  .length [aria-pressed=true] { background:#544669; border-color:#a38acb; color:#effaf5 }
  .grid { margin:18px 0 }
  main.game-setup { display:flex; flex-direction:column; height:100svh; overflow-y:clip;
    padding-bottom:max(clamp(3px, .5svh, 6px), env(safe-area-inset-bottom)) }
  .game-setup > header { flex:none; margin-bottom:8px }
  .run-summary,.game-list-controls,.game-selection { flex:none }
  .game-grid {
    --game-row:134px;
    flex:1; min-height:0; margin:2px 0; padding:4px;
    grid-template-columns:repeat(4,minmax(0,1fr));
    grid-auto-rows:var(--game-row);
    gap:9px; align-content:start;
    overflow-x:hidden; overflow-y:auto; overscroll-behavior-y:contain; scrollbar-width:none;
  }
  .game-grid::-webkit-scrollbar { display:none }
  .game-grid :global(button.card) {
    border-radius:0; background:#252232cc; box-shadow:none;
    grid-template-columns:minmax(0,1fr); justify-content:stretch;
    min-width:0; padding:5px; gap:4px; scroll-margin:5px;
  }
  .game-grid :global(.game-icon), .game-grid :global(button svg) { max-width:100% }
  .game-grid :global(button strong) { font-size:clamp(11px, 2.2vw, 16px); line-height:1.1 }
  .game-grid :global(button:is(:hover,:active)) { transform:none }
  .game-grid :global(button[aria-pressed="false"]:hover) { filter:grayscale(1) brightness(1.1) }
  @media(max-width:650px) { .game-grid { --game-row:104px; grid-template-columns:repeat(2,minmax(0,1fr)) } }
  .game-selection { position:sticky; bottom:0; z-index:1; display:grid;
    grid-template-columns:minmax(0,1fr) auto minmax(0,1fr); align-items:center; gap:8px;
    margin:0; padding:4px 0 5px }
  .game-selection > .action { margin-left:auto }
  @media(max-width:660px) {
    .game-selection { grid-template-columns:1fr; justify-items:center }
    .selection-settings { justify-content:center }
    .game-selection > .action { margin-left:0 }
  }
  .action { flex-shrink:0 }
  .game-setup .length button[aria-pressed=true] {
    font-family:Consolas,"Segoe UI",system-ui,sans-serif; font-weight:bold
  }
  .route { display:flex; align-items:center; margin-left:auto }
  .route i { width:20px; height:2px; background:#68547f }
  .route > span { position:relative; border:1px solid #68547f; border-radius:50%; width:40px; text-align:center; font:bold 18px/38px "Segoe UI",system-ui,sans-serif; background:#1a162ccc }
  .game-heading .route > span { width:clamp(22px,5.5vw,34px); font-size:clamp(11px,2.7vw,16px); line-height:calc(clamp(22px,5.5vw,34px) - 2px) }
  .game-heading .route i { width:clamp(5px,1.7vw,16px) }
  .route .here { background:#ffcf75; color:#191326; box-shadow:0 0 18px #ffcf7544 }
  .route .cleared { color:#80edc4; border-color:currentColor }
  .route .cleared + i { background:#80edc4 }
  .stage-game-name {
    visibility:hidden; position:absolute; top:100%; z-index:2; width:max-content;
    max-width:40vw; font:600 14px/1.4 "Segoe UI",system-ui,sans-serif;
  }
  .centered-tooltip { left:50%; text-align:center;
    translate:clamp(calc(-1 * var(--space-left, 50%)), -50%, calc(var(--space-right, 50%) - 100%)) }
  .cleared:hover .stage-game-name { visibility:visible }
  .played-games li > strong { display:block; margin-top:5px; text-align:center; font:700 clamp(11px,2.5vw,16px)/20px Consolas,monospace }
  .played-games { --arrow-space:clamp(12px,4vw,32px); display:flex; justify-content:center; gap:var(--arrow-space);
    list-style:none; margin:8px 0; padding:0; animation:arrive .28s ease-out }
  .played-games li { position:relative; flex:1 1 92px; min-width:0; max-width:clamp(60px,11svh,92px) }
  .game-arrow { position:absolute; right:100%; top:calc(50% - 12.5px); translate:0 -50%; width:var(--arrow-space);
    color:#cfb6ff; text-align:center; font-size:clamp(12px,3vw,20px) }

</style>
