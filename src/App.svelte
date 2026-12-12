<script lang="ts">
  import ItemIcon from './components/ItemIcon.svelte'
  import GoldIcon from './components/GoldIcon.svelte'
  import RetryToken from './components/RetryToken.svelte'
  import InventoryBar from './components/InventoryBar.svelte'
  import Landscape from './components/Landscape.svelte'
  import MainMenu from './components/MainMenu.svelte'
  import Breakdown from './components/Breakdown.svelte'
  import Records from './components/Records.svelte'
  import { openSave, record, type Entry } from './stores/saves'
  import RelicCard from './components/RelicCard.svelte'
  import { capacity, chooseStarter, curseValue, owns, resolveGift } from './engine/relics'
  import { levels, rules, startingRetries, type Ascension } from './data/ascensions'
  import GameCard from './components/GameCard.svelte'
  import Shop from './components/Shop.svelte'
  import { openChest, collect, leaveShop } from './engine/rewards'
  import { hasShop, shopCount } from './engine/shop'
  import ObjectiveCard from './components/ObjectiveCard.svelte'
  import { games, reserveGame } from './data/games'
  import Consumables from './components/Consumables.svelte'
  import type { RunLength } from './types/run'
  import { createRun, retryValue, greedBonus, finalize, retry, review, startingGold, totals, type Run } from './engine/run'

  let pool = $state.raw(games)
  const lengths: RunLength[] = [3, 4, 5]
  let length = $state<RunLength>(3)
  let ascension = $state<Ascension>(0)
  let settings = $derived(rules(ascension))
  let tokens = $derived(startingRetries(length, ascension))
  const ascensionDescriptions = [
    'No difficulty modifiers',
    'One fewer retry token',
    'Blessings are less common',
    'One fewer item slot',
    'Harder objectives are more common',
    'Guaranteed curse on each stage',
  ]
  let missing = $derived(length - pool.length)
  let save: ReturnType<typeof openSave> | undefined
  let warning = $state('')
  try {
    save = openSave()
  } catch {
    warning = 'Local storage is unavailable or unreadable. Playing without saving. Existing data will be left untouched.'
  }
  let run = $state<Run | null>(save?.data.active ?? null)
  let history = $state.raw<Entry[]>(save?.data.history ?? [])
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

  function navigate(next: Screen) {
    if (next === 'records') back = screen === 'play' ? 'play' : 'menu'
    screen = next
    confirmAbandon = false
    confirmDeleteHistory = false
  }

  let confirmDeleteHistory = $state(false)
  let historyStatus = $state('')

  function deleteHistory() {
    try {
      save?.write({ active: run?.phase.kind === 'finished' ? null : run, history: [] })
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
      save.write({ active: run?.phase.kind === 'finished' ? null : run, history })
      warning = ''
    } catch {
      warning = 'Changes are only in memory. Storage may be full or another tab changed this save.'
    }
  })

  // Reset scrolling on navigation, never while reporting an objective.
  let view = $derived(screen === 'play' ? run?.pendingGift ? 'gift' : run?.phase.kind ?? 'setup' : screen)
  $effect(() => {
    if (view) window.scrollTo(0, 0)
  })

  function finishStage(active: Run) {
    if (active.phase.kind !== 'stage') return
    const next = finalize(active)
    if (next.phase.kind === 'finished') history = [record(next), ...history]
    run = next
    confirmAbandon = false
  }
  let current = $derived(run && review(run))
  let visibleGame = $derived(current?.stage.revealedSlots ? current.stage.game : undefined)
  let score = $derived(run && totals(run))
</script>

