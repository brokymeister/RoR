<script lang="ts">
  import HowToPlay from './HowToPlay.svelte'
  import GoldIcon from './GoldIcon.svelte'
  import type { Run } from '../engine/run'
  let { run, play, prepareSetup, start, records, stats, settings }: {
    run: Run | null
    prepareSetup: () => void
    play: () => void
    start: () => void
    records: () => void
    stats: () => void
    settings: () => void
  } = $props()
  let replacing = $state(false)
  let active = $derived(run && run.phase.kind !== 'finished' ? run : null)
  let showingGuide = $state(false)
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
    <button class:action={!active} onpointerenter={prepareSetup} onfocus={prepareSetup}
      onclick={() => active ? replacing = true : start()}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 1 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/></svg>
      New run
    </button>
    <button aria-haspopup="dialog" onclick={() => showingGuide = true}>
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

{#if showingGuide}
  <HowToPlay hasRun={!!active} close={() => showingGuide = false} proceed={() => active ? play() : start()} />
{/if}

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
  @media(max-aspect-ratio:6/5) {
    section { margin:auto; padding-top:30svh; min-height:92svh }
    h1 { font-size:84px }
    small { margin-bottom:8px }
  }
</style>
