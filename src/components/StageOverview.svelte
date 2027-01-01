<script lang="ts">
  import { primaryResultOptions, type review } from '../engine/run'
  import PixelSprite from './PixelSprite.svelte'
  import RecordItem from './RecordItem.svelte'
  import RetryToken from './RetryToken.svelte'

  let { current, lastStage, confirming, onRetry, onFinish }: {
    current: NonNullable<ReturnType<typeof review>>
    lastStage: boolean
    confirming: boolean
    onRetry: () => void
    onFinish: () => void
  } = $props()
  let expanded = $state(false)
  const panelId = $props.id()
  const curses = $derived(current.stage.modifiers.filter(modifier => modifier.kind === 'curse'))
  function amount(label: string) {
    return label.replace(/^\(x\d+\) /, '').replace(/ pts$/, '')
  }
</script>

{#snippet icon(name: string)}
  <RecordItem name={name} iconOnly size={21} />
{/snippet}

<section class="overview" aria-label="Score Breakdown">
  <div class="bar" class:confirming>
    <button type="button" class="toggle" aria-expanded={expanded} aria-controls={panelId}
      onclick={() => expanded = !expanded}>
      <span class="arrow" aria-hidden="true"></span><span>Score Breakdown</span>
    </button>
    <strong class="total" aria-live="polite" aria-atomic="true"><span>Stage Score</span> <b>{current.score} pts</b></strong>
    <div class="actions">
      {#if confirming}
        <p class="warning" role="status">Unmarked objectives, click again to confirm</p>
      {:else if current.result}
        <button class="action" disabled={!current.canRetry} onclick={onRetry}>Retry <RetryToken /></button>
      {/if}
      <button class="action filled finish-stage" onclick={onFinish}>{lastStage ? 'Finish run' : 'End stage'}</button>
    </div>
  </div>
  <div id={panelId} hidden={!expanded} class="flat-panel">
    <table aria-label="Stage score breakdown">
      <colgroup><col /><col class="base" /><col class="effects" /><col class="score" /></colgroup>
      <thead><tr><th scope="col">Objective</th><th scope="col">Base</th><th scope="col">Modifiers</th><th scope="col">Score</th></tr></thead>
      <tbody>
        {#each current.objectiveScores as row, index (row.objective.id)}
          {@const parts = row.breakdown}
          {@const awaitingResult = row.mark === undefined && (row.stretchRange || primaryResultOptions(row.objective))}
          <tr>
            <th scope="row">
              <small>{index === 0 ? 'Primary' : 'Secondary ' + index}</small>
              {row.objective.description}
            </th>
            <td>{awaitingResult ? '—' : row.mark === false ? 0 : row.base}</td>
            <td>
              <div class="modifiers">
                {#each parts.flat as bonus}
                  <span class="term">
                    {#if bonus.name === row.objective.blessing}
                      <RecordItem name="Blessing" iconOnly description={bonus.name}>
                        <PixelSprite path="icons/blessing.gif" size="21px" />
                      </RecordItem>
                    {:else}
                      {@render icon(bonus.name)}
                    {/if}
                    {amount(bonus.label)}
                  </span>
                {/each}
                {#each parts.curses as curse, index}
                  <span class="term">
                    <RecordItem name="Curse" iconOnly description={curses[index]?.name}>
                      <PixelSprite path="icons/curse.gif" size="21px" />
                    </RecordItem>
                    +{curse.base}
                  </span>
                  {#each curse.additions as addition}
                    <span class="term">{@render icon(addition.name)} +{addition.points}</span>
                  {/each}
                  {#if curse.multiplier !== 1}
                    <span class="term">{@render icon('Calling Bell')} +{(curse.multiplier - 1) * 100}%</span>
                  {/if}
                {/each}
                {#each parts.percentages as boost}
                  <span class="term">{@render icon(boost.name)} {amount(boost.label)}</span>
                {/each}
                {#if parts.penalty}
                  <span class="term">
                    <RecordItem name="Primary objective failed" iconOnly description="Penalty for failing the primary objective">
                      <PixelSprite path="icons/fail.webp" size="21px" />
                    </RecordItem>
                    −{parts.penalty}%
                  </span>
                {/if}
              </div>
            </td>
            <td>{row.earned}</td>
          </tr>
        {/each}
        {#if current.stageBonusRows.length}
          <tr>
            <th scope="row">Stage Bonuses</th>
            <td></td>
            <td>
              <div class="modifiers">
                {#each current.stageBonusRows as bonus}
                  <span class="term">{@render icon(bonus.name)} +{bonus.percent}%</span>
                {/each}
              </div>
            </td>
            <td>{current.bonusPoints}</td>
          </tr>
        {/if}
      </tbody>
    </table>
  </div>
  {#if current.defaultPrimaryResult && !current.primaryPassed}
    <p>Finishing without a primary result records {current.defaultPrimaryResult}. Unmarked secondaries count as failed.</p>
  {/if}
</section>

<style>
  .overview { border-top:1px solid #544669; margin-top:10px; padding:8px 0; gap:6px; grid-template-columns:minmax(0,1fr) }
  .bar { display:grid; grid-template-columns:minmax(0,1fr) auto minmax(0,1fr); align-items:center; gap:8px }
  .toggle,.total,.actions { display:flex; align-items:center; gap:10px }
  .toggle,.total { font:700 18px/1.25 Consolas,"Segoe UI",system-ui,sans-serif }
  .toggle { justify-self:start; color:#cfb6ff; padding:10px 4px; text-align:left }
  .toggle:enabled:is(:hover,:active) { color:#fff6df; transform:none }
  .arrow { width:9px; height:9px; border:solid currentColor; border-width:0 2px 2px 0; transform:rotate(-45deg); flex:none }
  .toggle[aria-expanded=true] .arrow { transform:rotate(45deg) translate(-2px,-2px) }
  .total b { color:#ffe066 }
  .warning { color:#fff; line-height:1.3; text-wrap:balance }
  .confirming .actions { max-width:100%; flex-direction:row; align-items:center }
  .actions { justify-self:end; gap:8px }
  .actions button { white-space:nowrap }
  p { font-size:13px; text-align:right; margin:0 }
  table { table-layout:fixed; border-collapse:collapse; width:100%; text-align:left; font-size:15px }
  .base { width:92px }
  .effects { width:321px }
  .score { width:104px }
  th,td { padding:8px 14px; vertical-align:middle }
  tr > :not(:first-child) { text-align:center; padding-inline:5px; font-variant-numeric:tabular-nums }
  thead,small { color:#cfb6ff; font:700 14px/1.4 Consolas,"Segoe UI",system-ui,sans-serif; letter-spacing:1px; text-transform:uppercase }
  small { display:block; font-size:12px }
  tbody th { font-weight:500 }
  tbody tr { border-top:1px solid #544669 }
  td:last-child { font-weight:700 }
  .modifiers,.term { display:flex; align-items:center; gap:4px }
  .modifiers { flex-wrap:wrap; justify-content:center; gap:5px 8px }
  .modifiers:empty::before { content:'—'; color:#bdb7d1 }
  .term { max-width:100% }
  .modifiers { color:#fff }
  @media(max-width:820px) {
    .confirming { grid-template-columns:1fr auto }
    .confirming .actions { grid-column:1 / -1 }
    .actions button { min-width:0; padding-inline:10px }
    .toggle,.total { font-size:16px; gap:6px }
  }
  @media(max-width:700px) {
    .total { flex-direction:column; gap:2px }
    .actions { gap:4px }
    .actions button { padding-inline:7px; font-size:14px }
    th,td { padding:6.5px 6px }
    table,thead { font-size:13px; letter-spacing:0 }
    .effects { width:90px }
    .base { width:4em }
    .score { width:60px }
    small { font-size:11px; letter-spacing:0 }
  }
  @media(max-width:540px) {
    .actions { flex-direction:column-reverse; align-items:stretch }
    .actions button { min-height:36px; padding:6px }
    .toggle,.total { font-size:clamp(12px,3.6vw,16px) }
    .toggle { padding-inline:0; gap:5px }
    .bar { gap:4px }
  }
  @media(max-width:370px) {
    .actions button { padding-inline:4px; font-size:12px }
    .effects { width:80px }
    .base,.score { width:4.5em }
    table,thead { font-size:12px }
    th,td { padding-inline:4px }
  }
</style>
