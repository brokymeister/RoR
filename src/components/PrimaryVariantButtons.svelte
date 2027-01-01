<script lang="ts">
  import { tinyRoguesSpriteTransform } from '../data/spriteBounds'
  import NormalizedIcon from './NormalizedIcon.svelte'

  let { variants, suffix, gameId, artwork, disabledVariants, select }: {
    variants: string[]
    suffix: string
    gameId: string
    artwork?: Record<string, string>
    disabledVariants?: string[]
    select: (variant: string) => void
  } = $props()
</script>

<div class="variants">
  {#each variants as variant (variant)}
    {@const name = variant + suffix}
    {@const icon = artwork?.[name] ?? artwork?.[variant]}
    {@const enabled = !disabledVariants?.includes(variant)}
    <button aria-pressed={disabledVariants ? enabled : undefined}
      disabled={enabled && disabledVariants?.length === variants.length - 1}
      onclick={() => select(variant)}>
      {#if icon}
        {#key icon}
          <NormalizedIcon src={icon}
            animationTransform={gameId === 'tiny-rogues' ? tinyRoguesSpriteTransform(variant) : undefined} />
        {/key}
      {/if}
      {name}
    </button>
  {/each}
</div>

<style>
  .variants { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%, 8.5rem),1fr)); gap:10px; margin:var(--variant-grid-margin, 16px) 0 }
  button { --normalized-icon-size:40px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px;
    min-height:44px; padding:9px 12px }
  button[aria-pressed] { border:1px solid #5a8d7d; border-radius:5px; background:#18292ccc; color:#effaf5 }
  button[aria-pressed]:hover:enabled { background:#23413dcc; transform:none }
  button[aria-pressed=false] { background:#242238cc; border-color:#68647d; filter:grayscale(1) }
  button[aria-pressed=true]:disabled { opacity:1; cursor:default }
</style>
