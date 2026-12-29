<script lang="ts">
  import { centerTooltip } from './centerTooltip'

  const upcoming = [
    'The Binding of Isaac', 'Mewgenics', 'Brotato', 'Vampire Survivors',
    'Megabonk', 'Hades 1/2', 'Super Auto Pets', 'Plants vs Zombies',
    'BTD6', 'Buckshot Roulette', 'R.E.P.O.',
  ]
  let dismissed = $state(false)
</script>

<div class="upcoming" class:dismissed>
  <button aria-label="Upcoming Games" aria-describedby="upcoming-games"
    onpointerenter={event => { if (event.pointerType === 'mouse') dismissed = false }}
    onblur={() => dismissed = false}
    onkeydown={event => {
      if (event.key === 'Escape') dismissed = true
    }}>
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
      <path d="M5 2h14M5 22h14M7 2v4c0 3 3 4 5 6s5 3 5 6v4M17 2v4c0 3-3 4-5 6s-5 3-5 6v4"/>
      <path d="M9 19l3-3 3 3zM9 6h6l-3 3z" fill="currentColor" stroke="none"/>
    </svg>
    <span>Upcoming Games</span>
  </button>
  <div class="list" role="tooltip" id="upcoming-games" use:centerTooltip>
    <ul>
      {#each upcoming as game}<li>{game}</li>{/each}
    </ul>
    <strong>And much more!</strong>
  </div>
</div>

<style>
  .upcoming { position:absolute; left:50%; translate:-50% 0; font:700 14px/1.5 Consolas,monospace }
  button { display:flex; align-items:center; gap:7px; color:#d8baff; border:1px solid #80629d;
    border-radius:14px; background:#29213dcc; font:inherit; padding:8px 12px }
  button:enabled:hover { transform:none }
  .list { position:absolute; visibility:hidden; bottom:100%; left:50%; z-index:12;
    translate:clamp(calc(-1 * var(--space-left, 50%)), -50%, calc(var(--space-right, 50%) - 100%));
    width:min(245px,86vw); max-height:60dvh; overflow:auto; padding:12px 18px;
    background:#17152b; border:1px solid #9576bc; border-radius:10px; box-shadow:0 8px 24px #090815aa;
    font:15px/1.6 "Segoe UI",system-ui,sans-serif }
  .upcoming:not(.dismissed) button:focus-visible + .list { visibility:visible }
  @media(hover:hover) {
    .upcoming:not(.dismissed):hover .list { visibility:visible }
  }
  ul { margin:0 0 8px; padding-left:18px }
  li::marker { color:#cfb6ff }
  strong { color:#ffd276 }
  @media(max-width:720px) {
    .upcoming { position:relative; left:auto; translate:none; margin-left:auto }
    button { font-size:clamp(11px,3.4vw,14px); gap:5px; padding:8px 6px }
  }
  @media(max-width:650px) {
    button span { display:none }
  }
</style>
