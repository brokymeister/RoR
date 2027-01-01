<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { games } from '../data/games'
  import { difficultyIcon, gameIcon, primaryArtworkFor } from '../data/gameAssets'
  import { rewardGuide } from '../data/playGuide'
  import { generateStages } from '../engine/generation'
  import { review, startRun } from '../engine/run'
  import GameCard from './GameCard.svelte'
  import ObjectiveCard from './ObjectiveCard.svelte'
  import PixelSprite from './PixelSprite.svelte'

  let { hasRun, close, proceed }: { hasRun: boolean; close: () => void; proceed: () => void } = $props()
  const pages = ['Welcome', 'Objectives', 'Mechanics', 'Ready to play']
  let page = $state(0)
  let dialog: HTMLDialogElement
  let content: HTMLDivElement
  let heading = $state<HTMLHeadingElement>()

  // This run exists only while the guide is open. It never enters the active save slot.
  const createExample = () => startRun(generateStages(games, 3))
  let practice = $state(createExample())
  const stage = $derived(review(practice)!)
  const artwork = $derived(primaryArtworkFor(stage.stage.game))

  onMount(() => dialog.showModal())

  async function goTo(index: number) {
    page = index
    await tick()
    content.scrollTop = 0
    heading?.focus({ preventScroll: true })
  }
</script>

