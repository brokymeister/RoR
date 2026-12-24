<script lang="ts">
  import GoldIcon from './GoldIcon.svelte'
  import type { Run } from '../engine/run'
  let { run, play, start, records, stats, settings }: {
    run: Run | null
    play: () => void
    start: () => void
    records: () => void
    stats: () => void
    settings: () => void
  } = $props()
  let replacing = $state(false)
  let active = $derived(run && run.phase.kind !== 'finished' ? run : null)
  let howToPlay: HTMLDialogElement
</script>

<section aria-label="Main menu">
  <h1>R<span>o</span>R</h1>
  <small>Roguelike of Roguelikes</small>
  {#if replacing}
    <div role="alert">
      <strong>Replace your current run?</strong>
      <p>Starting over discards this run. Your completed records stay saved.</p>
    </div>
    <button class="action" onclick={() => replacing = false}>Keep current run</button>
    <button onclick={start}>Discard and start over</button>
  {:else}
    {#if active}
      <button class="action" onclick={play}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3v18l14-9Z"/></svg>
        Continue
      </button>
      <p>{active.phase.kind === 'starter' ? 'Starting relic' : 'Stage ' + (active.results.length + Number(active.phase.kind === 'stage')) + ' of ' + active.length} · Ascension {active.ascension}{#if active.strippedMode}{' · Stripped mode'}{:else}{' · '}{active.wallet.gold} <GoldIcon />{/if}</p>
    {/if}
    <button class:action={!active} onclick={() => active ? replacing = true : start()}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 1 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/></svg>
      New run
    </button>
    <button aria-haspopup="dialog" onclick={() => howToPlay.showModal()}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h6a4 4 0 0 1 2 1 4 4 0 0 1 2-1h6v16h-6a3 3 0 0 0-2 2 3 3 0 0 0-2-2H4zm2 2v12h4l1 1V6l-1-1zm8 0-1 1v12l1-1h4V5z"/></svg>
      How to Play
    </button>
    <button onclick={records}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M5 2h14v2h4v5l-4 4h-3l-2 2v4h4v3H6v-3h4v-4l-2-2H5L1 9V4h4zm0 4H3v2l3 3h1zm14 0-2 5h1l3-3V6z"/></svg>
      Run History
    </button>
    <button onclick={stats}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 13h5v9H2zm8-6h5v15h-5zm8-5h5v20h-5z"/></svg>
      Stats
    </button>
    <button onclick={settings}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5h4V2h4v3h12v2H10v3H6V7H2zm0 12h12v-3h4v3h4v2h-4v3h-4v-3H2z"/></svg>
      Settings
    </button>
  {/if}
</section>

<dialog bind:this={howToPlay} aria-labelledby="how-to-play-title">
  <h2 id="how-to-play-title">How to Play</h2>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (The guide needs focus for keyboard scrolling.) -->
  <div class="guide" role="region" aria-label="Gameplay guide" tabindex="0" autofocus>
    <h3>What is RoR?</h3>
    <p>RoR (Roguelike of Roguelikes) is a tool that combines all your favorite games, roguelike or not, into a fresh experience. Play the games that YOU want to play while taking on unique challenges. Completing objectives, earn rewards, and aim for the highest score possible.</p>

    <h3>Starting a Run</h3>
    <p>Select the games you want to possibly play, the number of stages you’ll play in your run, and your difficulty setting. Each stage will randomly select a game from your chosen game pool. Higher difficulty settings make your run more challenging but reward you with a higher final score multiplier.</p>

    <h3>Objectives</h3>
    <p>Each stage gives you a primary objective and additional secondary objectives to complete in the selected game.</p>
    <p>The primary objective is your main goal, while secondary objectives allow you to earn extra points. Objectives come in 3 difficulties: Easy, Normal, and Hard. Harder objectives are worth more points.</p>
    <p>Read the objectives and follow any listed game rules before playing. Once your run ends, mark which objectives you completed to determine your score for that stage.</p>

    <h3>Rewards</h3>
    <p>After each stage, you'll open a reward chest containing Gold, a Relic, and potentially other rewards.</p>
    <p>Gold can be spent at the shop. Relics provide bonuses that last throughout your run, and Items are single-use consumables that can help you in various ways.</p>

    <h3>Blessings &amp; Curses</h3>
    <p>Blessings make a stage easier by giving you an advantage. Curses make a stage harder by adding challenges or restrictions. You have a random chance of receiving either at the start of each stage.</p>

    <h3>Retries</h3>
    <p>If a stage doesn't go well, you can spend a Retry Token to try again. Using a retry resets your objective progress for that stage. You have a limited number of retries for your entire run, and any unused retries give you bonus score at the end.</p>

    <h3>Finishing a Run</h3>
    <p>Your final score is based on the objectives you completed, your difficulty setting, and any additional bonuses you earned.</p>
    <p>Don't worry if you fail an objective. Keep playing, make good use of your rewards, and try to finish with the highest score possible!</p>
  </div>
  <form method="dialog"><button>Done</button></form>
</dialog>

<style>
  section { width:min(340px,100%); min-height:90svh; align-content:center; gap:14px; margin-left:4%; animation:arrive .4s ease-out }
  h1 { font:900 clamp(92px,13vw,148px)/.91 Georgia,serif; letter-spacing:-.08em; text-align:center; padding-right:.08em;
    color:#ffe2a0; text-shadow:0 3px #c98047,0 7px #723853,0 12px 30px #080617 }
  span { font-size:.68em; vertical-align:.11em }
  small { text-align:center; color:#ffe6b7; letter-spacing:.18em; margin:6px 0 20px; text-shadow:0 2px 5px #090617 }
  section > button { display:flex; align-items:center; gap:18px; min-height:56px; padding:12px 24px; font-family:Consolas,monospace; font-size:19px; font-weight:750;
    background:linear-gradient(110deg,#30294acc,#171930cc); border:1px solid #73648b; border-radius:8px; box-shadow:0 4px #0a0b19 }
  section > button:hover { border-color:#ffdc89 }
  button.action { background:linear-gradient(#ffdf94,#ffb954); border-color:#ffe8b8; box-shadow:0 4px #984631,0 6px 28px #ffac3930; font-weight:bold }
  svg { fill:currentColor; width:22px; color:#cfb6ff }
  .action svg { color:inherit }
  section > p { font-size:14px; color:#e7d8f4; margin:0 0 5px; text-align:center }
  section > div { text-align:center; padding:12px; background:#131329cc; border-radius:8px }
  dialog { width:min(36rem,calc(100% - 2rem)); max-height:calc(100dvh - 2rem); padding:12px 20px; overflow:hidden;
    border:1px solid #a38acb; border-radius:12px; background:#19182dcc; color:#effaf5 }
  dialog[open] { display:flex; flex-direction:column }
  dialog::backdrop { background:#0c0d1bc9 }
  h2 { margin:0; padding-bottom:10px; border-bottom:1px solid #544669 }
  .guide { min-height:0; overflow-y:auto; padding:12px 8px 12px 0; margin:4px 0 }
  .guide:focus-visible { outline:1px solid #a38acb; outline-offset:-1px }
  h3 { margin:16px 0 4px; color:#ffd276 }
  h3:first-child { margin-top:0 }
  .guide p { margin:0 0 8px }
  form { display:flex; flex:none; justify-content:flex-end; padding-top:8px; border-top:1px solid #544669 }
  form button { min-height:44px; min-width:96px; padding:10px 20px; background:#1b1b32cc;
    color:#effaf5; border:1px solid #544669; border-radius:7px; font:1rem Consolas,monospace }
  form button:hover { background:#292540cc; border-color:#a38acb }
  @media(max-aspect-ratio:6/5) {
    section { margin:auto; padding-top:30svh; min-height:92svh }
    h1 { font-size:84px }
    small { margin-bottom:8px }
  }
</style>
