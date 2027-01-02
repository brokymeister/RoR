<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { Objective, ObjectiveMark } from '../types/run'
  import { primaryResultOptions } from '../engine/run'
  import NormalizedIcon from './NormalizedIcon.svelte'
  import { tinyRoguesSpriteTransform } from '../data/spriteBounds'
  import { primaryImages, primaryRequirementArtwork } from '../data/gameAssets'
  let { targeting, eligible, targetAction, objective, cardPoints, cardRange, primaryArtwork, objectiveIcon, mark = $bindable() }: {
    targeting?: boolean
    eligible?: boolean
    targetAction?: Snippet
    cardPoints: number
    cardRange?: number[]
    objective: Objective
    primaryArtwork?: Record<string, string>
    objectiveIcon?: string
    mark: ObjectiveMark
  } = $props()
  const stretch = $derived(objective.category === 'secondary' && objective.kind === 'stretch' ? objective : undefined)
  const resultOptions = $derived(primaryResultOptions(objective))
  const ranked = $derived(!!resultOptions && resultOptions.length > 2)
  const failed = $derived(mark === false || (typeof mark === 'number' && resultOptions?.[mark - 1]?.tone === 'lose'))
  const artwork = $derived.by(() => {
    if (objective.category === 'primary') {
      const variant = objective.variant
      const src = variant && (primaryArtwork?.[variant] ?? primaryArtwork?.[variant + ' Deck'])
      if (src) return { src, title: variant }
      const image = primaryImages(objective, primaryArtwork).at(-1)
      if (image) return { src: image[1], title: image[0] }
      const requirement = primaryRequirementArtwork(objective)
      if (requirement) return { src: requirement.src, title: requirement.label }
    }
    return objectiveIcon ? { src: objectiveIcon, title: undefined } : undefined
  })
</script>

<article class:unavailable={targeting && !eligible} class:primary={objective.category === 'primary'}>
  <div class="objective-body" class:with-artwork={!!artwork}
    class:multiple={!!resultOptions && !ranked && !targeting} class:stretch={!!stretch} class:ranked={ranked && !targeting}>
    <div class="copy">
      <small>{objective.category} · {objective.difficulty}{stretch ? ' · Stretch' : ''}</small>
      <div class="objective-description">{objective.description}</div>
    </div>
    {#if targeting}
      {#if eligible && targetAction}
        <div class="target-action">{@render targetAction()}</div>
      {/if}
    {:else}
      <div class="objective-controls" class:passed={!failed && (mark === true || (typeof mark === 'number' && mark > 0))}
        class:failed={failed} role="group" aria-label={objective.description}>
        {#if stretch || resultOptions}
          <strong aria-live="polite"><span>{cardRange ? cardRange.join('–') : cardPoints} pts</span></strong>
        {/if}
        {#if resultOptions}
          {#each resultOptions as option, i}
            <button class:win={option.tone === 'win'} class:lose={option.tone === 'lose'}
              aria-pressed={mark === i + 1} onclick={() => mark = i + 1}>{option.label}</button>
          {/each}
        {:else if stretch}
          {#each stretch.thresholds as threshold, i}
            <button aria-pressed={mark === i + 1} onclick={() => mark = i + 1}>
              {threshold.toLocaleString('en-US')}
            </button>
          {/each}
        {:else}
          <strong>{cardPoints} pts</strong>
          <button aria-label="Completed" aria-pressed={mark === true} onclick={() => mark = true}>&#10003;</button>
        {/if}
        {#if !resultOptions}
          <button class="fail" aria-label="Failed" aria-pressed={mark === false} onclick={() => mark = false}>&#10005;</button>
        {/if}
      </div>
    {/if}
    {#if artwork}
      <span class="objective-artwork" aria-hidden="true">
        {#key artwork.src}
          <NormalizedIcon src={artwork.src} fitSlot
            animationTransform={objective.gameId === 'tiny-rogues' && artwork.title && artwork.src.endsWith('.gif')
              ? tinyRoguesSpriteTransform(artwork.title) : undefined} />
        {/key}
      </span>
    {/if}
  </div>
</article>

<style>
  article {
    display:grid; grid-template-rows:minmax(0,1fr); height:var(--objective-panel-height, 92px);
    border:0; background:none; padding:12px 0; container-type:inline-size
  }
  .unavailable { filter:grayscale(1); opacity:.5 }
  .target-action { grid-column:3; min-width:77px; text-align:center }
  article.primary .copy small { color:#ffcd73 }
  .objective-body {
    --objective-art-size:clamp(40px, 8vw, 68px);
    display:grid; grid-template-columns:auto minmax(0,1fr) auto; grid-template-rows:minmax(0,1fr);
    align-items:center; gap:8px 14px
  }
  .copy { grid-column:2; grid-row:1; max-height:100%; overflow:auto }
  .copy small { color:#cfb6ff; margin-bottom:3px; letter-spacing:1px }
  .objective-body:not(.with-artwork) .copy { grid-column:1 / 3 }
  .objective-artwork {
    grid-area:1 / 1; display:grid; place-items:center; width:calc(var(--objective-art-size) + 12px);
    --normalized-icon-size:var(--objective-art-size); --normalized-icon-width:100%; overflow:hidden
  }
  .objective-body.multiple { grid-template-rows:minmax(0,1fr) auto }
  .objective-body.multiple .copy { grid-column-end:-1 }
  .multiple .objective-controls { grid-column:2 / -1; display:flex; flex-wrap:wrap; justify-content:flex-end }
  .multiple .objective-controls strong { flex-basis:100%; text-align:right }
  .multiple:not(.with-artwork) .objective-controls { grid-column:1 / -1 }
  .multiple .objective-artwork { grid-row:1 / 3 }
  .objective-controls { grid-column:3; display:grid; grid-template-columns:repeat(2,36px); gap:5px }
  .objective-controls strong { grid-column:1 / -1; text-align:center; color:#ffda86; font:700 16px/1.3 Consolas,"Segoe UI",system-ui,sans-serif }
  .objective-controls.passed strong { color:#78e4ba }
  .objective-controls.failed strong { color:#ff998b }
  :is(.stretch,.ranked) .objective-controls { display:flex; flex-wrap:wrap; justify-content:flex-end; max-width:42cqi }
  :is(.stretch,.ranked) strong { flex-basis:100%; contain:inline-size; display:flex; justify-content:flex-end }
  :is(.stretch,.ranked) strong span { flex:0 0 77px; min-width:0; display:flex; justify-content:center; white-space:nowrap }
  :is(.stretch,.ranked) button { min-width:36px; height:34px; padding:0 6px; white-space:nowrap }
  .objective-body:not(.multiple) button[aria-label] { padding:0; width:36px; height:34px; font-size:18px }
  button[aria-label][aria-pressed=false] { color:#fff }
  @media(max-width:850px) {
    .objective-body { column-gap:8px }
    .objective-artwork { width:calc(var(--objective-art-size) + 6px) }
    .copy small { font-size:11px }
  }
  @media(max-width:540px) {
    article { height:124px }
  }
  button { --outline:#716a87; border:1px solid var(--outline); font-size:14px; padding:7px 12px; border-radius:6px }
  [aria-pressed=true] { background:#78e4ba; color:#14222a; font-weight:bold }
  .fail[aria-pressed=true] { background:#ff998b }
  .win[aria-pressed=true] { background:#78e4ba; color:#14222a }
  .lose[aria-pressed=true] { background:#ff998b; color:#29161a }
</style>
