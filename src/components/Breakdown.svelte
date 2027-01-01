<script lang="ts">
  import type { Entry } from '../stores/saves'
  import { assetUrl } from '../assetUrl'
  import { games } from '../data/games'
  import { gameAssets } from '../data/gameAssets'
  import { stageGameId } from '../engine/statistics'
  import { modifierStacks } from '../engine/modifiers'
  import GoldIcon from './GoldIcon.svelte'
  import PixelSprite from './PixelSprite.svelte'
  import RecordItem from './RecordItem.svelte'
  let { run, compact = false }: { run: Pick<Entry, 'results' | 'usedItems' | 'interludes'>; compact?: boolean } = $props()
</script>

{#snippet title(i: number)}
  {@const result = run.results[i]!}
  {@const id = stageGameId(result, games)}
  {@const assets = id ? gameAssets(id) : undefined}
  {@const card = assets?.card ?? assets?.icon}
  {@const cleared = result.outcomes.filter(outcome => outcome.passed).length}
  <span class="title">
    <span class="index">{i + 1}</span>
    {#if card}<img src={assetUrl(card)} alt="" draggable="false" />{/if}
    <strong>{result.game}</strong>
    <span class="count" class:passed={cleared === result.outcomes.length}>
      {cleared}/{result.outcomes.length}
    </span>
    <strong class="points">{result.score} pts</strong>
  </span>
{/snippet}

{#snippet stage(i: number)}
  {@const result = run.results[i]!}
  {@const interlude = run.interludes?.[i + 1]}
  {@const used = run.usedItems.filter(use => use.stage === i + 1 && use.attempt === result.attempts)}
  {#if result.modifiers.length}
    {@const stacks = modifierStacks(result.modifiers)}
    <div class="modifiers">
      {#each ['blessing', 'curse'] as kind}
        {#each stacks.filter(stack => stack.first.kind === kind) as stack}
          <div class="objective">
            <span class="modifier-icon"><PixelSprite path={'icons/' + kind + '.gif'} size="1.25em" /></span>
            <div>
              {stack.name}
              <div class="recap-label metadata">{kind}{stack.count > 1 ? ' ×' + stack.count : ''}</div>
            </div>
          </div>
        {/each}
      {/each}
    </div>
  {/if}
  {#each result.outcomes as outcome}
    <div class="objective">
      <span class="mark" class:passed={outcome.passed} role="img" aria-label={outcome.passed ? 'Completed' : 'Failed'}>{outcome.passed ? '✓' : '✕'}</span>
      <div>
        {outcome.objective.description}
        <div class="recap-label metadata">{outcome.objective.category} · {outcome.objective.difficulty}</div>
      </div>
      <span class="points" class:passed={outcome.passed}>{outcome.earned > 0 ? '+' : ''}{outcome.earned}</span>
    </div>
  {/each}
  {#if used.length}
    <div class="used">
      <strong>Used:</strong>
      {#each used as use}<RecordItem name={use.name} iconOnly />{/each}
    </div>
  {/if}
  {#each result.stageBonuses as bonus}
    <p><RecordItem name={bonus.name} /> +{bonus.percent}% stage score</p>
  {/each}
  {#if interlude?.chest || interlude?.shop}
    <div class="interlude">
      {#if interlude.chest}
        <section class="interlude-panel" aria-label="Rewards after stage {i + 1}">
          <h3>Rewards</h3>
          <p><GoldIcon /> +{interlude.chest.gold}</p>
          {#if interlude.chest.relic || interlude.chest.consumable}
            <p class="rewards">
              {#if interlude.chest.relic}<RecordItem name={interlude.chest.relic} />{/if}
              {#if interlude.chest.consumable}<RecordItem name={interlude.chest.consumable} />{/if}
            </p>
          {/if}
          {#if interlude.chest.modifiers.length}
            <p class="rewards">
              {#each interlude.chest.modifiers as modifier}
                <span>
                  <PixelSprite path={'icons/' + modifier.kind + '.gif'} />
                  {modifier.kind === 'blessing' ? 'Blessing' : 'Curse'}
                </span>
              {/each}
            </p>
          {/if}
        </section>
      {/if}
      {#if interlude.shop}
        <section class="interlude-panel" aria-label="Shop after stage {i + 1}">
          <h3>Shop</h3>
          {#each interlude.shop.purchases as purchase}
            <p><RecordItem name={purchase.name} /><span class="price">{purchase.gold} <GoldIcon /></span></p>
          {:else}
            <p>No purchases</p>
          {/each}
          {#if interlude.shop.rerolls}
            <p>{interlude.shop.rerolls} {interlude.shop.rerolls === 1 ? 'reroll' : 'rerolls'} used</p>
          {/if}
        </section>
      {/if}
    </div>
  {/if}
{/snippet}

<section class="stages" class:compact aria-label="Stage Breakdown">
  {#each run.results as _, i}
    <details>
      <summary>{@render title(i)}</summary>
      <div class="body">{@render stage(i)}</div>
    </details>
  {/each}
</section>

<style>
  .stages { margin:12px 0; grid-template-columns:minmax(0,1fr) }
  .stages details { padding:0; background:#211b30 }
  .body { padding:0 14px 14px }
  .title { display:flex; flex:1; align-items:center; gap:12px; min-width:0; text-align:left }
  .title img { width:36px; height:36px; flex:none; object-fit:contain; border-radius:4px }
  details > summary { display:flex; align-items:center; gap:14px; padding:12px 14px; margin:0;
    background:#100e1b; border-radius:7px; list-style:none }
  summary::-webkit-details-marker { display:none }
  summary::after { content:''; width:8px; height:8px; border:solid currentColor; border-width:0 2px 2px 0;
    transform:rotate(-45deg); margin-right:3px }
  details[open] > summary { margin:0; border-radius:7px 7px 0 0 }
  details[open] summary::after { transform:rotate(45deg) }
  .index,.metadata,.count { color:#cfbfdc; font-weight:400 }
  .count { margin-left:auto; flex:0 0 6ch; text-align:right; white-space:nowrap; font-variant-numeric:tabular-nums }
  .title .points { flex:0 0 8ch }
  .points { text-align:right; white-space:nowrap; font-variant-numeric:tabular-nums }
  .modifiers { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); column-gap:20px;
    padding-bottom:16px; border-bottom:1px solid #51465f }
  .modifiers .objective { grid-template-columns:1.25em minmax(0,1fr) }
  .modifiers .objective:only-child { grid-column:1 / -1 }
  .objective { display:grid; grid-template-columns:1.25em minmax(0,1fr) auto; gap:9px; margin-top:12px; text-align:left }
  .modifier-icon { display:flex; margin-top:.125em }
  .mark { text-align:center; color:#ff998b; font-weight:900 }
  .passed { color:#78e4ba }
  .recap-label { text-transform:capitalize }
  .metadata { font-size:.9em }
  .used { display:flex; align-items:center; gap:8px; margin-top:14px; color:#cfbfdc }
  .interlude { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr)); gap:16px;
    margin-top:20px; padding-top:18px; border-top:1px solid #51465f; text-align:left }
  .interlude-panel { display:block }
  .interlude-panel h3 { margin:0; font-size:1em; color:#ffd276 }
  .interlude-panel p { display:flex; align-items:center; gap:6px; margin:9px 0 0 }
  .interlude-panel .rewards { gap:16px }
  .rewards > span,.price { display:inline-flex; align-items:center; gap:5px }
  .price { margin-left:auto; flex:none; font-variant-numeric:tabular-nums }
  .stages.compact { margin:9px 0 0; gap:8px }
  .compact summary { padding-block:9px }
  .compact .body { padding-bottom:9px }
  .compact .modifiers { padding-bottom:8px }
  .compact .modifiers .objective:nth-child(-n+2),
  .compact .body > .objective:first-child,
  .compact .modifiers + .objective { margin-top:7px }
  .compact .interlude { margin-top:11px; padding-top:9px; row-gap:9px }
</style>
