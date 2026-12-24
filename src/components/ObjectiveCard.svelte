<script lang="ts">
  import { assetUrl } from '../assetUrl'
  import type { Objective, ObjectiveMark } from '../types/run'
  import { objectiveBoostBonuses, points, primaryResultOptions } from '../engine/run'
  import type { Wallet } from '../engine/shop'
  import NormalizedIcon from './NormalizedIcon.svelte'
  import { temporaryObjectiveBonuses } from '../engine/objectives'
  import { tinyRoguesSpriteTransform } from '../data/spriteBounds'
  import { primaryRequirementArtwork } from '../data/gameAssets'
  let { wallet, objective, curseBonus = 0, primaryArtwork, objectiveIcon, mark = $bindable() }: {
    wallet: Wallet
    objective: Objective
    curseBonus?: number
    primaryArtwork?: Record<string, string>
    objectiveIcon?: string
    mark: ObjectiveMark
  } = $props()
  const stretch = $derived(objective.category === 'secondary' && objective.kind === 'stretch' ? objective : undefined)
  const timed = $derived(objective.category === 'secondary' && objective.kind === 'timed')
  const resultOptions = $derived(primaryResultOptions(objective))
  const selectedResult = $derived(typeof mark === 'number' ? resultOptions?.[mark - 1] : undefined)
  const redCard = $derived(mark === false || selectedResult?.tone === 'lose')
  const resultLabel = $derived(objective.category === 'primary' && objective.matchResults ? 'Match result' : 'Placement')
  const valorantSecondary = $derived(objective.gameId === 'valorant' && objective.category === 'secondary')
  const boostLabels = $derived([
    ...objectiveBoostBonuses(objective).map(bonus => bonus.name + ' applied'),
    ...((objective.transmutations || temporaryObjectiveBonuses(objective).includes('Transmutation Stone'))
      ? ['Transmutation Stone applied'] : []),
    ...(objective.blessing ? ['Blessing applied'] : []),
    ...(objective.curse ? ['Curse applied'] : []),
  ])
  const variantArtwork = $derived(objective.category === 'primary' && objective.variant
    ? primaryArtwork?.[objective.variant] : undefined)
  const animatedSprite = $derived(variantArtwork?.endsWith('.gif') ? variantArtwork : undefined)
  const requirementArtwork = $derived(primaryRequirementArtwork(objective))
  const artwork = $derived(objective.gameId === 'dungeons-and-degenerate-gamblers'
    ? (objective.variant && variantArtwork ? [[objective.variant, variantArtwork]] : [])
    : objective.category === 'primary' && primaryArtwork
    ? Object.entries(primaryArtwork).filter(([label, src]) => !src.endsWith('.gif') && objective.description.includes(label)) : [])
</script>

