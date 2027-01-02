<script lang="ts">
  import { centerTooltip } from './centerTooltip'

  const upcoming = [
    'The Binding of Isaac', 'Mewgenics', 'Brotato', 'Vampire Survivors',
    'Megabonk', 'Hades 1/2', 'Super Auto Pets', 'Plants vs Zombies',
    'BTD6', 'Buckshot Roulette', 'R.E.P.O.', 'Peglin', 'Slotbound',
  ]
  let dismissed = $state(false)
</script>

<div class="upcoming" class:dismissed>
  <button class="settings-trigger" aria-label="Upcoming Games" aria-describedby="upcoming-games"
    onpointerenter={event => { if (event.pointerType === 'mouse') dismissed = false }}
    onblur={() => dismissed = false}
    onkeydown={event => {
      if (event.key === 'Escape') dismissed = true
    }}>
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
  .upcoming { position:relative; display:grid; font:700 14px/1.5 Consolas,"Segoe UI",system-ui,sans-serif }
  .upcoming button:enabled:is(:hover,:active) { transform:none }
  .list { position:absolute; visibility:hidden; bottom:100%; left:50%; z-index:12;
    translate:clamp(calc(-1 * var(--space-left, 50%)), -50%, calc(var(--space-right, 50%) - 100%));
    width:min(245px,86vw); max-height:60dvh; overflow:auto;
    font:14px/1.6 "Segoe UI",system-ui,sans-serif; text-align:center }
  .upcoming:not(.dismissed) button:focus-visible + .list { visibility:visible }
  @media(hover:hover) {
    .upcoming:not(.dismissed):hover .list { visibility:visible }
  }
  ul { margin:0 0 8px; padding:0; list-style:none }
  strong { color:#ffd276 }
</style>
