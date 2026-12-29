<script lang="ts">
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
  import { discardInventoryItem } from './engine/objectives'
  import { choosePrimaryVariant, primaryVariants, reduceSecondary, reductionTargets } from './engine/blessings'
  import { modifierStacks } from './engine/modifiers'
  import { blessingRerollTargets, rerollBlessedSecondary, temporaryObjectiveBonuses } from './engine/objectives'
  import PrimaryVariantPicker from './components/PrimaryVariantPicker.svelte'
  import GameSettings from './components/GameSettings.svelte'
  import { applyGameSettings, gameSettingsKey, readGameSettings, type GameSettings as GameSettingsData } from './stores/gameSettings'
  import NormalizedIcon from './components/NormalizedIcon.svelte'
  import ItemDescription from './components/ItemDescription.svelte'
  import ItemIcon from './components/ItemIcon.svelte'
  import PixelSprite from './components/PixelSprite.svelte'
  import GoldIcon from './components/GoldIcon.svelte'
  import RetryToken from './components/RetryToken.svelte'
  import InventoryBar from './components/InventoryBar.svelte'
  import InventoryTestButtons from './components/InventoryTestButtons.svelte'
  import Landscape from './components/Landscape.svelte'
  import MainMenu from './components/MainMenu.svelte'
  import Records from './components/Records.svelte'
  import Stats from './components/Stats.svelte'
  import HistorySettings from './components/HistorySettings.svelte'
  import RunRecap from './components/RunRecap.svelte'
  import { openSave, record, revealStage, type Entry } from './stores/saves'
  import RelicCard from './components/RelicCard.svelte'
  import { capacity, chooseStarter, curseValue, discardRelic, owns, relicDiscardReason, resolveGift } from './engine/relics'
  import { levels, rules, startingRetries, type Ascension } from './data/ascensions'
  import GameCard from './components/GameCard.svelte'
  import { difficultyIcon, gameAssets, gameIcon, primaryArtworkFor } from './data/gameAssets'
  import { multiplierIcon, setupIcons } from './data/runArtwork'
  import { createArtworkPreloader } from './preloadArtwork'
  import Shop from './components/Shop.svelte'
  import { openChest, collect, leaveShop, takeChestItem } from './engine/rewards'
  import { hasShop, shopCount } from './engine/shop'
  import ObjectiveCard from './components/ObjectiveCard.svelte'
  import { games } from './data/games'
  import Consumables from './components/Consumables.svelte'
  import type { Game, RunLength } from './types/run'
  import { createRun, remainingRetries, retryValue, finalize, retry, review, roundPointsUp, startingGold, totals, type Run, snowballPercent } from './engine/run'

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
    if (next === screen) return
    if ((next === 'records' || next === 'stats' || next === 'settings') && (screen === 'menu' || screen === 'play')) {
      back = screen
    }
    screen = next
    pendingFinish = null
    confirmAbandon = false
  }

  function replaceHistory(entries: Entry[]) {
    if (!save && entries.length) throw new Error('Storage unavailable')
    save?.write({ active: run?.phase.kind === 'finished' ? null : run, history: entries, backgroundCycles })
    history = entries
  }

  function toggleSetting(name: 'reduced' | 'quiet') {
    const value = name === 'reduced' ? !reduced : !quiet
    if (name === 'reduced') reduced = value
    else quiet = value
    try { localStorage.setItem('ror.' + name, String(value)) }
    catch { preferenceError = true }
  }
  let confirmAbandon = $state(false)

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
  const centerStageProgress = $derived(view === 'starter' || view === 'chest' || view === 'loot' || view === 'shop')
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
    const next = finalize(active)
    if (next.phase.kind === 'finished') {
      const entry = record(next)
      runPlace = 1 + history.filter(previous => previous.length === entry.length &&
        previous.score.total >= entry.score.total).length
      history = [entry, ...history]
    }
    run = next
    confirmAbandon = false
  }
  let current = $derived(run && review(run))
  $effect(() => {
    const stage = current?.stage
    if (view !== 'stage' || !stage || stage.revealedSlots) return
    const timer = window.setTimeout(() => {
      if (view === 'stage' && run && current?.stage === stage && !stage.revealedSlots) {
        revealStage(stage, backgroundCycles, run.wallet)
      }
    }, 4000)
    return () => window.clearTimeout(timer)
  })
  let visibleGame = $derived(current?.stage.revealedSlots ? current.stage.game : undefined)
  const stageGame = $derived(current?.stage.game)
  const stageGameData = $derived(stageGame && (games.find(game => game.id === stageGame.id) ?? stageGame))
  const stagePrimaryArtwork = $derived(stageGameData && primaryArtworkFor(stageGameData))
  const visibleGameData = $derived(visibleGame && stageGameData)
  const visibleAssets = $derived(visibleGame && gameAssets(visibleGame.id))
  const backgroundCount = $derived(visibleAssets?.backgrounds.length ?? 0)
  const backgroundIndex = $derived(backgroundCount ? (current?.stage.backgroundSequence ?? 0) % backgroundCount : 0)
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
        {#if result}<span class="stage-game-name centered-tooltip" use:centerTooltip aria-hidden="true">{result.game}</span>{/if}
      </span>
    {/each}
  </div>
{/snippet}

<svelte:head>
  <title>{screen === 'menu' ? 'RoR – Roguelike of Roguelikes' : `Roguelike of Roguelikes · ${screen === 'play' ? visibleGame?.name ?? run?.phase.kind ?? 'Run setup' : screen}`}</title>
</svelte:head>
<main class:reduced class:quiet class:home={screen === 'menu'} class:game-setup={view === 'setup'}
  class:run-screen={screen === 'play' && !!run} class:chest-spacing={view === 'chest' || view === 'loot'}>
  <Landscape bright={screen === 'menu'} stage={screen === 'play'} tint={screen === 'play' ? visibleGame?.color : undefined}
    background={screen === 'play' ? stageBackground : undefined} />
  {#if screen !== 'menu'}
    <header class:stage-header={(screen === 'play' && !!current) || centerStageProgress}>
      <button class="brand" aria-label="Roguelike of Roguelikes main menu" onclick={() => navigate('menu')}>RoR</button>
      {#if screen === 'play' && run && score && run.phase.kind !== 'finished'}
        {@const activeRules = rules(run.ascension)}
        <div class="run-header">
          <div class="hud" class:stripped-hud={run.strippedMode}>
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
            <div><small>Retry tokens</small><strong class="hud-amount">{remainingRetries(run)}<span class="hud-coin"><RetryToken /></span></strong>
            </div>
            {#if !run.strippedMode}
              <div><small>Gold</small><strong class="hud-amount">{run.wallet.gold}<span class="hud-coin"><GoldIcon /></span></strong></div>
            {/if}
          </div>
          {#if run.phase.kind !== 'stage' && !centerStageProgress}{@render stageProgress(run)}{/if}
        </div>
      {/if}
      <nav aria-label="Main navigation">
        {#if screen === 'play' && run && run.phase.kind !== 'finished'}
          <div class="abandon">
            {#if confirmAbandon}
              <p>Are you sure?</p>
              <button onclick={() => confirmAbandon = false}>Keep playing</button>
              <button onclick={() => { run = null; navigate('menu') }}>Discard run</button>
            {:else}
              <button onclick={() => confirmAbandon = true}>Abandon run</button>
            {/if}
          </div>
        {/if}
        {#if screen !== 'play' && back === 'play'}
          <button onclick={() => navigate('play')}>Back</button>
        {/if}
        <button aria-current={screen === 'records' ? 'page' : undefined} onclick={() => navigate('records')}>Run History</button>
        <button aria-current={screen === 'stats' ? 'page' : undefined} onclick={() => navigate('stats')}>Stats</button>
        <button aria-current={screen === 'settings' ? 'page' : undefined} onclick={() => navigate('settings')}>Settings</button>
        <button onclick={() => navigate('menu')}>Menu</button>
      </nav>
      {#if screen === 'play' && run && (!run.strippedMode || run.wallet.relics.length || run.wallet.inventory.length)}
        {@const canDiscard = run.phase.kind !== 'finished'}
        <div class="bars">
          {#if !run.strippedMode || run.wallet.relics.length}
            <InventoryBar label="Relics" items={run.wallet.relics} slots={1}
              discard={canDiscard ? index => { if (run) discardRelic(run, index) } : undefined}
              discardReason={canDiscard ? index => run ? relicDiscardReason(run.wallet, index) : undefined : undefined} />
          {/if}
          {#if !run.strippedMode || run.wallet.inventory.length}
            <InventoryBar label="Items" items={run.wallet.inventory} slots={capacity(run.wallet)}
              discard={canDiscard ? index => { if (run) discardInventoryItem(run, index) } : undefined} />
          {/if}
        </div>
      {/if}
    </header>
    {#if centerStageProgress && run}
      <div class="interlude-progress">{@render stageProgress(run)}</div>
    {/if}
  {/if}
  {#if warning}<p role="alert">{warning}</p>{/if}
  {#if screen === 'menu'}
    <MainMenu {run} prepareSetup={() => preloadArtwork([], backgroundCycles, true)}
      play={() => navigate('play')} start={() => { run = null; navigate('play') }}
      records={() => navigate('records')} stats={() => navigate('stats')} settings={() => navigate('settings')} />
  {:else if screen === 'settings'}
    <h1>Settings</h1>
    <section class="results settings-section" aria-labelledby="display-heading">
      <h2 id="display-heading">Display</h2>
      <div class="display-controls">
        <button class="setting" aria-pressed={reduced} onclick={() => toggleSetting('reduced')}>Reduced Motion <strong>{reduced ? 'On' : 'Off'}</strong></button>
        <button class="setting" aria-pressed={quiet} onclick={() => toggleSetting('quiet')}>Dim scenery <strong>{quiet ? 'On' : 'Off'}</strong></button>
      </div>
      {#if preferenceError}<p role="alert">Preferences are temporary in this browser.</p>{/if}
    </section>
    <section class="results settings-section" aria-labelledby="data-heading">
      <h2 id="data-heading">Run Data &amp; Stats</h2>
      <HistorySettings {history} {replaceHistory} {canImport} />
    </section>
  {:else if screen === 'records'}
    <Records {history} />
  {:else if screen === 'stats'}
    <Stats {history} />
  {:else if run && run.phase.kind === 'starter'}
    {@const active = run}
    <small>{active.length} games · Starting relic</small>
    <h1 class="starter-title">Choose your starting relic</h1>
    <div class="grid">
      {#each run.phase.choices as relic}
        <RelicCard {relic} choose={() => chooseStarter(active, relic.name)} />
      {/each}
    </div>
  {:else if run && run.pendingGift}
    {@const active = run}
    <small>Traveling Merchant’s Tote · Gift</small>
    <h1><ItemIcon item={run.pendingGift} /> {run.pendingGift.name}</h1>
    <p><ItemDescription description={run.pendingGift.description} /></p>
    <section class="results">
      {#if active.wallet.inventory.length < capacity(active.wallet)}
        <button class="action" onclick={() => resolveGift(active, active.wallet.inventory.length)}>Take gift</button>
      {:else}
        {#each active.wallet.inventory as item, i}
          <button class="retry" onclick={() => resolveGift(active, i)}>Replace {item.name}</button>
        {/each}
      {/if}
      <button class="action" onclick={() => resolveGift(active)}>Decline gift</button>
    </section>
  {:else if run && run.phase.kind === 'chest'}
    {@const active = run}
    <div class="treasure">
      <small>Stage {run.results.length} complete</small>
      <h1>Reward chest</h1>
      <div class="chest-sprite"><PixelSprite path="icons/chest.png" size="164px" /></div>
      <button class="action" onclick={() => openChest(active)}>Open chest</button>
    </div>
  {:else if run && run.phase.kind === 'loot'}
    {@const active = run}
    {@const loot = run.phase}
    {@const inventoryFull = active.wallet.inventory.length >= capacity(active.wallet)}
    <section class="loot" aria-live="polite">
      <h1>Stage {run.results.length} rewards</h1>
      <div class="reward">
        <GoldIcon size={32} />
        <div><small>Gold</small> <strong class="gold-amount">+{loot.gold}</strong></div>
      </div>
      {#each [loot.relic, loot.consumable] as item, i}
        {#if item}
          <div class="reward" class:pending-chest-item={i === 1 && loot.overflow}>
            <ItemIcon {item} size={32} />
            <div><small>{item.kind === 'relic' ? 'Relic' : 'Item'}</small> <strong>{item.name}</strong>
              <p><ItemDescription description={item.description} /></p>
            </div>
            {#if i === 1 && loot.overflow}
              <div class="chest-item-actions">
                {#if inventoryFull}
                  <p>Inventory full! Discard an item to make space.</p>
                {/if}
                <button class="retry" disabled={inventoryFull} onclick={() => takeChestItem(active)}>Take item</button>
              </div>
            {/if}
          </div>
        {/if}
      {/each}
      {#each active.stages[active.results.length]?.modifiers ?? [] as modifier}
        <div class="reward">
          <PixelSprite path={'icons/' + modifier.kind + '.png'} size="32px" />
          <div><small>{modifier.kind}</small>
            <p>Revealed in the next stage.</p>
          </div>
        </div>
      {/each}
    </section>
    <footer class="loot-actions reward-actions">
      <button class="action" onclick={() => collect(active)}>
        {hasShop(run.length, run.results.length) ? 'Visit shop' : 'Next stage'} →
      </button>
    </footer>
  {:else if run && run.phase.kind === 'shop'}
    {@const active = run}
    <Shop bind:run leave={() => leaveShop(active)} />
  {:else if run && current}
    {@const active = run}
    <small class="stage-attempt">Stage {active.results.length + 1} / {active.stages.length} · Attempt {active.attempt.number}</small>
    {@const stage = current.stage}
    {@const lastStage = active.results.length + 1 === active.stages.length}
    {@const rulesDescription = visibleGame && rulesForGame(visibleGame)}
    <div class="game-heading">
      <div class="game-title">
        <h1 use:fitGameTitle aria-live="polite" class:stage-revealed={!!visibleGame}>
          <span>{visibleGame?.name ?? 'Unknown game'}</span>
        </h1>
        {#if rulesDescription}
          <div class="game-rules stage-revealed">
            <button type="button" aria-describedby="game-rules-tooltip">Game Rules</button>
            <div class="game-rules-tooltip centered-tooltip" use:centerTooltip id="game-rules-tooltip" role="tooltip">
              {rulesDescription}
            </div>
          </div>
        {/if}
      </div>
      {@render stageProgress(active)}
    </div>
    <div class="stage">
      <div class="slot game-slot" class:hidden={!visibleGame}>
        <GameCard game={stage.game} selected />
        <button class="reveal mystery" disabled={!!visibleGame} aria-hidden={!!visibleGame}
          onclick={() => revealStage(stage, backgroundCycles, active.wallet)}>
          <span class="reveal-label">
            <span aria-hidden="true">?</span>Reveal game
          </span>
        </button>
      </div>
      <section>
        {#each current.objectives as objective, i (objective.id)}
          {@const iconId = stageGameData?.objectives.find(entry => entry.id === objective.id)?.iconId ?? objective.iconId}
          {@const icon = gameIcon(objective.gameId, iconId)}
          <div class="slot" class:hidden={!visibleGame}>
            <ObjectiveCard {objective} wallet={active.wallet} primaryArtwork={stagePrimaryArtwork}
              curseBonus={objective.category === 'primary' ? current.curseBonus : 0}
              objectiveIcon={icon ?? (objective.category === 'primary' && !stagePrimaryArtwork
                ? difficultyIcon(objective.gameId, objective.difficulty) : undefined)}
              bind:mark={active.attempt.marks[objective.id]} />
            <div class="reveal" aria-hidden={!!visibleGame}>
              <small>{i ? 'Secondary ' + i : 'Primary'}</small>
              Locked
            </div>
          </div>
        {/each}
      </section>
    </div>
    {#if visibleGame}
    {#each modifierStacks(stage.modifiers.filter(m => m.kind === 'blessing')) as stack}
      {@const modifier = stack.copies.find(copy => !copy.applied) ?? stack.first}
      {@const definition = visibleGameData?.modifiers?.blessing.find(entry => entry.id === modifier.id) ?? modifier}
      {@const blessingIcon = gameIcon(stage.game.id, definition.artworkId ?? definition.iconId)}
      {@const flippedCurseIcon = !blessingIcon && stage.game.id === '9kings' && definition.iconId === 'b1'
        ? gameIcon(stage.game.id, 'c1') : undefined}
      {@const icon = blessingIcon ?? flippedCurseIcon}
      {@const variantLabel = (visibleGameData ?? stage.game).primaryVariantLabel ?? 'starting deck'}
      {@const variantSuffix = variantLabel === 'starting deck' ? ' Deck' : ''}
      <article class="blessing stage-revealed" class:with-modifier-art={!!icon}>
        <PixelSprite path="icons/blessing.png" size="36px" />
        <div class="blessing-content">
          <small>Blessing{stack.count > 1 ? ' x' + stack.count : ''}</small>{stack.name}
          {#if modifier.effect?.kind === 'choose-primary-variant'}
            {#if modifier.selectedVariant}
              <p class="blessing-choices">{modifier.selectedVariant}{variantSuffix} chosen</p>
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
        {#if icon}
          <span class="modifier-art" class:upside-down={!!flippedCurseIcon} aria-hidden="true">
            {#key icon}<NormalizedIcon src={icon} />{/key}
          </span>
        {/if}
      </article>
    {/each}
    {#each modifierStacks(stage.modifiers.filter(m => m.kind === 'curse')) as stack}
      {@const modifier = stack.first}
      {@const points = stack.copies.reduce((total, copy) => total + curseValue(active.wallet, copy), 0)}
      {@const definition = visibleGameData?.modifiers?.curse.find(entry => entry.id === modifier.id) ?? modifier}
      {@const icon = gameIcon(stage.game.id, definition.artworkId ?? definition.iconId)}
      <article class="curse stage-revealed" class:with-modifier-art={!!icon}>
        <PixelSprite path="icons/curse.png" size="36px" />
        <div><small>Curse{stack.count > 1 ? ' x' + stack.count : ''} · +{points} pts to the primary objective</small>{stack.name}</div>
        {#if icon}
          <span class="modifier-art" aria-hidden="true">{#key icon}<NormalizedIcon src={icon} />{/key}</span>
        {/if}
      </article>
    {/each}
    {#if active.wallet.inventory.length || owns(active.wallet, 'Remote Control') || active.guaranteedBlessing}
      {#if stage.modifiers.length}
        <hr class="stage-overview-divider" />
      {/if}
      {#key active.attempt}
        <Consumables bind:run stage={current.stage} />
      {/key}
    {/if}
    <hr class="stage-overview-divider" />
    <section class="attempt-breakdown stage-overview" aria-labelledby="stage-overview-heading">
      <h2 id="stage-overview-heading">Stage Overview</h2>
      <ul>
        {#each current.objectiveScores as row (row.objective.id)}
          <li>
            <div><span>{row.objective.description}</span><b>{row.earned} pts</b></div>
            <small>
              {#if row.mark === undefined}Unmarked
              {:else if !row.mark}Failed{row.earned ? ' · ' + row.bonuses.join(' · ') : ''}
              {:else}Base {row.base} pts{row.bonuses.length ? ' · ' + row.bonuses.join(' · ') : ''}
              {/if}
            </small>
          </li>
        {/each}
        {#each current.stageBonuses as bonus}
          <li class="stage-bonus"><div><strong>{bonus.name} · +{bonus.percent}% of subtotal</strong><b>+{roundPointsUp(current.subtotal * bonus.percent / 100)} pts</b></div></li>
        {/each}
      </ul>
    <footer class="attempt-actions">
      <div aria-live="polite">
        <strong class="attempt-total">Total attempt score · {current.score} pts</strong>
        {#if owns(active.wallet, 'Snowball')}
          <p>Snowball · {current.streak * snowballPercent}% at end of attempt. Each success adds {snowballPercent}% in display order. A miss resets it.</p>
        {/if}
        {#if current.defaultPrimaryResult && !current.primaryPassed}
          <p>Finishing without a primary result records {current.defaultPrimaryResult}. Unmarked secondaries count as failed.</p>
        {:else if !current.result}
          <p>Unmarked objectives count as failed when you finish.</p>
        {:else if current.result.outcomes.every(o => o.passed)}
          <p>All objectives completed!</p>
        {/if}
        {#if current.result && current.canRetry && current.score > 0}
          <p>Retrying discards these {current.score} points, even if you score less.</p>
        {:else if current.result && !current.canRetry}
          <p>No retries left.</p>
        {/if}
      </div>
      {#if current.result}
        <button class="retry" disabled={!current.canRetry} onclick={() => run = retry(active)}>Retry <RetryToken /></button>
      {:else}
        <span class="finish-warning" role="status">
          {#if pendingFinish === current}
            Unmarked objectives · Click again to confirm
          {/if}
        </span>
      {/if}
      <button class="action finish-stage" onclick={() => finishStage(active)}>
        {lastStage ? 'Finish run' : 'End stage'} →
      </button>
    </footer>
    </section>
    {/if}
  {:else if run && score && run.phase.kind === 'finished'}
    {@const subtotal = roundPointsUp(score.stages + score.bonus)}
    {@const multiplier = rules(run.ascension).scorePercent / 100}
    <small>Run complete</small>
    <h1 class="final">Final Score: {score.total}</h1>
    <ol class="played-games" role="list" aria-label="Games played in order">
      {#each run.stages as stage, index}
        <li>
          {#if index > 0}<span class="game-arrow" aria-hidden="true">→</span>{/if}
          <GameCard game={stage.game} selected compact />
        </li>
      {/each}
    </ol>
    <details class="final-recap">
      <summary>Run Overview</summary>
      <RunRecap entry={record(run)} />
    </details>
    <section class="attempt-breakdown run-end" aria-labelledby="run-score-heading">
      <h2 id="run-score-heading">Run Score Breakdown</h2>
      <ul>
        {#snippet scoreRow(label: string, value: string, detail: string)}
          <li class="run-score-row">
            <strong>{label}</strong>
            <small>{detail}</small>
            <b>{value}</b>
          </li>
        {/snippet}
        {@render scoreRow('Stage scores', `${score.stages} pts`, run.results.map(result => `${roundPointsUp(result.score)} pts`).join(' + '))}
        {@render scoreRow('Unused retry tokens', `+${score.bonus} pts`, `${remainingRetries(run)} × ${retryValue(run)} pts${owns(run.wallet, '1-Up Mushroom') ? ' · 1-Up Mushroom doubles token value' : ''}`)}
        {@render scoreRow(`Ascension ${run.ascension}`, `×${multiplier}`, `${subtotal} pts before multiplier`)}
        {@render scoreRow('Final score', `${score.total} pts`, 'Rounded to the nearest point')}
      </ul>
    </section>
    <footer class="loot-actions">
      <p class="run-placement">
        {#if runPlace === 1}<strong class="personal-best">New personal record!</strong>{/if}
        <span>This run placed {runPlace}{ordinalSuffixes[ordinalRules.select(runPlace)]} out of
          {history.filter(entry => entry.length === run?.length).length} completed {run.length}-game runs.</span>
      </p>
      <button class="action" onclick={() => navigate('menu')}>Main menu</button>
    </footer>
  {:else}
    <div class="game-selection-panel">
      <div class="game-selection-heading">
        <h1>Choose your games</h1>
        <button class="run-config-button" aria-haspopup="dialog" onclick={() => runConfiguration?.showModal()}>
          <span class="config-icon" aria-hidden="true"><i></i><i></i></span>
          Run Configuration
        </button>
      </div>

      <div class="run-summary" role="group" aria-label="Run summary">
        {#snippet summary(label: string, icon: string, value: string, description: string)}
          {@const id = 'summary-' + label.replace(' ', '-')}
          <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard access to summary tooltips.) -->
          <div role="group" tabindex="0" aria-describedby={id} aria-label={label + ' ' + value}>
            <div class="summary-content">
              <div class="summary-label">
                <span aria-hidden="true">
                  {#key icon}<NormalizedIcon src={icon} matchHeight />{/key}
                </span>
                {label}
              </div>
              <div class="summary-value" class:score-value={label === 'Multiplier'}>
                {#if label === 'Multiplier'}
                  {#key settings.scorePercent}
                    <NormalizedIcon src={multiplierIcon(settings.scorePercent)} matchHeight />
                  {/key}
                {:else}
                  {value}
                {/if}
              </div>
            </div>
            <div class="summary-tip" {id} role="tooltip">
              {description}
              {#if label === 'Ascension'}
                <ul>
                  {#each ascensionDescriptions as effect, level}
                    <li class:applied={level === 0 ? ascension === 0 : level <= ascension}>
                      <strong>Level {level}</strong> · {effect}
                    </li>
                  {/each}
                </ul>
              {/if}
            </div>
          </div>
        {/snippet}
        {@render summary('Run length', setupIcons.length, length + ' Stages', "How many games you'll play this run.")}
        {@render summary('Ascension', setupIcons.ascension, 'Level ' + ascension, 'The difficulty modifiers applied to your run.')}
        {@render summary('Multiplier', setupIcons.multiplier, '×' + settings.scorePercent / 100, 'What your final score will be multiplied by.')}
        {@render summary('Mode', strippedMode ? setupIcons.stripped : setupIcons.standard, strippedMode ? 'Stripped' : 'Standard',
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
            title="Reverse sort order" onclick={() => reverseGameSort = !reverseGameSort}>
            {reverseGameSort ? '↑' : '↓'}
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
          {#if pool.length === 1}
            <p>Every stage will be {pool[0]?.name}, with objectives rolled separately.</p>
          {:else if pool.length === 0}
            <p>Select a game to begin.</p>
          {:else if pool.length < length}
            <p>Games can repeat after every selected game has appeared.</p>
          {:else if pool.length === length}
            <p>Every game appears once.</p>
          {:else}
            <p>Each stage randomly selects a different game from your selection.</p>
          {/if}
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
        <GameSettings games={sortedGames} settings={gameSettings} save={saveGameSettings} storageError={gameSettingsError} />
        <UpcomingGames />
        <button class="action" disabled={!pool.length} onclick={startSelectedRun}>Start Run →</button>
      </footer>
    </div>

    <dialog class="run-configuration" bind:this={runConfiguration} aria-labelledby="run-configuration-title">
      <h2 id="run-configuration-title">Run Configuration</h2>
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
          <p><strong class="token-count">{tokens} retry {tokens === 1 ? 'token' : 'tokens'} <RetryToken /></strong>{#if !strippedMode}{' · '}<strong class="gold-amount">{startingGold} <GoldIcon /></strong> · <strong class="shop-count">{shopCount(length)} shops</strong>{/if}</p>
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
            {#if ascension === 0}
              <p>{ascensionDescriptions[0]}</p>
            {:else}
              <ul class="modifier-description">
                {#each ascensionDescriptions.slice(1, ascension + 1) as description}
                  <li>{description}</li>
                {/each}
              </ul>
            {/if}
          </div>
        </div>
      </div>
      <div class="run-mode">
        <label><input type="checkbox" bind:checked={strippedMode} aria-describedby="stripped-description" /> Stripped mode</label>
        <p id="stripped-description">Play without relics, items, gold, or shops.</p>
      </div>
      <form method="dialog"><button class="action">Done</button></form>
    </dialog>
  {/if}
  {#if import.meta.env.VITE_SHOW_DEBUG_BUTTONS === 'true' && screen === 'play' && run && run.phase.kind === 'stage' && !confirmAbandon}
    <InventoryTestButtons {run} />
  {/if}
</main>

<Feedback />

<style>
  main { --game-reveal-duration:.65s }
  main:not(.home) { padding-block:clamp(5px,1svh,11px) 2.5svh }
  main.run-screen { padding-block:clamp(5px,1.25svh,12px) }
  header { flex-wrap:wrap }
  .run-screen > header { row-gap:8px; padding-bottom:8px }
  main.chest-spacing { padding-block:2.5svh; --inventory-padding-block:8px }
  .chest-spacing > header { row-gap:16px; padding-bottom:14px }
  .chest-spacing > header.stage-header { margin-bottom:12px }
  .chest-spacing .hud { padding-block:8px }
  .chest-spacing .interlude-progress .route { margin-bottom:16px }
  .run-header { display:flex; flex-wrap:wrap; align-items:center; width:100%; row-gap:12px }
  .game-heading { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; width:100%; column-gap:clamp(8px,2vw,16px) }
  .game-title h1 { margin-block:0 }
  .stage { margin:6px 0 12px; row-gap:8px }
  .stage > section { gap:6px }
  header:has(.run-header, .bars)::after { content:''; order:2; width:100%; border-top:1px solid #403953 }
  .run-header { order:3; justify-content:center; flex-direction:column }
  .run-header .route { align-self:flex-end }
  .interlude-progress .route { justify-content:center; margin:0 0 8px }
  header.stage-header { margin-bottom:8px }
  .run-screen > header:has(+ .stage-attempt) { margin-bottom:4px }
  .bars { display:flex; justify-content:center; gap:10px; width:100%; min-width:0; order:4 }
  .bars :global(.inventory-panel) { min-width:0; max-width:100% }
  .loot-actions { justify-content:flex-end }
  .reward-actions { border-top:0 }
  .treasure,.loot,.reward-actions { animation:chest-fade-in .3s ease-out }
  @keyframes chest-fade-in { from { opacity:0 } to { opacity:1 } }
  .abandon { display:flex; align-items:center; flex-wrap:wrap; gap:8px; margin-right:16px }
  .attempt-breakdown { padding:8px 16px; margin-bottom:8px }
  .stage-overview-divider { border:0; border-top:1px solid #544669; margin:10px 0 8px }
  .attempt-breakdown h2 { margin:0 0 2px; font-size:18px }
  .stage-overview { row-gap:0; padding-block:6px; margin-bottom:4px }
  .stage-overview h2 { margin-bottom:5px }
  .stage-overview small { display:block }
  .attempt-actions { padding:6px 0 3px; row-gap:8px; border-top-color:#544669 }
  .attempt-actions p { margin:2px 0 0 }
  .attempt-actions button { padding-block:10px }
  .finish-stage { flex-shrink:0 }
  .finish-warning {
    flex:none; margin-left:auto; width:22em; min-height:1.25em; text-align:center; white-space:nowrap;
    color:#ffd276; font-size:13px; font-weight:600; line-height:1.25;
  }
  @media(max-width:650px) { .finish-warning { margin-inline:auto; font-size:min(13px, 3.6vw) } }
  .attempt-total, .run-score-row:last-child strong, .run-score-row:last-child b { color:#ffd276 }
  .attempt-breakdown ul { margin:0; padding:0; list-style:none }
  .attempt-breakdown li { border-top:1px solid #544669; padding:5px 0 }
  .stage-overview .stage-bonus { padding-block:7px }
  .attempt-breakdown li div { display:flex; justify-content:space-between; gap:12px }
  .attempt-breakdown b { white-space:nowrap }
  .attempt-breakdown small { letter-spacing:0; text-transform:none }
  .run-end { margin:6px 0; padding-block:6px 0; row-gap:4px }
  .run-end .run-score-row { padding-block:4px }
  .run-end + footer { padding:8px 0 4px; row-gap:8px }
  .run-score-row { display:grid; grid-template-columns:minmax(0,1fr) auto; align-content:center; column-gap:12px }
  .run-score-row small { grid-column:1 }
  .run-score-row b { grid-area:1 / 2 / 3; align-self:center }
  .run-placement { display:flex; align-items:center; flex-wrap:wrap; gap:4px 12px; margin:0 auto 0 0; line-height:20px }
  .personal-best { display:inline-flex; align-items:center; gap:6px; color:#ffd276; font-weight:700 }
  .personal-best::before {
    content:''; flex:none; width:16px; height:16px; background:currentColor;
    clip-path:polygon(43.75% 0,56.25% 0,56.25% 18.75%,62.5% 18.75%,62.5% 37.5%,100% 37.5%,
      100% 50%,87.5% 50%,87.5% 56.25%,75% 56.25%,75% 68.75%,81.25% 68.75%,81.25% 93.75%,
      68.75% 93.75%,68.75% 87.5%,56.25% 87.5%,56.25% 75%,43.75% 75%,43.75% 87.5%,
      31.25% 87.5%,31.25% 93.75%,18.75% 93.75%,18.75% 68.75%,25% 68.75%,25% 56.25%,
      12.5% 56.25%,12.5% 50%,0 50%,0 37.5%,37.5% 37.5%,37.5% 18.75%,43.75% 18.75%);
  }
  .curse,.blessing { display:grid; grid-template-columns:36px 1fr; align-items:center; gap:12px; padding-block:9px; margin-bottom:8px; border-radius:0 }
  .with-modifier-art { grid-template-columns:36px minmax(0, 1fr) auto }
  .modifier-art { align-self:center; --normalized-icon-size:36px }
  .modifier-art.upside-down { transform:rotate(180deg) }
  .blessing { align-items:start }
  .blessing-content { min-width:0 }
  .blessing-choices { display:grid; gap:10px; margin:12px 0 0 }
  .blessing-choices button {
    width:100%; min-height:44px; padding:9px 12px; border:1px solid #5a8d7d;
    border-radius:8px; background:#18292ccc; color:#effaf5; font:inherit; text-align:left;
  }
  .blessing-choices button:hover { background:#23413dcc; transform:none }
  .blessing-choices p { margin:0 }
  .loot { gap:0; background:#19182dcc; border:1px solid #504267; border-radius:12px; padding:4px 16px; margin-bottom:16px }
  .loot h1 { display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; font-size:26px; padding:6px 0 }
  .gold-amount { color:#ffd276 }
  .reward { display:grid; grid-template-columns:36px 1fr; align-items:center; gap:12px; padding:10px 0; border-top:1px solid #403953 }
  .reward small { margin-right:6px }
  .reward p { margin:0; font-size:14px }
  .starter-title { font-size:clamp(29px,4vw,44px) }
  .pending-chest-item { grid-template-columns:36px minmax(0, 1fr) fit-content(45%) }
  .chest-item-actions { display:flex; flex-wrap:wrap; justify-content:flex-end; align-items:center; gap:8px 12px; text-align:right }
  .chest-item-actions button { margin:0; padding:8px 12px }
  .chest-item-actions button:disabled { color:#aaa; border-color:#888 }
  .stage-revealed { animation:stage-reveal .3s ease-out }
  .game-title { display:flex; align-items:center; gap:clamp(8px,2vw,16px); min-width:0; container-type:inline-size }
  .game-title h1 { min-width:0; font-size:clamp(20px,8cqi,52px); white-space:nowrap }
  .game-rules { position:relative; flex:none; white-space:nowrap }
  @media(max-width:650px) {
    .game-heading { grid-template-columns:minmax(0,1fr); row-gap:2px }
    main.chest-spacing { --inventory-padding-block:6px }
  }
  .game-rules button {
    padding:6px 10px; border:1px solid #68547f; border-radius:6px;
    background:#19182dcc; color:#fff6df; font-size:14px; font-weight:600;
  }
  .game-rules button:hover { transform:none }
  @media(max-width:650px) {
    .game-heading { row-gap:0 }
    .game-title h1 { font-size:clamp(20px,7cqi,34px); line-height:1.05 }
    .game-rules button { padding-block:3px; line-height:1.2 }
    .game-heading .route { margin-left:0 }
  }
  .game-rules-tooltip.centered-tooltip {
    visibility:hidden; position:absolute; top:100%; z-index:5;
    width:min(340px, calc(100vw - 24px)); max-height:50vh; overflow:auto; padding:10px 12px;
    border:1px solid #68547f; border-radius:6px; background:#17152b; color:#fff6df;
    font-size:14px; line-height:1.4; text-align:left; white-space:pre-wrap; overflow-wrap:anywhere;
  }
  .game-rules:hover .game-rules-tooltip,
  .game-rules:focus-within .game-rules-tooltip { visibility:visible }
  @keyframes stage-reveal { from { opacity:0 } to { opacity:1 } }
  .slot { position:relative; display:grid }
  .slot > :global(article) { transition:opacity .3s ease-out }
  .slot.hidden > :global(article), .slot.hidden > :global(.stage-card) { visibility:hidden; opacity:0 }
  .game-slot:not(.hidden) > :global(.stage-card) { animation:stage-reveal var(--game-reveal-duration) ease-out }
  .game-slot.hidden > :global(.stage-card) { border-color:#ffcd73 }
  .reveal { position:absolute; inset:0; width:100%; height:100%; display:grid; place-content:center; gap:6px;
    text-align:center; font-size:18px; font-weight:700; border:1px solid #493c60; border-left:3px solid #b894ec;
    background:linear-gradient(115deg,#292441cc,#19182dcc); opacity:0; pointer-events:none; transition:opacity .3s ease-out }
  .slot.hidden > .reveal {
    opacity:1; pointer-events:auto; transition-duration:var(--game-reveal-duration);
  }
  @starting-style {
    .slot.hidden > .reveal { opacity:0 }
  }
  .slot:first-child .reveal,.mystery { border-color:#ffcd73 }
  .slot:first-child small,.mystery .reveal-label > span { color:#ffcd73 }
  .game-slot { min-height:206px }
  .mystery { border:1px solid #ffcd73; font-size:19px; transition-duration:var(--game-reveal-duration);
    background:radial-gradient(ellipse at 50% 35%,#3b332f,transparent 73%),#191829cc; box-shadow:inset 0 -5px #100f20 }
  .mystery:enabled:hover,.mystery:enabled:active { transform:none; filter:none }
  .reveal-label { display:grid; gap:6px; transition:opacity .2s ease-out }
  .mystery:disabled .reveal-label { opacity:0 }
  .reveal-label > span { font:700 88px/1 Georgia,serif; text-shadow:0 4px #714266 }
  .home { width:min(1140px,90%) }
  .brand { font:900 clamp(19px,3vw,29px) Georgia,serif; color:#ffdb91; text-shadow:0 3px #985833; letter-spacing:-.025em; text-align:left }
  nav { display:flex; gap:8px; flex-wrap:wrap }
  nav { margin-left:auto }
  nav button,.setting { padding:9px 14px; background:#1b1b32cc; border:1px solid #544669; border-radius:7px }
  nav button { font-family:Consolas,monospace }
  .setting { font-weight:650 }
  .game-selection-panel {
    --selection-gap:6px;
    display:flex; flex:1; flex-direction:column; min-height:0;
  }
  .game-selection-heading { display:flex; align-items:center; justify-content:space-between; gap:8px 12px; flex-wrap:wrap }
  .game-selection-heading h1 { margin:0; font-size:clamp(21px, 3vw, 27px) }
  @media(max-width:720px) {
    .game-selection-heading h1 { width:100% }
    .game-selection-heading .run-config-button { font-size:clamp(11px,3.4vw,14px); gap:5px; padding:8px 6px }
  }
  .run-config-button,.run-summary { font-family:Consolas,monospace }
  .run-config-button {
    display:inline-flex; align-items:center; gap:10px;
    padding:8px 16px; background:#2a2530cc; color:#ffd276;
    border:1px solid #79603f; border-radius:14px; font-weight:700;
  }
  .config-icon { display:grid; gap:5px; width:16px }
  .config-icon i { position:relative; height:2px; background:currentColor }
  .config-icon i::after {
    content:""; position:absolute; top:50%; left:55%; transform:translateY(-50%);
    width:4px; height:4px; border:1px solid currentColor; border-radius:50%; background:#2a2530;
  }
  .config-icon i:last-child::after { left:20% }
  .run-summary {
    position:relative;
    display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px;
    margin:var(--selection-gap) 0; padding:5px 16px; background:#211e2ecc; border:1px solid #3d384c; border-radius:14px;
    text-align:center; line-height:1.3;
  }
  .run-summary > div:nth-child(1) { --anchor:12.5% }
  .run-summary > div:nth-child(2) { --anchor:37.5% }
  .run-summary > div:nth-child(3) { --anchor:62.5% }
  .run-summary > div:nth-child(4) { --anchor:87.5% }
  .summary-content {
    position:relative; width:fit-content; max-width:100%; margin-inline:auto; padding-left:38px;
  }
  .summary-label { color:#c8c3d1; font-size:16px; font-weight:700 }
  .summary-label > span {
    --normalized-icon-height:24px;
    position:absolute; top:50%; right:calc(100% - 28px); transform:translateY(-50%);
  }
  .summary-value { font-weight:700; font-size:17px; color:#f4edf5 }
  .summary-tip {
    visibility:hidden; position:absolute; top:calc(100% + 1px); z-index:8;
    width:min(320px,100%); left:clamp(0px,calc(var(--anchor) - 160px),100% - 320px);
    padding:12px 16px; background:#17152b; color:#fff6df; border:1px solid #9576bc;
    border-radius:8px; font:14px/1.4 "Segoe UI",system-ui,sans-serif; box-shadow:0 8px 24px #090815aa;
  }
  .run-summary > div:is(:hover,:focus-visible) .summary-tip { visibility:visible }
  .summary-tip ul { list-style:none; text-align:left; padding:0; margin:8px 0 0; color:#c8c3d1 }
  .summary-tip li + li { margin-top:5px }
  .summary-tip .applied { color:#ffd276 }
  .run-summary .score-value {
    --normalized-icon-height:18px;
    display:grid; place-items:center; min-height:1.3em;
  }
  .select-all input {
    appearance:none; margin:0; width:16px; height:16px; border-radius:5px;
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
  .game-search { position:relative; flex:1 1 170px; max-width:260px; min-width:0 }
  .game-search svg { position:absolute; left:9px; top:50%; transform:translateY(-50%); color:#ffd276; pointer-events:none }
  .game-search input,.game-sort,.reverse-game-sort,.select-all {
    max-width:100%; padding:4px 7px; color:inherit; font:inherit; font-size:14px;
    background:#191725cc; border:1px solid #373244; border-radius:7px;
  }
  .select-all { color:#ffd276 }
  .game-search input { width:100%; padding-left:32px; color-scheme:dark }
  .game-search input::placeholder { color:#c8c3d1 }
  .game-search input:focus,.game-sort:focus-visible,.reverse-game-sort:focus-visible { outline:1px solid #ffd276; outline-offset:-1px }
  .no-games { grid-column:1/-1; text-align:center; color:#c8c3d1 }
  .reverse-game-sort { min-width:28px; color:#ffd276 }
  .reverse-game-sort[aria-pressed=true] { background:#332a3acc; border-color:#79603f }
  .game-selection-status { flex:1 1 250px; text-align:right; color:#e8e1ef; font-size:14px }
  .game-selection-status p { margin:2px 0 0; color:#c8c3d1; font-size:13px }
  .run-configuration {
    width:min(440px, calc(100% - 24px)); max-height:calc(100dvh - 24px); overflow:auto;
    padding:20px; background:#191725cc; color:#fff6df; border:1px solid #504267; border-radius:16px;
  }
  .run-configuration::backdrop { background:#090713bb }
  .run-configuration h2 { margin:0 0 14px }
  .run-configuration form { display:flex; justify-content:flex-end; margin-top:16px }
  .run-mode { margin-top:12px }
  .run-mode p { margin:4px 0 0; font-size:13px }
  @media(max-width:600px) {
    .game-search { flex-basis:100%; max-width:none }
    .game-search input { font-size:16px }
    .run-summary { grid-template-columns:repeat(2,minmax(0,1fr)) }
    .run-summary > div:nth-child(odd) { --anchor:25% }
    .run-summary > div:nth-child(even) { --anchor:75% }
    .game-selection-status { flex-basis:100%; text-align:left }
  }
  nav button[aria-current="page"] { border-color:#ffd276 }
  .hud { width:min(100%, 680px); display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); padding:4px 0 }
  .stripped-hud { width:min(100%, 510px); grid-template-columns:repeat(3,minmax(0,1fr)) }
  .hud > div { padding:0 8px; text-align:center }
  .hud > div + div { border-left:1px solid #cfb6ff38 }
  .hud,.bars :global(.inventory-panel),.attempt-breakdown { border:1px solid #68547f; border-radius:8px; background:#242039cc }
  .hud-detail { position:relative }
  .hud-detail button { padding:0; text-align:center; cursor:help }
  .hud-detail button:enabled:hover { transform:none }
  .hud-detail .centered-tooltip { visibility:hidden; position:absolute; top:100%; z-index:6; width:min(320px,89vw); list-style:disc; text-align:left;
    margin:0; padding:12px 16px 12px 32px; background:#17152b; color:#fff6df; border:1px solid #9576bc;
    border-radius:8px; font-size:14px; box-shadow:0 8px 24px #090815aa }
  .hud-detail li + li { margin-top:6px }
  #level-effects .score-multiplier { color:#ffd276 }
  .hud-detail:is(:hover,:focus-within) .centered-tooltip { visibility:visible }
  #stage-scores { padding-left:16px; width:min(370px,89vw) }
  #stage-scores li { display:flex; justify-content:space-between; gap:12px }
  #stage-scores b { color:#ffd276; white-space:nowrap; font-variant-numeric:tabular-nums }
  .hud small { display:block; letter-spacing:1px }
  .hud strong { font:800 23px/1.2 monospace; color:#fff6df }
  .hud div:last-child strong { color:#ffda86 }
  .hud-amount { display:inline-flex; align-items:center; gap:6px }
  .hud-coin { display:inline-grid; place-items:center; width:20px; height:20px; font-size:19px; line-height:1 }
  .settings-section h2 { margin:0; font:700 24px Georgia,serif }
  .display-controls { display:flex; flex-wrap:wrap; gap:10px }
  .setting { display:flex; align-items:center; justify-content:space-between; gap:16px; width:min(210px,100%); padding:12px 16px }
  .setting strong { color:#d2b5ff }
  .setting[aria-pressed=true] strong { color:#78e4ba }
  @media(max-width:560px) {
    .hud { grid-template-columns:repeat(2,minmax(0,1fr)); row-gap:8px }
    .hud > div:nth-child(odd) { border-left:0 }
    .hud > div:nth-child(n+3) { border-top:1px solid #cfb6ff38; padding-top:8px }
    .stripped-hud > div:last-child { grid-column:1/-1 }
  }
  [role=alert] { color:#ff998b; margin-bottom:18px }
  .run-setup { display:grid; gap:10px; color:#cfbfdc; font-size:14px }
  .run-length,.ascension { display:grid; grid-template-rows:1fr 32px 1fr; align-items:center;
    min-height:96px; min-width:0; container-type:inline-size;
    padding-inline:7px; background:#201d32cc; border:1px solid #504267; border-radius:10px }
  .setup-heading { display:flex; align-items:center; justify-content:space-between; gap:4px 8px;
    flex-wrap:wrap; padding-inline:5px; line-height:20px }
  .setup-heading > *, .run-setup p { text-box:trim-both cap alphabetic }
  .setup-heading small { font-size:inherit; line-height:inherit }
  .run-setup .length { display:grid; align-self:stretch; padding:1px }
  .run-length .length { grid-template-columns:repeat(3,minmax(0,1fr)) }
  .ascension .length { grid-template-columns:repeat(6,minmax(0,1fr)) }
  .run-setup .length button { min-height:0; padding:0; line-height:1 }
  .run-setup button:is(:hover,:active) { transform:none }
  .ascension strong { color:#ffd276 }
  .run-setup p { margin:0; padding-inline:5px; line-height:20px }
  .run-length p { text-align:center; font-size:13px }
  .ascension { grid-template-rows:minmax(31px, auto) 32px auto }
  .ascension [aria-live] { padding-block:7px; font-size:13px; line-height:1.4 }
  .modifier-description { margin:0; padding-inline:21px 5px }
  .modifier-description li + li { margin-top:4px }
  .token-count,.ascension .modifier-description { color:#ff998b }
  .shop-count { color:#a5d4ff }
  .length { display:flex; background:#191829cc; padding:4px; border:1px solid #514466; border-radius:10px }
  .length button { padding:9px 14px; font-weight:700; border-radius:6px }
  .length [aria-pressed=true] { background:#ffd276; color:#291d23 }
  .grid { margin:18px 0 }
  main.game-setup { display:flex; flex-direction:column; height:100svh; overflow:clip;
    padding-bottom:max(clamp(3px, .5svh, 6px), env(safe-area-inset-bottom)) }
  .game-setup > header { flex:none; margin-bottom:8px }
  .game-selection-heading,.run-summary,.game-list-controls,.game-selection { flex:none }
  .game-grid {
    --game-gap:clamp(6px, 1.4vw, 14px);
    --game-row:134px;
    flex:1; min-height:0; margin:2px 0; padding:4px;
    grid-template-columns:repeat(4,minmax(0,1fr));
    grid-auto-rows:var(--game-row);
    gap:var(--game-gap); align-content:start;
    overflow-x:hidden; overflow-y:auto; overscroll-behavior-y:contain; scrollbar-width:none;
  }
  .game-grid::-webkit-scrollbar { display:none }
  .game-grid :global(button.card) {
    border-radius:14px; background:#252232cc; box-shadow:none;
    grid-template-columns:minmax(0,1fr); justify-content:stretch;
    min-width:0; padding:5px; gap:4px; scroll-margin:5px;
  }
  .game-grid :global(.card > span) { top:4px; right:4px; width:17px; height:17px; font-size:12px }
  .game-grid :global(.game-icon), .game-grid :global(button svg) { max-width:100% }
  .game-grid :global(button strong) { font-size:clamp(11px, 2.2vw, 16px); line-height:1.1 }
  .game-grid :global(button:is(:hover,:active)) { transform:none }
  .game-grid :global(button[aria-pressed="false"]:hover) { filter:grayscale(.55) brightness(1.1) }
  @media(max-width:650px) { .game-grid { --game-row:104px; grid-template-columns:repeat(2,minmax(0,1fr)) } }
  .game-selection { position:sticky; bottom:0; z-index:1; flex-direction:row; flex-wrap:wrap;
    justify-content:space-between; align-items:center; gap:8px;
    margin:0; padding:4px 0 5px; border-top:1px solid #403b4e; background:#10101fcc }
  .game-selection > :global(button.action) { padding-block:12px }
  .game-selection > .action { margin-left:auto }
  .action { flex-shrink:0 }
  .run-screen :global(button.action), .game-setup :global(button.action), .game-setup .length button[aria-pressed=true] {
    font-family:Consolas,monospace; font-weight:bold
  }
  .run-header { column-gap:18px }
  .route { display:flex; align-items:center; margin-left:auto }
  .route i { width:20px; height:2px; background:#68547f }
  .route > span { position:relative; border:1px solid #68547f; border-radius:50%; width:40px; text-align:center; font:bold 18px/38px monospace; background:#1a162ccc }
  .game-heading .route > span { width:clamp(24px,6vw,40px); font-size:clamp(12px,3vw,18px); line-height:calc(clamp(24px,6vw,40px) - 2px) }
  .game-heading .route i { width:clamp(5px,2vw,20px) }
  .route .here { background:#ffcf75; color:#191326; box-shadow:0 0 18px #ffcf7544 }
  .route .cleared { color:#80edc4; border-color:currentColor }
  .route .cleared + i { background:#80edc4 }
  .stage-game-name {
    visibility:hidden; position:absolute; top:100%; z-index:2; width:max-content;
    max-width:40vw; padding:5px 8px; border:1px solid #68547f;
    border-radius:6px; background:#17152b; color:#fff6df; font:600 14px/1.4 "Segoe UI",system-ui,sans-serif;
  }
  .centered-tooltip { left:50%; text-align:center;
    translate:clamp(calc(-1 * var(--space-left, 50%)), -50%, calc(var(--space-right, 50%) - 100%)) }
  .cleared:hover .stage-game-name { visibility:visible }
  .final-recap { margin:6px 0; padding-block:10px }
  .played-games { --arrow-space:clamp(12px,4vw,32px); display:flex; justify-content:center; gap:var(--arrow-space);
    list-style:none; margin:16px 0; padding:0; animation:arrive .28s ease-out }
  .played-games li { position:relative; flex:1 1 92px; min-width:0; max-width:92px }
  .game-arrow { position:absolute; right:100%; top:50%; translate:0 -50%; width:var(--arrow-space);
    color:#cfb6ff; text-align:center; font-size:clamp(12px,3vw,20px) }
  .final { color:#ffdb91; text-shadow:0 3px #803f42 }
  article.curse,article.curse small { color:#ffafa1; border-color:#ff998b }
  article.blessing,article.blessing small { color:#9df2d0; border-color:#78e4ba }
  .chest-sprite { animation:float 3s ease-in-out infinite; filter:drop-shadow(0 0 28px #fca84740); margin:2px 18px; pointer-events:none }
  .treasure button.action { transform:none }
  @keyframes float { 50% { transform:translateY(-8px) } }
  .treasure { display:grid; justify-items:center; gap:16px; padding-bottom:40px }
</style>
