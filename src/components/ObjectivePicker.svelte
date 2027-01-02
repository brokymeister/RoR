<script lang="ts">
  import { onMount } from 'svelte'
  import type { Objective } from '../types/run'
  import NormalizedIcon from './NormalizedIcon.svelte'
  import PixelSprite from './PixelSprite.svelte'

  let { options, choose }: {
    options: { objective: Objective; artwork?: string; points: number }[]
    choose: (id: string) => void
  } = $props()
  let dialog: HTMLDialogElement
  const titleId = $props.id()

  onMount(() => dialog.showModal())
</script>

<dialog class="variant-picker" bind:this={dialog} aria-labelledby={titleId} oncancel={event => event.preventDefault()}>
  <h2 id={titleId}>Choose an Objective</h2>
  <div class="choices">
    {#each options as { objective, artwork, points }}
      <button type="button" class="standard-button" class:primary={objective.category === 'primary'}
        onclick={() => choose(objective.id)}>
        <small>{objective.difficulty}</small>
        {#if artwork}
          <NormalizedIcon src={artwork} fitSlot />
        {:else}
          <PixelSprite path="items/arcana pack.webp" size="64px" />
        {/if}
        <span>{objective.description}</span>
        <strong>{points} pts</strong>
      </button>
    {/each}
  </div>
</dialog>

<style>
  dialog { width:min(740px,calc(100% - 24px)); max-height:calc(100dvh - 24px); padding:20px; overflow:auto }
  h2 { margin:0 0 16px; text-align:center }
  .choices { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(170px,100%),1fr)); gap:12px }
  .choices button { display:grid; grid-template-rows:auto auto 1fr auto; justify-items:center; gap:8px;
    padding:12px; text-align:center; text-transform:none; color:#fff6df; --normalized-icon-size:64px }
  .choices small { color:#cfb6ff }
  .choices .primary small { color:#ffd276 }
  .choices strong { color:#ffd276 }
</style>
