<script lang="ts">
  import type { Entry } from '../stores/saves'

  let { runs }: { runs: Entry[] } = $props()
  const date = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
  const fullDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  const number = new Intl.NumberFormat()
  let largest = $derived(Math.max(1, ...runs.map(run => run.score.total)))
  let tickSize = $derived(10 ** Math.floor(Math.log10(largest / 4)))
  let ceiling = $derived(Math.ceil(largest / (4 * tickSize)) * 4 * tickSize)
  let points = $derived(runs.map((run, i) => ({
    run,
    x: runs.length === 1 ? 374 : 64 + i * 620 / (runs.length - 1),
    y: 164 - run.score.total * 150 / ceiling,
  })))
</script>

<figure>
  <figcaption>
    <h2>Score history</h2>
    {#if runs.length}<span>Latest {runs.length} {runs.length === 1 ? 'run' : 'runs'}</span>{/if}
  </figcaption>
  {#if points.length}
    <svg viewBox="0 0 708 196" role="img" aria-label="Run scores in chronological order">
      {#each [0, 1, 2, 3, 4] as tick}
        {@const y = 164 - tick * 37.5}
        <line x1="64" x2="684" y1={y} y2={y} />
        <text x="55" y={y + 4} text-anchor="end">{number.format(ceiling * tick / 4)}</text>
      {/each}
      {#if points.length > 1}
        <polygon points={'64,164 ' + points.map(p => p.x + ',' + p.y).join(' ') + ' 684,164'} />
        <polyline points={points.map(p => p.x + ',' + p.y).join(' ')} />
      {/if}
      {#each points as { run, x, y }}
        <circle cx={x} cy={y} r="4"><title>{fullDate.format(run.finished)} · {number.format(run.score.total)} pts</title></circle>
      {/each}
      <text x={points[0]!.x} y="188" text-anchor={points.length === 1 ? 'middle' : 'start'}>{date.format(runs[0]!.finished)}</text>
      {#if points.length > 1}<text x="684" y="188" text-anchor="end">{date.format(runs.at(-1)!.finished)}</text>{/if}
    </svg>
    <details>
      <summary>View scores</summary>
      <ol>
        {#each runs as run}
          <li><time datetime={new Date(run.finished).toISOString()}>{fullDate.format(run.finished)}</time> · {number.format(run.score.total)} pts</li>
        {/each}
      </ol>
    </details>
  {:else}
    <p>Score history appears after a matching run is completed.</p>
  {/if}
</figure>

<style>
  figure { margin:0; background:#1b172bcc; border-radius:10px; padding:16px }
  figcaption { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:baseline; gap:6px 14px }
  h2 { font:700 18px Consolas,monospace; margin:0; color:#ffe3a9 }
  span, details { color:#ccc0dd; font-size:.85rem }
  svg { width:100%; max-height:260px; display:block; margin-top:10px; overflow:visible }
  line { stroke:#493e5e; stroke-width:1; vector-effect:non-scaling-stroke }
  text { fill:#d7c9e6; font:13px Consolas,monospace }
  polyline { stroke:#ffd276; stroke-width:2; fill:none; vector-effect:non-scaling-stroke }
  polygon { fill:#ffd27616 }
  circle { fill:#ffd276 }
  details { padding:4px 0 0; border:0; background:none }
  ol { margin:0; padding-left:24px }
  @media(max-width:540px) { text { font-size:21px } }
</style>