<svelte:head><title>Roguelike of Roguelikes · {screen === 'play' ? visibleGame?.name ?? run?.phase.kind ?? 'Run setup' : screen}</title></svelte:head>
<main class:reduced class:quiet class:home={screen === 'menu'}>
  <Landscape bright={screen === 'menu'} tint={screen === 'play' ? visibleGame?.color : undefined} />
  {#if screen !== 'menu'}
    <header>
      <button class="brand" aria-label="Roguelike of Roguelikes main menu" onclick={() => navigate('menu')}>RoR</button>
      {#if screen === 'play' && run && score}
        <div class="hud">
          <div><small>Ascension</small><strong>{run.ascension}</strong></div>
          <div><small>Score</small><strong>{score.total}</strong></div>
          <div><small>Retry tokens</small><strong class="hud-amount">{run.retries + run.ticketRetries}<span class="hud-coin"><RetryToken /></span></strong>
            {#if run.ticketRetries}<span>({run.ticketRetries} from tickets)</span>{/if}
          </div>
          <div><small>Gold</small><strong class="hud-amount">{run.wallet.gold}<span class="hud-coin"><GoldIcon /></span></strong></div>
        </div>
        <div class="route" role="group" aria-label="Stage progress">
          {#each run.stages as _, i}
            <span class:cleared={i < run.results.length} class:here={i === run.results.length}
              aria-current={i === run.results.length ? 'step' : undefined}
              aria-label={'Stage ' + (i + 1) + (i < run.results.length ? ' complete' : '')}>
              {i < run.results.length ? '✓' : i + 1}
            </span>
          {/each}
        </div>
      {/if}
      <nav>
        {#if screen === 'play'}
          <button onclick={() => navigate('records')}>Records</button>
        {:else if screen === 'records' && back === 'play'}
          <button onclick={() => navigate('play')}>Back</button>
        {/if}
        <button onclick={() => navigate('menu')}>Menu</button>
      </nav>
      {#if screen === 'play' && run && run.phase.kind !== 'finished'}
        <div class="bars">
          <InventoryBar label="Relics" items={run.wallet.relics} slots={1} />
          <InventoryBar label="Items" items={run.wallet.inventory} slots={capacity(run.wallet)} reverse
            discard={index => run?.wallet.inventory.splice(index, 1)} />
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
    <Records {history} initialLength={run?.length ?? length} />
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
    <h1>{run.pendingGift.name}</h1>
    <p>{run.pendingGift.description}</p>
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
      <svg viewBox="0 0 100 80" width="164" aria-hidden="true">
        <path fill="#894029" stroke="#ffbd56" stroke-width="5" d="M8 70V24Q8 9 22 9H78Q92 9 92 24V70Z"/>
        <path fill="#ffbd56" d="M19 10H27V70H19ZM73 10H81V70H73ZM8 30H92V38H8Z"/>
        <path fill="#ffe5a0" d="M39 26H61V48H39Z"/>
        <path fill="#331832" d="M47 32H53V42H47Z"/>
      </svg>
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
              <p>{item.description}</p>
            </div>
          </div>
        {/if}
      {/each}
      {#each active.stages[active.results.length]?.modifiers ?? [] as modifier}
        <div class="reward">
          <span class="modifier-icon" class:curse-icon={modifier.kind === 'curse'} aria-hidden="true">{modifier.kind === 'curse' ? '☠' : '✦'}</span>
          <div><small>{modifier.kind}</small> <strong>Next stage</strong>
            <p>Revealed after the game and objectives.</p>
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
    <Shop bind:run bind:stock={run.phase.stock} leave={() => leaveShop(active)} />
  {:else if run && current}
    {@const active = run}
    <small>Stage {active.results.length + 1} / {active.stages.length} · Attempt {active.attempt.number}</small>
    {@const stage = current.stage}
    {@const allOpen = !!visibleGame && current.objectives.every((objective, i) => objective.boost === 'Bounty Contract' || stage.revealedSlots?.includes(i))}
    <h1 aria-live="polite">{visibleGame?.name ?? 'Unknown game'}</h1>
    <p>{!visibleGame ? 'Reveal your game to unlock its objectives.' : !allOpen ? 'Reveal each objective in any order.' : 'Play the game, then record each objective. You can correct your marks before finalizing.'}</p>
    <div class="stage">
      {#if visibleGame}
        <GameCard game={visibleGame} selected />
      {:else}
        <button class="reveal mystery" onclick={() => stage.revealedSlots = []}>
          <span aria-hidden="true">?</span>Reveal game
        </button>
      {/if}
      <section>
        {#each current.objectives as objective, i (objective.id)}
          {@const hidden = !stage.revealedSlots?.includes(i) && !(visibleGame && objective.boost === 'Bounty Contract')}
          <div class="slot" class:hidden>
            <ObjectiveCard {objective} wallet={active.wallet} bind:mark={active.attempt.marks[objective.id]} />
            {#if hidden}
              <button class="reveal" disabled={!visibleGame} onclick={() => stage.revealedSlots?.push(i)}>
                <small>{i ? 'Secondary ' + i : 'Primary'}</small>
                {visibleGame ? 'Reveal objective' : 'Locked'}
              </button>
            {/if}
          </div>
        {/each}
      </section>
    </div>
    {#if allOpen}
    {#each stage.modifiers.filter(m => m.kind === 'blessing') as modifier}
      <article class="blessing">
        <small>Blessing · Placeholder</small>
        {modifier.name}
      </article>
    {/each}
    {#each stage.modifiers.filter(m => m.kind === 'curse') as modifier}
      <article class="curse">
        <small>Curse · +{curseValue(active.wallet, modifier)} pts on primary success</small>
        {modifier.name}
      </article>
    {/each}
    {#key active.attempt}
      <Consumables bind:run stage={current.stage} />
    {/key}
    <section class="attempt-breakdown" aria-label="Attempt score breakdown">
      <ul>
        {#each current.objectiveScores as row (row.objective.id)}
          <li>
            <div><strong>{row.objective.description}</strong><b>{row.earned} pts</b></div>
            <small>
              {#if row.mark === undefined}Unmarked
              {:else if !row.mark}Failed
              {:else if !current.primaryPassed}Primary completion required
              {:else}Base {row.base} pts{row.bonuses.length ? ' · ' + row.bonuses.join(' · ') : ''}{/if}
            </small>
          </li>
        {/each}
        {#each stage.modifiers.filter(m => m.kind === 'curse') as modifier}
          <li>
            <div><strong>Curse · {modifier.name}</strong><b>{current.primaryPassed ? curseValue(active.wallet, modifier) : 0} pts</b></div>
            <small>
              {#if current.primaryPassed}
                Base 50 pts{owns(active.wallet, 'Evil Tome') ? ' · Evil Tome +20 pts' : ''}{modifier.points === 100 ? ' · Devil’s Contract ×2' : ''}{modifier.rerolled && owns(active.wallet, 'Scholar’s Lens') ? ' · Scholar’s Lens +10%' : ''}
              {:else}Primary completion required{/if}
            </small>
          </li>
        {/each}
        {#each current.stageBonuses as bonus}
          <li><div><strong>{bonus} · +25% of subtotal</strong><b>+{current.subtotal * 25 / 100} pts</b></div></li>
        {/each}
      </ul>
    <footer class="attempt-actions">
      <div aria-live="polite">
        <strong class="attempt-total">Total attempt score · {current.score} pts</strong>
        {#if owns(active.wallet, 'Snowball')}
          <p>Snowball · {current.streak * 5}% at end of attempt. Each success adds 5% up to 50% in display order. A miss resets it.</p>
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
  {:else if run && score}
    {@const greed = greedBonus(run)}
    {@const subtotal = score.stages + score.bonus + greed}
    {@const multiplier = rules(run.ascension).scorePercent / 100}
    <small>Run complete</small>
    <h1 class="final">Final score · {score.total}</h1>
    <Breakdown {run} />
    <section class="attempt-breakdown run-end" aria-labelledby="run-score-heading">
      <h2 id="run-score-heading">Run score breakdown</h2>
      <ul>
        <li><div><strong>Stage scores</strong><b>{score.stages} pts</b></div></li>
        <li>
          <div><strong>Unused retry tokens</strong><b>+{score.bonus} pts</b></div>
          <small>{run.retries} × {retryValue(run)} pts{owns(run.wallet, 'Phoenix Feather') ? ' · Phoenix Feather doubles token value' : ''}</small>
        </li>
        {#if run.ticketRetries}
          <li><div><strong>Unused tokens from Retry Tickets · {run.ticketRetries}</strong><b>0 pts</b></div></li>
        {/if}
        {#if owns(run.wallet, 'Crown of Greed')}
          <li>
            <div><strong>Crown of Greed</strong><b>+{greed} pts</b></div>
            <small>{run.wallet.gold} gold × 0.5 pts</small>
          </li>
        {/if}
        <li>
          <div><strong>Ascension {run.ascension}</strong><b>×{multiplier}</b></div>
          <small>{subtotal} pts before multiplier · final result rounded to the nearest point</small>
        </li>
      </ul>
      <strong class="attempt-total">Final score · {score.total} pts</strong>
    </section>
    <footer class="loot-actions">
      <button class="action" onclick={() => run = null}>New run</button>
    </footer>
  {:else}
    <h1>Choose your games</h1>
    <div class="setup">
      <div class="length" role="group" aria-label="Run length">
        {#each lengths as count}
          <button aria-pressed={length === count} onclick={() => length = count}>{count} games</button>
        {/each}
      </div>
      <span><strong class="token-count">{tokens} retry {tokens === 1 ? 'token' : 'tokens'}</strong> · <strong class="gold-amount">{startingGold} <GoldIcon /></strong> · <strong class="shop-count">{shopCount(length)} shops</strong></span>
    </div>
    <section class="ascension">
      <div class="setup">
        <small>Ascension</small>
        <div class="length" role="group" aria-label="Ascension">
          {#each levels as level}
            <button aria-pressed={ascension === level} onclick={() => ascension = level}>{level}</button>
          {/each}
        </div>
        <strong>×{settings.scorePercent / 100} final score</strong>
      </div>
      <p class:modifier-description={ascension > 0} aria-live="polite">{ascensionDescriptions[ascension]}</p>
    </section>
    <div class="grid">
      {#each games as game (game.id)}
        <GameCard {game} selected={pool.includes(game)}
          toggle={() => pool = pool.includes(game) ? pool.filter(g => g !== game) : [...pool, game]} />
      {/each}
    </div>
    <footer>
      <div aria-live="polite">
        <strong>{pool.length} of {games.length} selected</strong>
        {#if missing > 0}
          <p>Select {missing} more {missing === 1 ? 'game' : 'games'} to begin.</p>
        {/if}
      </div>
      <button class="action" disabled={missing > 0} onclick={() => run = createRun(pool, length, reserveGame, Math.random, ascension)}>Start {length}-game run →</button>
    </footer>
  {/if}
  {#if screen === 'play' && run && run.phase.kind !== 'finished'}
    <footer class="abandon">
      {#if confirmAbandon}
        <p>Discard this run and its progress?</p>
        <div class="abandon-actions">
          <button class="retry" onclick={() => confirmAbandon = false}>Keep playing</button>
          <button class="retry" onclick={() => { run = null; navigate('menu') }}>Discard run</button>
        </div>
      {:else}
        <button class="retry" onclick={() => confirmAbandon = true}>Abandon run</button>
      {/if}
    </footer>
  {/if}
</main>

<style>
  header { flex-wrap:wrap }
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
  .attempt-actions { padding:12px 0 4px }
  .attempt-total { color:#ffd276 }
  .attempt-breakdown ul { margin:0; padding:0; list-style:none }
  .attempt-breakdown li { border-top:1px solid #544669; padding:8px 0 }
  .attempt-breakdown li div { display:flex; justify-content:space-between; gap:12px }
  .attempt-breakdown b { white-space:nowrap }
  .attempt-breakdown small { letter-spacing:0; text-transform:none }
  .curse,.blessing { margin-bottom:14px }
  .loot { gap:0; background:#19182dec; border:1px solid #504267; border-radius:12px; padding:4px 16px; margin-bottom:16px }
  .loot h1 { display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; font-size:26px; padding:6px 0 }
  .gold-amount { color:#ffd276 }
  .reward { display:grid; grid-template-columns:36px 1fr; align-items:center; gap:12px; padding:10px 0; border-top:1px solid #403953 }
  .reward small { margin-right:6px }
  .reward p { margin:0; font-size:14px }
  .starter-title { font-size:clamp(29px,4vw,44px) }
  .modifier-icon { justify-self:center; font-size:32px; line-height:1; color:#9df2d0 }
  .curse-icon { color:#ffafa1 }
  .swaps { display:flex; flex-wrap:wrap; gap:8px; padding:6px 0 }
  .swaps button { margin:0; padding:8px 12px }
  .slot { position:relative; display:grid }
  .slot.hidden :global(article) { visibility:hidden }
  .reveal { display:grid; place-content:center; gap:6px; font-size:18px; font-weight:700; border:1px solid #9676c4; border-radius:8px; background:radial-gradient(ellipse at center,#362955,#19182d); box-shadow:inset 0 0 0 5px #161326 }
  .slot .reveal { position:absolute; inset:0; width:100%; height:100% }
  .slot:first-child .reveal,.mystery { border-color:#ffcd73 }
  .slot:first-child small,.mystery span { color:#ffcd73 }
  .mystery { min-height:206px; border-radius:12px; font-size:19px }
  .mystery span { font:700 88px/1 Georgia,serif; text-shadow:0 4px #714266 }
  .home { width:min(1140px,90%) }
  .brand { font:900 clamp(19px,3vw,29px) Georgia,serif; color:#ffdb91; text-shadow:0 3px #985833; letter-spacing:-.025em; text-align:left }
  nav,.hud { display:flex; gap:8px; flex-wrap:wrap }
  nav { margin-left:auto }
  nav button,.setting { padding:9px 14px; background:#1b1b32; border:1px solid #544669; border-radius:7px; font-weight:650 }
  .hud { order:3; width:100%; display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:8px; border-top:1px solid #403953; padding-top:12px }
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
  .ascension { margin-top:16px; background:#201d32; border:1px solid #504267; border-radius:12px; padding:14px 18px }
  .ascension .setup { margin:0 }
  .ascension .length button { padding:9px clamp(8px, 3vw, 14px) }
  .ascension strong { color:#ffd276 }
  .ascension p { margin:0; font-size:14px }
  .token-count,.ascension .modifier-description { color:#ff998b }
  .shop-count { color:#a5d4ff }
  .setup { display:flex; align-items:center; flex-wrap:wrap; gap:12px 22px; margin-top:20px; color:#cfbfdc; font-size:14px }
  .length { display:flex; background:#191829; padding:4px; border:1px solid #514466; border-radius:10px }
  .length button { padding:9px 14px; font-weight:700; border-radius:6px }
  .length [aria-pressed=true] { background:#ffd276; color:#291d23 }
  .grid { margin:18px 0 }
  .action { flex-shrink:0 }
  .route { display:flex; gap:18px; width:100%; order:5 }
  .route span { position:relative; border:1px solid #68547f; border-radius:50%; width:32px; line-height:30px; text-align:center; font:bold 15px/30px monospace; background:#1a162c }
  .route span+span::before { content:''; width:18px; height:2px; position:absolute; top:14px; left:-19px; background:#68547f }
  .route .here { background:#ffcf75; color:#191326; box-shadow:0 0 18px #ffcf7544 }
  .route .cleared { color:#80edc4; border-color:currentColor }
  .final { color:#ffdb91; text-shadow:0 3px #803f42 }
  article.curse,article.curse small { color:#ffafa1; border-color:#ff998b }
  article.blessing,article.blessing small { color:#9df2d0; border-color:#78e4ba }
  .treasure svg { animation:float 3s ease-in-out infinite }
  @keyframes float { 50% { transform:translateY(-8px) } }
  .treasure { display:grid; justify-items:center; gap:16px; padding-bottom:40px }
  svg { filter:drop-shadow(0 0 28px #fca84740); margin:18px }
</style>