<article class:passed={!redCard && (mark === true || typeof mark === 'number')} class:failed={redCard}>
  <div class="objective-body" class:with-artwork={artwork.length > 0 || !!requirementArtwork || !!animatedSprite || !!objectiveIcon}
    class:valorant-secondary={valorantSecondary && !!objectiveIcon}>
    <small>{objective.category} · {objective.difficulty}{timed ? ' · Timed' : ''}{resultOptions ? ' · ' + resultLabel : stretch ? ' · stretch' : ' · ' + (points(objective, wallet) + curseBonus) + ' pts'}{boostLabels.length ? ' · ' + boostLabels.join(' · ') : ''}</small>
    <div class="objective-description">{objective.description}</div>
    <div class="objective-controls" role="group" aria-label={objective.description}>
      {#if resultOptions}
        {#each resultOptions as option, i}
          <button class:win={option.tone === 'win'} class:lose={option.tone === 'lose'}
            aria-pressed={mark === i + 1} onclick={() => mark = i + 1}>{option.label}</button>
        {/each}
      {:else if stretch}
        {#each stretch.thresholds as threshold, i}
          <button aria-pressed={mark === i + 1} onclick={() => mark = i + 1}>
            {stretch.milestoneUnit?.prefix ?? ''}{threshold.toLocaleString('en-US')}{stretch.milestoneUnit?.suffix ?? ''}
          </button>
        {/each}
      {:else}
        <button aria-pressed={mark === true} onclick={() => mark = true}>✓ Completed</button>
      {/if}
      {#if !resultOptions}
        <button class="fail" aria-pressed={mark === false} onclick={() => mark = false}>✕ Failed</button>
      {/if}
    </div>
    {#if artwork.length || requirementArtwork || animatedSprite || objectiveIcon}
      <span class="objective-artwork" class:guildrun-artwork={objective.gameId === 'guildrun'}
        class:rain-primary={objective.gameId === 'risk-of-rain-2' && objective.category === 'primary'} aria-hidden="true">
        {#if animatedSprite && objective.variant}
          <NormalizedIcon src={animatedSprite} title={objective.variant} animationTransform={tinyRoguesSpriteTransform(objective.variant)} />
        {/if}
        {#if requirementArtwork}
          <img class="stake-icon difficulty-chip" src={assetUrl(requirementArtwork.src)} alt="" title={requirementArtwork.label} draggable="false" />
        {/if}
        {#each artwork as [label, src], i (src)}
          {#if artwork.length > 1 && i === 0}
            <img class="stake-icon" src={assetUrl(src)} alt="" title={label} draggable="false" />
          {:else}
            <NormalizedIcon {src} title={label} compact={artwork.length > 1 || !!requirementArtwork} />
          {/if}
        {/each}
        {#if objectiveIcon}
          {#key objectiveIcon}<NormalizedIcon src={objectiveIcon} matchHeight={valorantSecondary} />{/key}
        {/if}
      </span>
    {/if}
  </div>
</article>

<style>
  article { border-radius:0 }
  article.passed { border-left-color:#78e4ba; background:linear-gradient(105deg,#193637cc,#19182dcc) }
  article.failed { border-left-color:#ff998b; background:linear-gradient(105deg,#412433cc,#19182dcc) }
  .objective-body { display:grid }
  article { padding-block:9px }
  .with-artwork { grid-template-columns:minmax(0, 1fr) auto; column-gap:12px }
  .with-artwork small,.with-artwork .objective-description,.with-artwork .objective-controls { grid-column:1 }
  .objective-artwork { grid-area:1 / 2 / 4 / 3; align-self:center; display:flex; align-items:center; gap:clamp(12px, 2vw, 18px) }
  /* Frenzy's cropped height was 91/124 of the previous square artwork box. */
  .valorant-secondary .objective-artwork { --normalized-icon-height:min(calc(clamp(52px, 10vw, 84px) * .734), 6.5vw) }
  @media(max-width:650px) {
    .valorant-secondary.with-artwork { grid-template-columns:minmax(0, 1fr); row-gap:8px }
    .valorant-secondary .objective-artwork {
      grid-area:4 / 1;
      justify-self:end;
      --normalized-icon-height:calc(clamp(52px, 10vw, 84px) * .734);
    }
  }
  .guildrun-artwork { --normalized-icon-size:clamp(46px, 9vw, 74px) }
  .stake-icon { width:clamp(24px,4.5vw,34px); height:clamp(24px,4.5vw,34px); object-fit:contain }
  .difficulty-chip { width:clamp(27px,5vw,38px); height:clamp(27px,5vw,38px) }
  .rain-primary { --normalized-icon-size:clamp(56px,10.8vw,91px) }
  .rain-primary .stake-icon { width:clamp(26px,4.86vw,37px); height:clamp(26px,4.86vw,37px) }
  .objective-controls { flex-wrap:wrap; display:flex; align-items:start; gap:6px 8px; margin-top:6px }
  button { border:1px solid #716a87; font-size:14px; padding:7px 12px; border-radius:6px }
  [aria-pressed=true] { background:#78e4ba; color:#14222a; font-weight:bold }
  .fail[aria-pressed=true] { background:#ff998b }
  .win[aria-pressed=true] { background:#78e4ba; color:#14222a }
  .lose[aria-pressed=true] { background:#ff998b; color:#29161a }
</style>
