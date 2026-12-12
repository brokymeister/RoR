<script lang="ts">
  import RelicCard from './components/RelicCard.svelte'
  import { capacity, chooseStarter, curseValue, owns, resolveGift } from './engine/relics'
  import { levels, rules, startingRetries, type Ascension } from './data/ascensions'
  import GameCard from './components/GameCard.svelte'
  import Shop from './components/Shop.svelte'
  import { openChest, collect, leaveShop } from './engine/rewards'
  import { hasShop } from './engine/shop'
  import ObjectiveCard from './components/ObjectiveCard.svelte'
  import { games, reserveGame } from './data/games'
  import Consumables from './components/Consumables.svelte'
  import type { RunLength } from './types/run'
  import { createRun, retryValue, greedBonus, finalize, retry, review, totals, type Run } from './engine/run'

  let pool = $state.raw(games)
  const lengths: RunLength[] = [3, 4, 5]
  let length = $state<RunLength>(3)
  let ascension = $state<Ascension>(0)
  let settings = $derived(rules(ascension))
  let missing = $derived(length - pool.length)
  let run = $state<Run | null>(null)
  let current = $derived(run && review(run))
  let score = $derived(run && totals(run))
</script>

<svelte:head><title>RoR · {current?.stage.game.name ?? run?.phase.kind ?? 'Run setup'}</title></svelte:head>
<main>
  <header><b>RoR</b>
    {#if run && score}
      <small>A{run.ascension} · Score {score.total} · Retries {run.retries + run.ticketRetries}{run.ticketRetries ? ' (' + run.ticketRetries + ' from tickets)' : ''} · {run.wallet.gold}g</small>
    {:else}
      <small>Ascension {ascension}</small>
    {/if}
  </header>
  {#if run && run.phase.kind === 'starter'}
    {@const active = run}
    <small>{active.length} games · Starting relic</small>
    <h1>Choose your relic</h1>
    <p>Pick one passive effect for the entire run.</p>
    <div class="grid">
      {#each run.phase.choices as relic}
        <RelicCard {relic} choose={() => chooseStarter(active, relic.name)} />
      {/each}
    </div>
  {:else if run && run.pendingGift}
    {@const active = run}
    <small>Traveling Merchant’s Tote · Inventory full</small>
    <h1>{run.pendingGift.name}</h1>
    <p>{run.pendingGift.description}</p>
    <section class="results">
      {#each active.wallet.inventory as item, i}
        <button class="retry" onclick={() => resolveGift(active, i)}>Replace {item.name}</button>
      {/each}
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
    <small>Stage {run.results.length} rewards</small>
    <h1>+{loot.gold}g</h1>
    <section class="results" aria-live="polite">
      <RelicCard relic={loot.relic} />
      {#if loot.gift}<article>Tote gift · {loot.gift.name}</article>{/if}
      {#each active.stages[active.results.length]?.modifiers ?? [] as modifier}
        <article><small>{modifier.kind}</small>Revealed next stage{modifier.points ? ' · +' + curseValue(active.wallet, modifier) + ' pts on primary success' : ''}</article>
      {/each}
      {#if loot.consumable}
        <article><small>Consumable</small>{loot.consumable.name}</article>
      {/if}
      {#if loot.overflow}
        <p>Inventory full. Replace one item or leave the new consumable behind.</p>
        {#each active.wallet.inventory as item, i}
          <button class="retry" onclick={() => collect(active, i)}>Replace {item.name}</button>
        {/each}
      {/if}
    </section>
    <footer>
      <p>Use consumables during the next stage.</p>
      <button class="action" onclick={() => collect(active)}>
        {loot.overflow ? 'Keep current inventory and continue' : hasShop(run.length, run.results.length) ? 'Visit shop' : 'Next stage'} →
      </button>
    </footer>
  {:else if run && run.phase.kind === 'shop'}
    {@const active = run}
    <Shop bind:run bind:stock={run.phase.stock} leave={() => leaveShop(active)} />
  {:else if run && current}
    {@const active = run}
    <small>Stage {active.results.length + 1} / {active.stages.length} · Attempt {active.attempt.number}</small>
    <h1 aria-live="polite">{current.stage.game.name}</h1>
    {#each current.stage.modifiers as modifier}
      <article>
        <small>{modifier.kind} · {modifier.points ? '+' + curseValue(active.wallet, modifier) + ' pts on primary success' : 'Placeholder'}</small>
        {modifier.name}
      </article>
    {/each}
    <p>Play the game, then record each objective. You can correct your marks before finalizing.</p>
    <div class="stage">
      <GameCard game={current.stage.game} selected />
      <section>
        {#each current.objectives as objective (objective.id)}
          <ObjectiveCard {objective} wallet={active.wallet} bind:mark={active.attempt.marks[objective.id]} />
        {/each}
      </section>
    </div>
    {#key active.attempt}
      <Consumables bind:run stage={current.stage} />
    {/key}
    <footer>
      <div aria-live="polite">
        <strong>Attempt score · {current.score} pts</strong>
        {#if owns(active.wallet, 'Snowball')}
          <p>Snowball · {current.streak * 5}% at end of attempt. Each success adds 5% up to 50% in display order. A miss resets it.</p>
        {/if}
        {#if current.stageBonus}<p>Stage relic bonus · +{current.stageBonus}%</p>{/if}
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
      <button class="action" disabled={!current.result} onclick={() => run = finalize(active)}>
        {active.results.length + 1 === active.stages.length ? 'Finish run' : 'Finalize stage'} →
      </button>
    </footer>
  {:else if run && score}
    <small>Run complete</small>
    <h1>Final score · {score.total}</h1>
    <section class="results">
      {#each run.results as result, i}
        <details>
          <summary>Stage {i + 1} · {result.game} — {result.score} pts</summary>
          <small>Attempt {result.attempts}</small>
          {#each result.modifiers as modifier}
            <p>{modifier.kind} · {modifier.name}
              {#if modifier.kind === 'curse'}(+{result.cursePoints ? modifier.points : 0} pts){/if}
            </p>
          {/each}
          {#if result.outcomes.some(o => o.objective.category === 'primary' && !o.passed)}
            <p>Primary failed. Completed secondaries earned no points.</p>
          {/if}
          {#each result.outcomes as outcome}
            <p>{outcome.passed ? '✓' : '✕'} {outcome.objective.description} {outcome.objective.boost ?? ''} (+{outcome.earned})</p>
          {/each}
          {#if result.stageBonus}<p>Stage relic bonus · +{result.stageBonus}%</p>{/if}
        </details>
      {/each}
    </section>
    <footer>
      <div>Stages · {score.stages} pts<p>Unused eligible retries · {run.retries} × {retryValue(run)} = {score.bonus} pts</p>
        {#if greedBonus(run)}<p>Crown of Greed · {greedBonus(run)} pts</p>{/if}
        <p>Ascension {run.ascension} · {score.stages + score.bonus + greedBonus(run)} × {rules(run.ascension).scorePercent / 100} → {score.total} pts</p>
        {#if run.ticketRetries}<p>Unused ticket retries · {run.ticketRetries} × 0 = 0 pts</p>{/if}
      </div>
      <button class="action" onclick={() => run = null}>New run →</button>
    </footer>
    <p>The final total rounds to the nearest point. Results are temporary. Starting another run or refreshing clears them.</p>
  {:else}
    <small>Game pool</small>
    <h1>Choose your games</h1>
    <p>Choose a pool. Each stage reveals one random game without repeats.</p>
    <div class="setup">
      <div class="length" role="group" aria-label="Run length">
        {#each lengths as count}
          <button aria-pressed={length === count} onclick={() => length = count}>{count} games</button>
        {/each}
      </div>
      <span>{startingRetries(length, ascension)} shared {startingRetries(length, ascension) === 1 ? 'retry' : 'retries'} · Shops after stages 1 and {length - 1}</span>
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
      <div aria-live="polite">
        <p>Objectives · {settings.weights.easy}% Easy · {settings.weights.normal}% Normal · {settings.weights.hard}% Hard</p>
        <p>{settings.blessingPercent}% chest blessing chance · {settings.slots} consumable {settings.slots === 1 ? 'slot' : 'slots'}
          {settings.guaranteedCurse ? ' · One removable curse every stage' : ''}</p>
      </div>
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
        {:else if missing === 0}
          <p>All selected games will appear in random order. Broken Compass uses Placeholder Arena.</p>
        {:else}
          <p>Draw {length} games from your selection. Broken Compass can swap in an unused game.</p>
        {/if}
      </div>
      <button class="action" disabled={missing > 0} onclick={() => run = createRun(pool, length, reserveGame, Math.random, ascension)}>Start {length}-game run →</button>
    </footer>
    <p>Sample objectives · 50g · Refreshing clears your run.</p>
  {/if}
  {#if run && run.wallet.relics.length}
    <details>
      <summary>Inventory ({run.wallet.inventory.length}/{capacity(run.wallet)}) · Relics ({run.wallet.relics.length})</summary>
      <p>Consumables · {run.wallet.inventory.map(i => i.name).join(', ') || 'Empty'}</p>
      <div class="grid">
        {#each run.wallet.relics as relic}<RelicCard {relic} />{/each}
      </div>
    </details>
  {/if}
</main>

<style>
  .ascension { margin-top:16px; background:#201d32; border:1px solid #504267; border-radius:12px; padding:14px 18px }
  .ascension .setup { margin:0 }
  .ascension .length button { padding:9px clamp(8px, 3vw, 14px) }
  .ascension strong { color:#ffd276 }
  .ascension p { margin:0; font-size:14px }
  .setup { display:flex; align-items:center; flex-wrap:wrap; gap:12px 22px; margin-top:20px; color:#cfbfdc; font-size:14px }
  .length { display:flex; background:#191829; padding:4px; border:1px solid #514466; border-radius:10px }
  .length button { padding:9px 14px; font-weight:700; border-radius:6px }
  .length [aria-pressed=true] { background:#ffd276; color:#291d23 }
  .grid { margin:18px 0 }
  .action { flex-shrink:0 }
  .treasure { display:grid; justify-items:center; gap:16px; padding-bottom:40px }
  svg { filter:drop-shadow(0 0 28px #fca84740); margin:18px }
</style>
