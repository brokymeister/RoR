<script lang="ts">
  import HowToPlay from './HowToPlay.svelte'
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
    <button class="menu-primary" onclick={() => replacing = false}>Keep current run</button>
    <button onclick={start}>Discard and start over</button>
  {:else}
    {#if active}
      <button class="menu-primary" onclick={play}>
        Continue
      </button>
    {/if}
    <button class="menu-primary" onpointerenter={prepareSetup} onfocus={prepareSetup}
      onclick={() => active ? replacing = true : start()}>
      New run
    </button>
    <button aria-haspopup="dialog" onclick={() => showingGuide = true}>
      How to Play
    </button>
    <button onclick={records}>
      Run History
    </button>
    <button onclick={stats}>
      Stats
    </button>
    <button onclick={settings}>
      Settings
    </button>
  {/if}
</section>

{#if showingGuide}
  <HowToPlay hasRun={!!active} close={() => showingGuide = false} proceed={() => active ? play() : start()} />
{/if}

<style>
  section { width:min(340px,100%); gap:14px; margin-inline:auto; animation:arrive .4s ease-out }
  h1 { font:900 clamp(92px,13vw,148px)/.91 Georgia,serif; letter-spacing:-.08em; text-align:center; padding-right:.08em;
    color:#ffe2a0; text-shadow:0 3px #c98047,0 7px #723853,0 12px 30px #080617 }
  span { font-size:.68em; vertical-align:.11em }
  small { text-align:center; color:#ffe6b7; letter-spacing:.18em; margin:6px 0 20px; text-shadow:0 2px 5px #090617 }
  section > button { display:flex; align-items:center; justify-content:center; text-align:center; min-height:56px; padding:12px 24px; font-family:Consolas,"Segoe UI",system-ui,sans-serif; font-size:19px; font-weight:750;
    background:#25213deb; border:1px solid #73648b; border-radius:8px }
  section > button:enabled:is(:hover,:active) { transform:none }
  section > button:hover { border-color:#ffdc89 }
  button.menu-primary {
    background:#39291feb;
    backdrop-filter:blur(10px);
    color:#ffe6ae;
    border-color:#ffd47b99;
  }
  button.menu-primary:is(:hover,:focus-visible) { border-color:#ffe09c; background-color:#49301aeb }
  section > div { text-align:center; padding:12px; background:#131329cc; border-radius:8px }
  @media(max-aspect-ratio:6/5) {
    h1 { font-size:84px }
    small { margin-bottom:8px }
  }
</style>