<dialog bind:this={dialog} onclose={close} aria-labelledby="guide-title">
  <div class="top">
    <h2 id="guide-title">How to Play</h2>
    <small>{page + 1} / {pages.length}</small>
    <button class="close" aria-label="Close guide" onclick={() => dialog.close()}>×</button>
  </div>
  <nav aria-label="Guide pages">
    {#each pages as label, i}
      <button aria-current={page === i ? 'step' : undefined} onclick={() => goTo(i)}>{label}</button>
    {/each}
  </nav>

  <div class="content" bind:this={content}>
    {#key page}
      <div class="page">
        {#if page === 0}
          <h3 tabindex="-1" bind:this={heading}>Your favorite games. One roguelike run.</h3>
          <p><strong>RoR (Roguelike of Roguelikes)</strong> combines your favorite games into one roguelike run. Your goal is to earn as many points as possible by completing objectives across all the games in your run.</p>
          <p>Choose the games you want to play and the number of stages in your run. Each stage, RoR randomly selects a game from your pool and gives you a set of objectives for that game.</p>
          <p>Play each game outside RoR. Launch it as usual, tackle the objectives, then come back here to record your results and see your score.</p>
          <div class="example">
            <div class="example-bar">
              <small>Example run</small>
              <button class="shuffle standard-button" onclick={() => practice = createExample()}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3"/></svg>
                Randomize example
              </button>
            </div>
            <ol aria-live="polite" aria-atomic="true">
              {#each practice.stages as { game }, i (game.id)}
                <li>
                  <div class="cover" aria-hidden="true"><GameCard {game} compact /></div>
                  <small>Stage {i + 1}</small>
                  <strong>{game.name}</strong>
                </li>
              {/each}
            </ol>
          </div>
          <p class="tip"><strong>Here's how a run works.</strong> In this example, you start by completing objectives in {stage.stage.game.name}, then move on to {practice.stages[1]!.game.name}, and finally {practice.stages[2]!.game.name}. Your points carry over between stages, and your goal is to finish the run with the highest score possible!</p>
        {:else if page === 1}
          <h3 tabindex="-1" bind:this={heading}>Objectives &amp; Scoring</h3>
          <p>Each stage starts with one <strong>primary objective</strong> and two <strong>secondary objectives</strong>. Complete these objectives during your run to earn points. Harder objectives give more points.</p>
          <table aria-label="Base points by objective difficulty">
            <thead>
              <tr><th scope="col">Base points</th><th scope="col">Easy</th><th scope="col">Normal</th><th scope="col">Hard</th></tr>
            </thead>
            <tbody>
              <tr><th scope="row">Primary objective</th><td>50</td><td>100</td><td>150</td></tr>
              <tr><th scope="row">Secondary objective</th><td>25</td><td>50</td><td>75</td></tr>
            </tbody>
          </table>
          <p class="tip"><strong>Primary objective penalty</strong><br />
            Failing the primary objective reduces the points you earn from secondary objectives, so always prioritize completing it!
          </p>
          <h4>Try It Yourself</h4>
          <p>Mark the objectives below as completed or failed to see how your score changes.</p>
          <div class="practice-panel">
            <div class="score">
              <span aria-live="polite" aria-atomic="true">Practice score <strong>{stage.score} pts</strong></span>
              <button class="standard-button" onclick={() => practice.attempt.marks = {}}>Reset</button>
            </div>
            <div class="breakdown" aria-live="polite">
              {#each stage.objectiveScores as goal, i}
                {#if goal.mark !== undefined}
                  <span>{i === 0 ? 'Primary' : 'Secondary ' + i} <strong>+{goal.earned}</strong></span>
                {/if}
              {/each}
            </div>
          </div>
          <div class="objectives">
            {#each stage.objectiveScores as { objective, cardPoints, stretchRange } (objective.id)}
              <ObjectiveCard {objective} {cardPoints} {stretchRange} wallet={practice.wallet} primaryArtwork={artwork}
                objectiveIcon={gameIcon(objective.gameId, objective.iconId) ??
                  (objective.category === 'primary' && !artwork ? difficultyIcon(objective.gameId, objective.difficulty) : undefined)}
                bind:mark={practice.attempt.marks[objective.id]} />
            {/each}
          </div>
        {:else if page === 2}
          <h3 tabindex="-1" bind:this={heading}>Run Mechanics</h3>
          <p>In Standard Mode, you'll collect items and relics that give you an advantage and make every run unique.</p>
          <p>Start your run by choosing 1 of 3 relics. Between stages, receive rewards automatically and visit the Shop to purchase items. You may also encounter blessings and curses along the way!</p>
          <p>Learn about each mechanic specifically below.</p>
          <div class="rewards">
            {#each rewardGuide as reward}
              <div class="reward">
                <PixelSprite path={reward.icon} size="34px" />
                <div>
                  <strong>{reward.name}</strong>
                  <p>{reward.description}</p>
                </div>
              </div>
            {/each}
          </div>
        {:else}
          <h3 tabindex="-1" bind:this={heading}>Ready for Your First Run?</h3>
          <p><strong>1. Choose Your Games</strong><br />Select the games you want to play.</p>
          <p><strong>2. Configure Your Run</strong><br />Choose your run length, difficulty, and game mode.</p>
          <p><strong>3. Play Each Stage</strong><br />Review the Game Rules and complete as many objectives as possible.</p>
          <p><strong>4. Record Your Results</strong><br />Mark your objectives as completed or failed, then retry or move on.</p>
          <p><strong>5. Finish Your Run</strong><br />Check your final score and try to beat your personal best!</p>
          <p class="tip"><strong>Remember!</strong> Failing an objective doesn't end your run.</p>
          <h4>Still Have Questions?</h4>
          <div class="questions">
            <details>
              <summary>What is Ascension?</summary>
              <p>Ascension increases the difficulty of your run in exchange for a higher score multiplier.</p>
            </details>
            <details>
              <summary>What is Stripped Mode?</summary>
              <p>Stripped Mode removes relics, items, and the Shop, allowing you to focus solely on objectives.</p>
            </details>
            <details>
              <summary>Can I customize my games?</summary>
              <p>Yes! You can adjust individual game settings, including difficulty and which characters can appear in your run.</p>
            </details>
            <details>
              <summary>Where is my run saved?</summary>
              <p>Your runs are saved locally in your browser. You can view past runs in <strong>Run History</strong> and track your overall performance in <strong>Stats</strong>.</p>
            </details>
          </div>
        {/if}
      </div>
    {/key}
  </div>
  <footer>
    <button class="back standard-button" onclick={() => page ? goTo(page - 1) : dialog.close()}>{page ? '← Back' : 'Close'}</button>
    <div class="progress" aria-hidden="true">
      {#each pages as _, i}<i class:current={i === page} class:past={i < page}></i>{/each}
    </div>
    {#if page === pages.length - 1}
      <button class="action" onclick={proceed}>{hasRun ? 'Continue run' : 'Choose games'} →</button>
    {:else}
      <button class="action" onclick={() => goTo(page + 1)}>Next →</button>
    {/if}
  </footer>
</dialog>

<style>
  dialog {
    width:min(800px,96vw); height:min(800px,94dvh); max-height:96dvh; max-width:96vw;
    padding:0; overflow:hidden; border-radius:16px; border:1px solid #8773a7;
    color:#fff6df; background:radial-gradient(ellipse at top,#31254d 0%,transparent 65%),#141326;
    box-shadow:0 20px 80px #060412cc; overflow-wrap:anywhere;
    --pad:clamp(14px,4vw,30px);
  }
  dialog[open] { display:flex; flex-direction:column }
  dialog::backdrop { background:#080716d9 }
  .top, .example-bar, .score, footer { display:flex; align-items:center; gap:12px; justify-content:space-between }
  .top { padding:12px var(--pad) 4px }
  h2 { margin:0 auto 0 0; font:700 24px Georgia,serif }
  .close { font-size:28px; line-height:1; width:40px; height:40px; color:#d8cbea; border-radius:8px }
  nav { display:grid; grid-template-columns:repeat(4,1fr); margin:0 var(--pad); font-size:15px }
  nav button { color:#c5bad6; padding:10px 0; border-bottom:2px solid #554568; font-weight:650 }
  nav [aria-current] { color:#ffda84; border-color:#ffca62; background:linear-gradient(transparent,#ffc45212) }
  .content { overflow-y:auto; overscroll-behavior:contain; flex:1; scrollbar-color:#76628e transparent; scrollbar-width:thin }
  .page { display:grid; gap:12px; padding:16px var(--pad); animation:arrive .22s ease-out }
  h3 { margin:0; font:700 clamp(24px,4vw,34px)/1.13 Georgia,serif; letter-spacing:-.025em; outline:none }
  p { color:#ddd6ed; margin:0; line-height:1.55 }
  strong { color:#fff6df }
  h4 { margin:6px 0 -6px; font:700 24px Georgia,serif }
  .breakdown { display:flex; flex-wrap:wrap; gap:2px 16px }
  .breakdown strong { color:#78e4ba }
  .breakdown { color:#d5c4ef; font-size:14px }
  .tip { background:#26223e; padding:12px 16px; border-radius:6px; border-left:3px solid #bb9fea }
  .tip strong { color:#e1c8ff }
  table { width:100%; border-spacing:0; border:1px solid #514466; border-radius:8px; background:#171629; font-size:clamp(13px, 3vw, 16px) }
  th, td { padding:7px clamp(4px, 1.5vw, 14px); text-align:center }
  th:first-child { text-align:left }
  thead { color:#ffd276; background:#302744 }
  tbody th { font-weight:600 }
  tbody tr + tr > * { border-top:1px solid #403953 }
  .example { background:#0f0e208c; border:1px solid #4b3c63; border-radius:12px; padding:12px 18px 18px }
  .shuffle, .back, .score button { padding:8px 14px }
  .shuffle { display:flex; align-items:center; gap:8px; font-size:14px }
  svg { width:18px; stroke:#e6ccff; stroke-width:2; fill:none; stroke-linecap:round; stroke-linejoin:round }
  ol { list-style:none; display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); padding:0; margin:16px 0 0 }
  li { position:relative; text-align:center; display:flex; align-items:center; flex-direction:column }
  li + li::before { content:'→'; position:absolute; left:0; top:36%; transform:translate(-50%,-50%); color:#c19de5; font-size:24px }
  .cover { width:min(78%,138px); margin-bottom:10px; animation:arrive .25s ease-out }
  .cover :global(.card) { width:100%; border-radius:9px; overflow:hidden }
  .cover :global(.game-icon) { height:clamp(26px,9vw,68px) }
  .cover :global(.game-logo) { max-width:82% }
  .practice-panel { padding:6px 12px 10px; background:#302744; border:1px solid #624d7b; border-radius:8px }
  @media(min-height:650px) {
    .practice-panel { position:sticky; top:0; z-index:1 }
    .content { scroll-padding-top:150px }
  }
  .score strong { margin-left:8px; color:#ffd276; font-size:21px; font-variant-numeric:tabular-nums }
  .score button { font-size:14px; padding:6px 12px }
  .objectives, .questions, .rewards { display:grid; gap:8px }
  .objectives { --normalized-icon-size:60px }
  .questions details { padding-block:8px }
  .rewards { grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px }
  details { padding:10px 14px; border-radius:9px }
  details[open] { border-color:#b897e4 }
  details p { font-size:15px }
  .reward { display:grid; grid-template-columns:34px 1fr; align-items:center; gap:10px; padding:10px 12px; border:1px solid #493e61; border-radius:9px; background:#211e35 }
  .reward p { font-size:14px; line-height:1.4 }

  footer { flex:none; padding:14px var(--pad) 18px; display:grid; grid-template-columns:1fr auto 1fr; justify-content:space-between }
  .back { justify-self:start }
  .action { justify-self:end; padding:10px 20px }
  .progress { display:flex; align-items:center; gap:10px }
  i { width:9px; height:9px; transform:rotate(45deg); background:#534766 }
  i.current { background:#ffd276; box-shadow:0 0 8px #ffd27655 }
  i.past { background:#baa0df }
  @media(max-width:620px) {
    .top { padding-top:6px }
    nav { font-size:12px }
    .page { padding-block:16px; gap:12px; font-size:15px }
    .example { padding:10px 6px }
    .example-bar { gap:4px; padding-inline:4px }
    .shuffle { padding:8px; font-size:12px; gap:4px }
    li { font-size:12px }
    li + li::before { font-size:16px }
    small { font-size:11px; letter-spacing:1px }
    .rewards { grid-template-columns:1fr; gap:8px }

    .objectives :global(.objective-artwork) { display:none }
    .objectives :global(.with-artwork) { grid-template-columns:0 minmax(0,1fr) auto; column-gap:4px }
    footer { gap:6px; padding-block:10px 14px; font-size:14px }
    .back, .action { padding:10px }
    .progress { gap:7px }
    i { width:7px; height:7px }
  }
  @media(max-width:430px) {
    footer { display:flex; flex-direction:row }
    .progress { display:none }
  }
</style>
