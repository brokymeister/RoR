<script lang="ts">
  import type { Entry } from '../stores/saves'

  let { runs }: { runs: Entry[] } = $props()
  const number = new Intl.NumberFormat()
  const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
  const largest = $derived(Math.max(1, ...runs.map(run => run.score.total)))
  const unit = $derived(10 ** Math.max(0, Math.floor(Math.log10(largest / 4))))
  const step = $derived(Math.ceil(largest / (4 * unit)) * unit)
  const ceiling = $derived(step * 4)
  const points = $derived(runs.map((run, index) => ({
    score: number.format(run.score.total),
    day: shortDate.format(run.finished),
    when: date.format(run.finished),
    x: index * 100 / Math.max(1, runs.length - 1),
    y: 100 - run.score.total * 100 / ceiling,
  })))
  const line = $derived(points.map(p => p.x + ',' + p.y).join(' '))
</script>

<figure>
  <figcaption><h2>Score history</h2></figcaption>
  {#if points.length}
    <div class="plot" role="group" aria-label="Run scores in chronological order"
      style:margin-left={number.format(ceiling).length + 2 + 'ch'}>
      {#each [0, 1, 2, 3, 4] as tick}
        <div class="tick" style:bottom={tick * 25 + '%'} aria-hidden="true">
          <span>{number.format(tick * step)}</span>
        </div>
      {/each}
      <div class="dates" aria-hidden="true">
        <span>{shortDate.format(runs[0]!.finished)}</span>
        {#if runs.length > 1}<span>{shortDate.format(runs.at(-1)!.finished)}</span>{/if}
      </div>
      {#if points.length > 1}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polygon points={'0,100 ' + line + ' 100,100'} />
          <polyline points={line} />
        </svg>
      {/if}
      {#each points as point}
        <button type="button" style:left={point.x + '%'} style:top={point.y + '%'}
          aria-label={point.when + ', ' + point.score + ' points'}
          class:start={point.x < 15} class:end={point.x > 85}>
          <span role="tooltip">{point.score} • {point.day}</span>
        </button>
      {/each}
    </div>
  {:else}
    <p>Score history appears after a matching run is completed.</p>
  {/if}
</figure>

<style>
  figure { margin:0; background:#1b172b; border-radius:9px; padding:13px; text-align:left }
  h2 { font:700 18px Consolas,"Segoe UI",system-ui,sans-serif; margin:0; color:#ffe3a9 }
  .plot { position:relative; height:140px; margin:34px 12px 32px; border-left:1px solid #817295;
    font:13px Consolas,"Segoe UI",system-ui,sans-serif; color:#d7c9e6 }
  .tick { position:absolute; width:100%; border-top:1px solid #493e5e }
  .tick:first-child { border-color:#817295 }
  .tick span { position:absolute; right:calc(100% + 10px); transform:translateY(-50%); white-space:nowrap }
  .dates { position:absolute; top:calc(100% + 12px); width:100%; display:flex; justify-content:space-between }
  svg { position:relative; width:100%; height:100%; display:block; overflow:visible }
  polyline { stroke:#ffd276; stroke-width:2; fill:none; vector-effect:non-scaling-stroke }
  polygon { fill:#ffd27616 }
  button { position:absolute; translate:-50% -50%; display:grid; place-items:center;
    width:min(5.25%,26px); height:28px; padding:0 }
  button::before { content:''; width:8px; height:8px; border-radius:50%; background:#ffd276 }
  button:enabled:is(:hover,:focus-visible) { transform:none; filter:none; z-index:1 }
  button:is(:hover,:focus-visible)::before { box-shadow:0 0 0 4px #ffd27644 }
  button span { position:absolute; bottom:90%; display:none; width:max-content; white-space:nowrap;
    font:700 14px Consolas,"Segoe UI",system-ui,sans-serif; pointer-events:none }
  button:hover span,.plot:not(:has(button:hover)) button:focus-visible span { display:block }
  .start span { left:0 }
  .end span { right:0 }
</style>
