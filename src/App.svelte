<script lang="ts">
  import { discardInventoryItem } from './engine/objectives'
  import { choosePrimaryVariant, primaryVariants, reduceSecondary, reductionTargets } from './engine/blessings'
  import { temporaryObjectiveBonuses } from './engine/objectives'
  import PrimaryVariantPicker from './components/PrimaryVariantPicker.svelte'
  import NormalizedIcon from './components/NormalizedIcon.svelte'
  import ItemDescription from './components/ItemDescription.svelte'
  import ItemIcon from './components/ItemIcon.svelte'
  import PixelSprite from './components/PixelSprite.svelte'
  import GoldIcon from './components/GoldIcon.svelte'
  import RetryToken from './components/RetryToken.svelte'
  import InventoryBar from './components/InventoryBar.svelte'
  import Landscape from './components/Landscape.svelte'
  import MainMenu from './components/MainMenu.svelte'
  import Records from './components/Records.svelte'
  import RunRecap from './components/RunRecap.svelte'
  import { openSave, record, revealStage, type Entry } from './stores/saves'
  import RelicCard from './components/RelicCard.svelte'
  import { capacity, chooseStarter, curseValue, discardRelic, owns, relicDiscardReason, resolveGift } from './engine/relics'
  import { levels, rules, startingRetries, type Ascension } from './data/ascensions'
  import GameCard from './components/GameCard.svelte'
  import { gameAssets, gameIcon } from './data/gameAssets'
  import Shop from './components/Shop.svelte'
  import { openChest, collect, leaveShop } from './engine/rewards'
  import { hasShop, shopCount } from './engine/shop'
  import ObjectiveCard from './components/ObjectiveCard.svelte'
  import { games, reserveGame } from './data/games'
  import Consumables from './components/Consumables.svelte'
  import type { RunLength } from './types/run'
  import { createRun, retryValue, greedBonus, finalize, retry, review, startingGold, totals, type Run, snowballPercent } from './engine/run'

  let pool = $state.raw<typeof games>([])
  const alphabeticalGames = [...games].sort((a, b) => a.name.localeCompare(b.name))
  let gameSort = $state<'alphabetical' | 'catalog'>('alphabetical')
  const displayedGames = $derived(gameSort === 'alphabetical' ? alphabeticalGames : games)
  const lengths: RunLength[] = [3, 4, 5]
  let length = $state<RunLength>(3)
  let ascension = $state<Ascension>(0)
  let strippedMode = $state(false)
  let settings = $derived(rules(ascension))
  let tokens = $derived(startingRetries(length))
  const ascensionDescriptions = [
    'No modifiers.',
    'Blessings are less common.',
    'Easy objectives are less common.',
    'The final stage contains a guaranteed hard objective.',
    'Harder objectives are more common.',
    'Failed objectives increase the chance of a curse.',
  ]
  let save: ReturnType<typeof openSave> | undefined
  let warning = $state('')
  try {
    save = openSave()
  } catch {
    warning = 'Local storage is unavailable or unreadable. Playing without saving. Existing data will be left untouched.'
  }
  let run = $state<Run | null>(save?.data.active ?? null)
  let history = $state.raw<Entry[]>(save?.data.history ?? [])
  let backgroundCycles = $state(save?.data.backgroundCycles ?? {})
  type Screen = 'menu' | 'settings' | 'records' | 'play'
  let screen = $state<Screen>('menu')
  let back = $state<'menu' | 'play'>('menu')
  let reduced = $state(false)
  let quiet = $state(false)
  let preferenceError = $state(false)
  try {
    reduced = localStorage.getItem('ror.reduced') === 'true'
    quiet = localStorage.getItem('ror.quiet') === 'true'
  } catch { preferenceError = true }

  const lastRunSetupKey = 'ror.lastRunSetup'
  try {
    const setup = JSON.parse(localStorage.getItem(lastRunSetupKey) ?? 'null')
    if (setup) {
      if (lengths.includes(setup.length)) length = setup.length
      const savedStrippedMode = setup.strippedMode === true
      strippedMode = savedStrippedMode
      if (!savedStrippedMode && levels.includes(setup.ascension)) ascension = setup.ascension
      if (setup.sort === 'alphabetical' || setup.sort === 'catalog') gameSort = setup.sort
      if (Array.isArray(setup.gameIds)) {
        pool = [...new Set<unknown>(setup.gameIds)].flatMap(id => games.find(game => game.id === id) ?? [])
      }
    }
  } catch { preferenceError = true }

  function startSelectedRun() {
    run = createRun(pool, length, reserveGame, Math.random, ascension, strippedMode)
    try {
      localStorage.setItem(lastRunSetupKey, JSON.stringify({
        length, ascension, strippedMode, sort: gameSort, gameIds: pool.map(game => game.id),
      }))
    } catch { preferenceError = true }
  }

  function navigate(next: Screen) {
    if (next === screen) return
    if ((next === 'records' || next === 'settings') && (screen === 'menu' || screen === 'play')) {
      back = screen
    }
    screen = next
    confirmAbandon = false
    confirmDeleteHistory = false
  }

  let confirmDeleteHistory = $state(false)
  let historyStatus = $state('')

  function deleteHistory() {
    try {
      save?.write({ active: run?.phase.kind === 'finished' ? null : run, history: [], backgroundCycles })
      history = []
      historyStatus = 'Run history deleted.'
    } catch {
      historyStatus = 'Could not delete run history. Your records are still available.'
    }
    confirmDeleteHistory = false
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
  const scrollView = $derived(view === 'stage' && run?.strippedMode ? view + run.results.length : view)
  $effect(() => {
    if (scrollView) window.scrollTo(0, 0)
  })

  let personalBest = $state(false)

  function finishStage(active: Run) {
    if (active.phase.kind !== 'stage') return
    const next = finalize(active)
    if (next.phase.kind === 'finished') {
      const entry = record(next)
      personalBest = !history.some(previous => previous.length === entry.length &&
        previous.score.total >= entry.score.total)
      history = [entry, ...history]
    }
    run = next
    confirmAbandon = false
  }
  let current = $derived(run && review(run))
  let visibleGame = $derived(current?.stage.revealedSlots ? current.stage.game : undefined)
  const visibleGameData = $derived(visibleGame && (games.find(game => game.id === visibleGame.id) ?? visibleGame))
  const visibleAssets = $derived(visibleGame && gameAssets(visibleGame.id))
  const backgroundCount = $derived(visibleAssets?.backgrounds.length ?? 0)
  const backgroundIndex = $derived(backgroundCount ? (current?.stage.backgroundSequence ?? 0) % backgroundCount : 0)
  const stageBackground = $derived(visibleAssets?.backgrounds[backgroundIndex] ?? visibleAssets?.background)
  let score = $derived(run && totals(run))
</script>

<svelte:head><title>Roguelike of Roguelikes · {screen === 'play' ? visibleGame?.name ?? run?.phase.kind ?? 'Run setup' : screen}</title></svelte:head>
<main class:reduced class:quiet class:home={screen === 'menu'} class:game-setup={view === 'setup'}>
  <Landscape bright={screen === 'menu'} tint={screen === 'play' ? visibleGame?.color : undefined}
    background={screen === 'play' ? stageBackground : undefined} />
  {#if screen !== 'menu'}
    <header class:stage-header={screen === 'play' && !!current}>
      <button class="brand" aria-label="Roguelike of Roguelikes main menu" onclick={() => navigate('menu')}>RoR</button>
      {#if screen === 'play' && run && score && run.phase.kind !== 'finished'}
        <div class="hud" class:stripped-hud={run.strippedMode}>
          <div><small>Ascension</small><strong>{run.ascension}</strong></div>
          <div><small>Score</small><strong>{score.total}</strong></div>
          <div><small>Retry tokens</small><strong class="hud-amount">{run.retries + run.ticketRetries}<span class="hud-coin"><RetryToken /></span></strong>
            {#if run.ticketRetries}<span>({run.ticketRetries} from tickets)</span>{/if}
          </div>
          {#if !run.strippedMode}
            <div><small>Gold</small><strong class="hud-amount">{run.wallet.gold}<span class="hud-coin"><GoldIcon /></span></strong></div>
          {/if}
        </div>
        <div class="route" role="group" aria-label="Stage progress">
          {#each run.stages as _, i}
            {@const result = run.results[i]}
            <span class:cleared={!!result} class:here={i === run.results.length}
              aria-current={i === run.results.length ? 'step' : undefined}
              aria-label={'Stage ' + (i + 1) + (result ? ' complete: ' + result.game : '')}>
              {result ? '✓' : i + 1}
              {#if result}<span class="stage-game-name" aria-hidden="true">{result.game}</span>{/if}
            </span>
          {/each}
        </div>
      {/if}
      <nav aria-label="Main navigation">
        {#if screen !== 'play' && back === 'play'}
          <button onclick={() => navigate('play')}>Back</button>
        {/if}
        <button aria-current={screen === 'records' ? 'page' : undefined} onclick={() => navigate('records')}>Records</button>
        <button aria-current={screen === 'settings' ? 'page' : undefined} onclick={() => navigate('settings')}>Settings</button>
        <button onclick={() => navigate('menu')}>Menu</button>
      </nav>
      {#if screen === 'play' && run && !run.strippedMode}
        {@const canDiscard = run.phase.kind !== 'finished'}
        <div class="bars">
          <InventoryBar label="Relics" items={run.wallet.relics} slots={1}
            discard={canDiscard ? index => { if (run) discardRelic(run, index) } : undefined}
            discardReason={canDiscard ? index => run ? relicDiscardReason(run.wallet, index) : undefined : undefined} />
          <InventoryBar label="Items" items={run.wallet.inventory} slots={capacity(run.wallet)} reverse
            discard={canDiscard ? index => { if (run) discardInventoryItem(run, index) } : undefined} />
        </div>
      {/if}
    </header>
  {/if}
  {#if warning}<p role="alert">{warning}</p>{/if}
  {#if screen === 'menu'}
    <MainMenu {run} play={() => navigate('play')} start={() => { run = null; navigate('play') }}
      records={() => navigate('records')} settings={() => navigate('settings')} />
  {:else if screen === 'settings'}
    <small>Display</small>
    <h1>Settings</h1>
    <section class="results">
      <button class="setting" aria-pressed={reduced} onclick={() => toggleSetting('reduced')}>Reduce motion <strong>{reduced ? 'On' : 'Off'}</strong></button>
      <button class="setting" aria-pressed={quiet} onclick={() => toggleSetting('quiet')}>Dim scenery <strong>{quiet ? 'On' : 'Off'}</strong></button>
      {#if confirmDeleteHistory}
        <div class="history-confirmation">
          <p>Delete all completed runs from your history? Your active run will be kept.</p>
          <div class="abandon-actions">
            <button class="retry" onclick={() => confirmDeleteHistory = false}>Cancel</button>
            <button class="retry" onclick={deleteHistory}>Delete all history</button>
          </div>
        </div>
      {:else}
        <button class="setting" disabled={!history.length} onclick={() => { historyStatus = ''; confirmDeleteHistory = true }}>Delete all history</button>
      {/if}
      {#if historyStatus}<p role="status">{historyStatus}</p>{/if}
    </section>
    <p>{preferenceError ? 'Preferences are temporary in this browser.' : 'Preferences are saved in this browser.'} System reduced motion is always respected.</p>
  {:else if screen === 'records'}
    <Records {history} />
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
    {@const needsSwap = loot.overflow && active.wallet.inventory.length >= capacity(active.wallet)}
    <section class="loot" aria-live="polite">
      <h1>Stage {run.results.length} rewards</h1>
      <div class="reward">
        <GoldIcon size={32} />
        <div><small>Gold</small> <strong class="gold-amount">+{loot.gold}</strong></div>
      </div>
      {#each [loot.relic, loot.gift, loot.consumable] as item, i}
        {#if item}
          <div class="reward">
            <ItemIcon {item} size={32} />
            <div><small>{i === 1 ? 'Tote gift' : item.kind === 'relic' ? 'Relic' : 'Item'}</small> <strong>{item.name}</strong>
              <p><ItemDescription description={item.description} /></p>
            </div>
          </div>
        {/if}
      {/each}
      {#each active.stages[active.results.length]?.modifiers ?? [] as modifier}
        <div class="reward">
          <PixelSprite path={'icons/' + modifier.kind + '.png'} size="32px" />
          <div><small>{modifier.kind}</small> <strong>Next stage</strong>
            <p>Revealed with the next game.</p>
          </div>
        </div>
      {/each}
      {#if needsSwap}
        <p>Inventory full. Replace one item or leave the new item behind.</p>
        <div class="swaps">
          {#each active.wallet.inventory as item, i}
            <button class="retry" onclick={() => collect(active, i)}>Replace {item.name}</button>
          {/each}
        </div>
      {/if}
    </section>
    <footer class="loot-actions">
      <button class="action" onclick={() => collect(active)}>
        {needsSwap ? 'Keep current inventory and continue' : hasShop(run.length, run.results.length) ? 'Visit shop' : 'Next stage'} →
      </button>
    </footer>
  {:else if run && run.phase.kind === 'shop'}
    {@const active = run}
    <Shop bind:run leave={() => leaveShop(active)} />
  {:else if run && current}
    {@const active = run}
    <small>Stage {active.results.length + 1} / {active.stages.length} · Attempt {active.attempt.number}</small>
    {@const stage = current.stage}
    <h1 aria-live="polite" class:stage-revealed={!!visibleGame}>{visibleGame?.name ?? 'Unknown game'}</h1>
    <p>{visibleGame ? 'Play the game, then record each objective. You can correct your marks before finalizing.' : 'Reveal your game and its objectives.'}</p>
    <div class="stage" class:stage-revealed={!!visibleGame}>
      {#if visibleGame}
        <GameCard game={visibleGame} selected />
      {:else}
        <button class="reveal mystery" onclick={() => revealStage(stage, backgroundCycles, active.wallet)}>
          <span aria-hidden="true">?</span>Reveal game
        </button>
      {/if}
      <section>
        {#each current.objectives as objective, i (objective.id)}
          <div class="slot" class:hidden={!visibleGame}>
            <ObjectiveCard {objective} wallet={active.wallet} primaryArtwork={visibleGameData?.primaryArtwork}
              curseBonus={objective.category === 'primary' ? current.curseBonus : 0}
              secondaryIcon={visibleGameData && objective.category === 'secondary' ? gameIcon(visibleGameData.id,
                visibleGameData.objectives.find(entry => entry.id === objective.id)?.iconId ?? objective.iconId) : undefined}
              bind:mark={active.attempt.marks[objective.id]} />
            {#if !visibleGame}
              <div class="reveal">
                <small>{i ? 'Secondary ' + i : 'Primary'}</small>
                Locked
              </div>
            {/if}
          </div>
        {/each}
      </section>
    </div>
    {#if visibleGame}
    {#each stage.modifiers.filter(m => m.kind === 'blessing') as modifier}
      {@const definition = visibleGameData?.modifiers?.blessing.find(entry => entry.id === modifier.id) ?? modifier}
      {@const icon = gameIcon(stage.game.id, definition.artworkId ?? definition.iconId)}
      {@const variantLabel = (visibleGameData ?? stage.game).primaryVariantLabel ?? 'starting deck'}
      {@const variantSuffix = variantLabel === 'starting deck' ? ' Deck' : ''}
      <article class="blessing" class:with-modifier-art={!!icon}>
        <PixelSprite path="icons/blessing.png" size="36px" />
        <div class="blessing-content">
          <small>Blessing</small>{modifier.name}
          {#if modifier.effect?.kind === 'choose-primary-variant'}
            {#if modifier.selectedVariant}
              <p class="blessing-choices">{modifier.selectedVariant}{variantSuffix} chosen</p>
            {:else}
              <PrimaryVariantPicker variants={primaryVariants(stage.game)} label={variantLabel} suffix={variantSuffix}
                choose={variant => choosePrimaryVariant(active, modifier, variant)} />
            {/if}
          {:else if modifier.effect?.kind === 'reduce-secondary'}
            {#if modifier.applied}
              <p class="blessing-choices">Applied</p>
            {:else}
              <div class="blessing-choices" role="group" aria-label="Choose a secondary objective to reduce">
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
          <span class="modifier-art" aria-hidden="true">{#key icon}<NormalizedIcon src={icon} />{/key}</span>
        {/if}
      </article>
    {/each}
    {#each stage.modifiers.filter(m => m.kind === 'curse') as modifier}
      {@const definition = visibleGameData?.modifiers?.curse.find(entry => entry.id === modifier.id) ?? modifier}
      {@const icon = gameIcon(stage.game.id, definition.artworkId ?? definition.iconId)}
      <article class="curse" class:with-modifier-art={!!icon}>
        <PixelSprite path="icons/curse.png" size="36px" />
        <div><small>Curse · +{curseValue(active.wallet, modifier)} pts to the primary objective</small>{modifier.name}</div>
        {#if icon}
          <span class="modifier-art" aria-hidden="true">{#key icon}<NormalizedIcon src={icon} />{/key}</span>
        {/if}
      </article>
    {/each}
    {#if !active.strippedMode}
      {#key active.attempt}
        <Consumables bind:run stage={current.stage} />
      {/key}
    {/if}
    <hr class="stage-overview-divider" />
    <section class="attempt-breakdown" aria-labelledby="stage-overview-heading">
      <h2 id="stage-overview-heading">Stage Overview</h2>
      <ul>
        {#each current.objectiveScores as row (row.objective.id)}
          <li>
            <div><strong>{row.objective.description}</strong><b>{row.earned} pts</b></div>
            <small>
              {#if row.mark === undefined}Unmarked
              {:else if !row.mark}Failed
              {:else if !current.primaryPassed}Primary completion required
              {:else}Base {row.base} pts{row.bonuses.length ? ' · ' + row.bonuses.join(' · ') : ''}
              {/if}
            </small>
          </li>
        {/each}
        {#each current.stageBonuses as bonus}
          <li><div><strong>{bonus.name} · +{bonus.percent}% of subtotal</strong><b>+{current.subtotal * bonus.percent / 100} pts</b></div></li>
        {/each}
      </ul>
    <footer class="attempt-actions">
      <div aria-live="polite">
        <strong class="attempt-total">Total attempt score · {current.score} pts</strong>
        {#if owns(active.wallet, 'Snowball')}
          <p>Snowball · {current.streak * snowballPercent}% at end of attempt. Each success adds {snowballPercent}% in display order. A miss resets it.</p>
        {/if}
        {#if active.attempt.marks[current.stage.primary.id] === false}
          <p>Primary failed. This stage earns 0 points.</p>
        {:else if active.attempt.marks[current.stage.primary.id] !== true}
          <p>Secondary points count only if you complete the primary.</p>
        {/if}
        {#if !current.result}
          <p>Mark all objectives to continue.</p>
        {:else if current.canRetry}
          <p>Retrying discards these {current.score} points, even if you score less.</p>
        {:else}
          <p>{current.result.outcomes.every(o => o.passed) ? 'All objectives completed!' : 'No retries left.'}</p>
        {/if}
      </div>
      {#if current.canRetry}
        <button class="retry" onclick={() => run = retry(active)}>Retry ({active.ticketRetries ? '1 ticket' : '1 token'})</button>
      {/if}
      <button class="action" disabled={!current.result} onclick={() => finishStage(active)}>
        {active.results.length + 1 === active.stages.length ? 'Finish run' : 'End stage'} →
      </button>
    </footer>
    </section>
    {/if}
  {:else if run && score && run.phase.kind === 'finished'}
    {@const greed = greedBonus(run)}
    {@const subtotal = score.stages + score.bonus + greed}
    {@const multiplier = rules(run.ascension).scorePercent / 100}
    <small>Run complete</small>
    <h1 class="final">Final score · {score.total}</h1>
    <details class="final-recap">
      <summary>Run overview</summary>
      <RunRecap entry={record(run)} />
    </details>
    <section class="attempt-breakdown run-end" aria-labelledby="run-score-heading">
      <h2 id="run-score-heading">Run score breakdown</h2>
      <ul>
        <li><div><strong>Stage scores</strong><b>{score.stages} pts</b></div></li>
        <li>
          <div><strong>Unused retry tokens</strong><b>+{score.bonus} pts</b></div>
          <small>{run.retries} × {retryValue(run)} pts{owns(run.wallet, '1-Up Mushroom') ? ' · 1-Up Mushroom doubles token value' : ''}</small>
        </li>
        {#if run.ticketRetries}
          <li><div><strong>Unused tokens from Retry Tickets · {run.ticketRetries}</strong><b>0 pts</b></div></li>
        {/if}
        {#if owns(run.wallet, 'Piggy Bank')}
          <li>
            <div><strong>Piggy Bank</strong><b>+{greed} pts</b></div>
            <small>{run.wallet.gold} gold × 0.25 pts</small>
          </li>
        {/if}
        <li>
          <div><strong>Ascension {run.ascension}</strong><b>×{multiplier}</b></div>
          <small>{subtotal} pts before multiplier · Final result rounded to the nearest point</small>
        </li>
      </ul>
      <div class="run-total">
        <strong>Final score</strong>
        <strong class="attempt-total">{score.total} pts</strong>
      </div>
    </section>
    <footer class="loot-actions">
      {#if personalBest}<p class="personal-best">New personal record! · {run.length} games</p>{/if}
      <button class="action" onclick={() => navigate('menu')}>Main menu</button>
    </footer>
  {:else}
    <div class="game-controls">
      <div>
        <h1>Choose your games</h1>
        <div class="setup">
          <div class="run-length">
            <small id="run-length-label">Run length</small>
            <div class="length" role="group" aria-labelledby="run-length-label">
              {#each lengths as count}
                <button aria-pressed={length === count} onclick={() => length = count}>{count} games</button>
              {/each}
            </div>
          </div>
          <span><strong class="token-count">{tokens} retry {tokens === 1 ? 'token' : 'tokens'} <RetryToken /></strong>{#if !strippedMode}{' · '}<strong class="gold-amount">{startingGold} <GoldIcon /></strong> · <strong class="shop-count">{shopCount(length)} shops</strong>{/if}</span>
        </div>
      </div>
      <section class="ascension">
        <div class="setup">
          <small>Ascension</small>
          <div class="length" role="group" aria-label="Ascension">
            {#each levels as level}
              <button aria-pressed={ascension === level} disabled={strippedMode && level !== 0} onclick={() => ascension = level}>{level}</button>
            {/each}
          </div>
          <strong>×{settings.scorePercent / 100} final score</strong>
        </div>
        <p class:modifier-description={ascension > 0} aria-live="polite">
          {strippedMode ? 'Ascensions are disabled in Stripped mode.' : ascensionDescriptions[ascension]}
        </p>
      </section>
      <label class="game-sort">
        Sort games
        <select class="setting" bind:value={gameSort}>
          <option value="alphabetical">Alphabetical (A–Z)</option>
          <option value="catalog">Catalog order</option>
        </select>
      </label>
      <div class="stripped-option">
        <label><input type="checkbox" bind:checked={strippedMode} aria-describedby="stripped-tooltip"
          onchange={event => { if (event.currentTarget.checked) ascension = 0 }} /> Stripped mode</label>
        <span class="stripped-help" aria-hidden="true">?</span>
        <span class="stripped-tooltip" id="stripped-tooltip" role="tooltip">
          Relics and items are disabled for a more focused gameplay experience.
        </span>
      </div>
    </div>
    <div class="grid game-grid" role="region" aria-label="Available games">
      {#each displayedGames as game (game.id)}
        <GameCard {game} selected={pool.includes(game)}
          toggle={() => pool = pool.includes(game) ? pool.filter(g => g !== game) : [...pool, game]} />
      {/each}
    </div>
    <footer class="game-selection">
      <div aria-live="polite">
        <strong>{pool.length} selected</strong>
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
      <button class="action" disabled={!pool.length} onclick={startSelectedRun}>Start {length}-game run →</button>
    </footer>
  {/if}
  {#if screen === 'play' && run && run.phase.kind !== 'finished'}
    <footer class="abandon">
      {#if confirmAbandon}
        <p>Discard this run and its progress?</p>
        <div class="abandon-actions">
          <button onclick={() => confirmAbandon = false}>Keep playing</button>
          <button onclick={() => { run = null; navigate('menu') }}>Discard run</button>
        </div>
      {:else}
        <button onclick={() => confirmAbandon = true}>Abandon run</button>
      {/if}
    </footer>
  {/if}
</main>

<style>
  main:not(.home) { padding-top:clamp(10px, 2svh, 22px) }
  header { flex-wrap:wrap }
  header.stage-header { margin-bottom:12px }
  .bars { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:7%; width:100%; order:4 }
  .bars :global(.inventory-panel) { width:fit-content; max-width:100% }
  .bars :global(.inventory-panel:last-child) { justify-self:end }
  .loot-actions { justify-content:flex-end }
  .abandon { justify-content:flex-end; flex-wrap:wrap; gap:10px 16px }
  .abandon p { margin:0; margin-right:auto }
  .abandon-actions { display:flex; flex-wrap:wrap; gap:8px }
  .abandon-actions button { margin:0 }
  .history-confirmation { display:grid; gap:8px; padding:12px; border:1px solid #544669; border-radius:8px }
  .attempt-breakdown { padding:12px 16px; margin-bottom:16px }
  .stage-overview-divider { border:0; border-top:1px solid #544669; margin:24px 0 16px }
  #stage-overview-heading { margin:0 0 2px; font-size:18px }
  .attempt-actions { padding:12px 0 4px }
  .attempt-total { color:#ffd276 }
  .attempt-breakdown ul { margin:0; padding:0; list-style:none }
  .attempt-breakdown li { border-top:1px solid #544669; padding:8px 0 }
  .attempt-breakdown li div { display:flex; justify-content:space-between; gap:12px }
  .attempt-breakdown b { white-space:nowrap }
  .attempt-breakdown small { letter-spacing:0; text-transform:none }
  .run-end { gap:6px; padding:12px 16px }
  .run-end h2 { margin:0 0 2px; font-size:18px; line-height:1.4 }
  .run-end li { display:grid; align-content:center; min-height:52px; padding:6px 0 }
  .run-end small { display:block; font-size:13px; line-height:1.35 }
  .run-total { display:flex; justify-content:space-between; gap:12px; border-top:1px solid #68547f; padding-top:8px }
  .personal-best { display:flex; align-items:center; gap:6px; margin-inline-end:auto; color:#ffd276; font-weight:700 }
  .personal-best::before {
    content:''; flex:none; width:16px; height:16px; background:currentColor;
    clip-path:polygon(43.75% 0,56.25% 0,56.25% 18.75%,62.5% 18.75%,62.5% 37.5%,100% 37.5%,
      100% 50%,87.5% 50%,87.5% 56.25%,75% 56.25%,75% 68.75%,81.25% 68.75%,81.25% 93.75%,
      68.75% 93.75%,68.75% 87.5%,56.25% 87.5%,56.25% 75%,43.75% 75%,43.75% 87.5%,
      31.25% 87.5%,31.25% 93.75%,18.75% 93.75%,18.75% 68.75%,25% 68.75%,25% 56.25%,
      12.5% 56.25%,12.5% 50%,0 50%,0 37.5%,37.5% 37.5%,37.5% 18.75%,43.75% 18.75%);
  }
  .curse,.blessing { display:grid; grid-template-columns:36px 1fr; align-items:center; gap:12px; margin-bottom:14px }
  .with-modifier-art { grid-template-columns:36px minmax(0, 1fr) auto }
  .modifier-art { align-self:center; --normalized-icon-size:36px }
  .blessing { align-items:start }
  .blessing-content { min-width:0 }
  .blessing-choices { display:grid; gap:10px; margin:12px 0 0 }
  .blessing-choices button {
    width:100%; min-height:44px; padding:9px 12px; border:1px solid #5a8d7d;
    border-radius:8px; background:#18292c; color:#effaf5; font:inherit; text-align:left;
  }
  .blessing-choices button:hover { background:#23413d; transform:none }
  .blessing-choices p { margin:0 }
  .loot { gap:0; background:#19182dec; border:1px solid #504267; border-radius:12px; padding:4px 16px; margin-bottom:16px }
  .loot h1 { display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; font-size:26px; padding:6px 0 }
  .gold-amount { color:#ffd276 }
  .reward { display:grid; grid-template-columns:36px 1fr; align-items:center; gap:12px; padding:10px 0; border-top:1px solid #403953 }
  .reward small { margin-right:6px }
  .reward p { margin:0; font-size:14px }
  .starter-title { font-size:clamp(29px,4vw,44px) }
  .swaps { display:flex; flex-wrap:wrap; gap:8px; padding:6px 0 }
  .swaps button { margin:0; padding:8px 12px }
  .stage-revealed { animation:stage-reveal .3s ease-out }
  @keyframes stage-reveal { from { opacity:.2 } to { opacity:1 } }
  .slot { position:relative; display:grid }
  .slot.hidden :global(article) { visibility:hidden }
  .reveal { display:grid; place-content:center; gap:6px; font-size:18px; font-weight:700; border:1px solid #9676c4; border-radius:8px; background:radial-gradient(ellipse at center,#362955,#19182d); box-shadow:inset 0 0 0 5px #161326 }
  .slot .reveal { position:absolute; inset:0; width:100%; height:100%; text-align:center }
  .slot:first-child .reveal,.mystery { border-color:#ffcd73 }
  .slot:first-child small,.mystery span { color:#ffcd73 }
  .mystery { min-height:206px; border-radius:12px; font-size:19px }
  .mystery span { font:700 88px/1 Georgia,serif; text-shadow:0 4px #714266 }
  .home { width:min(1140px,90%) }
  .brand { font:900 clamp(19px,3vw,29px) Georgia,serif; color:#ffdb91; text-shadow:0 3px #985833; letter-spacing:-.025em; text-align:left }
  nav,.hud { display:flex; gap:8px; flex-wrap:wrap }
  nav { margin-left:auto }
  nav button,.abandon button,.setting { padding:9px 14px; background:#1b1b32; border:1px solid #544669; border-radius:7px; font-weight:650 }
  .game-controls { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,390px); align-items:start; gap:10px 20px }
  .game-sort { display:flex; width:fit-content; align-items:center; gap:8px; font-size:13px }
  .game-sort select { width:auto; padding:3px 6px; color:inherit; font:inherit }
  .game-sort select:focus { outline:1px solid #c7a8eb; outline-offset:2px }
  .stripped-option { position:relative; display:flex; width:fit-content; align-items:center; align-self:center; justify-self:end; gap:8px; font-size:14px }
  .stripped-option label { display:inline-flex; align-items:center; gap:5px; cursor:pointer }
  .stripped-option input { accent-color:#ffd276 }
  .stripped-help { color:#cfb6ff; font-weight:700; cursor:help }
  .stripped-tooltip { visibility:hidden; pointer-events:none; position:absolute; z-index:4; top:100%; right:0; width:220px; margin:4px 0; padding:8px;
    border:1px solid #68547f; border-radius:6px; background:#17152b; color:#fff6df; text-align:left }
  .stripped-help:hover + .stripped-tooltip { visibility:visible }
  @media(max-width:700px) { .game-controls { grid-template-columns:1fr } }
  nav button[aria-current="page"] { border-color:#ffd276 }
  .hud { order:3; width:100%; display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:8px; border-top:1px solid #403953; padding-top:12px }
  .stripped-hud { grid-template-columns:repeat(3,minmax(0,1fr)) }
  .hud div { padding:8px 12px }
  .hud div,.bars :global(.inventory-panel),.attempt-breakdown { border:1px solid #68547f; border-radius:8px; background:#242039 }
  .hud small { display:block; letter-spacing:1px }
  .hud strong { font:800 23px/1.2 monospace; color:#fff6df }
  .hud div:last-child strong { color:#ffda86 }
  .hud div > span { font-size:12px }
  .hud-amount { display:inline-flex; align-items:center; gap:6px }
  .hud-coin { display:inline-grid; place-items:center; width:20px; height:20px; font-size:19px; line-height:1 }
  .setting { display:flex; justify-content:space-between; padding:20px }
  .setting strong { color:#d2b5ff }
  .setting[aria-pressed=true] strong { color:#78e4ba }
  @media(max-width:500px) { .hud { grid-template-columns:repeat(2,minmax(0,1fr)) } }
  [role=alert] { color:#ff998b; margin-bottom:18px }
  .ascension { min-width:0; background:#201d32; border:1px solid #504267; border-radius:12px; padding:14px 18px }
  .ascension .setup { margin:0 }
  .ascension .length button { padding:9px clamp(8px, 3vw, 14px) }
  .ascension strong { color:#ffd276 }
  .ascension p { margin:0; font-size:14px }
  .token-count,.ascension .modifier-description { color:#ff998b }
  .shop-count { color:#a5d4ff }
  .setup { display:flex; align-items:center; flex-wrap:wrap; gap:12px 22px; margin-top:20px; color:#cfbfdc; font-size:14px }
  .run-length { position:relative }
  .run-length small { position:absolute; bottom:100%; left:0; font-size:11px; letter-spacing:1px }
  .length { display:flex; background:#191829; padding:4px; border:1px solid #514466; border-radius:10px }
  .length button { padding:9px 14px; font-weight:700; border-radius:6px }
  .length [aria-pressed=true] { background:#ffd276; color:#291d23 }
  .grid { margin:18px 0 }
  .game-setup { display:flex; flex-direction:column; height:100svh; padding-block:clamp(8px, 2svh, 24px) }
  .game-setup > header { flex:none; margin-bottom:clamp(8px, 2svh, 20px) }
  .game-controls, .game-selection { flex:none }
  .game-grid {
    --game-gap:clamp(6px, 1.4vw, 14px);
    --game-row:134px;
    flex:0 1 calc(3 * var(--game-row) + 2 * var(--game-gap) + 10px);
    min-height:234px; margin:10px 0 4px; padding:5px;
    grid-template-columns:repeat(3,minmax(0,1fr));
    grid-auto-rows:var(--game-row);
    gap:var(--game-gap); align-content:start;
    overflow-y:auto; scrollbar-width:none;
  }
  .game-grid::-webkit-scrollbar { display:none }
  .game-grid :global(button.card) {
    grid-template-columns:minmax(0,1fr); justify-content:stretch;
    min-width:0; padding:5px; gap:4px; scroll-margin:5px;
  }
  .game-grid :global(.card > span) { top:4px; right:4px; width:17px; height:17px; font-size:12px }
  .game-grid :global(.game-icon), .game-grid :global(button svg) { max-width:100% }
  .game-grid :global(button strong) { font-size:clamp(11px, 2.2vw, 16px); line-height:1.1 }
  .game-grid :global(button:is(:hover,:active)) { transform:none }
  .game-grid :global(button[aria-pressed="false"]:hover) { filter:grayscale(.55) brightness(1.1) }
  @media(max-width:650px) { .game-grid { --game-row:104px } }
  .game-selection { position:sticky; bottom:0; z-index:1; padding:10px 0 4px; background:#10101f }
  .action { flex-shrink:0 }
  .route { display:flex; gap:18px; width:100%; order:5 }
  .route > span { position:relative; border:1px solid #68547f; border-radius:50%; width:32px; line-height:30px; text-align:center; font:bold 15px/30px monospace; background:#1a162c }
  .route > span + span::before { content:''; width:18px; height:2px; position:absolute; top:14px; left:-19px; background:#68547f }
  .route .here { background:#ffcf75; color:#191326; box-shadow:0 0 18px #ffcf7544 }
  .route .cleared { color:#80edc4; border-color:currentColor }
  .stage-game-name {
    visibility:hidden; position:absolute; top:100%; left:0; z-index:2; width:max-content;
    max-width:calc(100vw - 232px); min-width:100px; padding:5px 8px; border:1px solid #68547f;
    border-radius:6px; background:#17152b; color:#fff6df; font:600 14px/1.4 "Segoe UI",system-ui,sans-serif;
  }
  .cleared:hover .stage-game-name { visibility:visible }
  .final-recap { margin:12px 0 }
  .final { color:#ffdb91; text-shadow:0 3px #803f42 }
  article.curse,article.curse small { color:#ffafa1; border-color:#ff998b }
  article.blessing,article.blessing small { color:#9df2d0; border-color:#78e4ba }
  .chest-sprite { animation:float 3s ease-in-out infinite; filter:drop-shadow(0 0 28px #fca84740); margin:2px 18px; pointer-events:none }
  .treasure button.action { transform:none }
  @keyframes float { 50% { transform:translateY(-8px) } }
  .treasure { display:grid; justify-items:center; gap:16px; padding-bottom:40px }
</style>
