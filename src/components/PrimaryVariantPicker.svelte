<script lang="ts">
  import PrimaryVariantButtons from './PrimaryVariantButtons.svelte'

  let { variants, label, suffix, gameId, artwork, choose }: {
    variants: string[]
    label: string
    suffix: string
    gameId: string
    artwork?: Record<string, string>
    choose: (variant: string) => boolean
  } = $props()
  let dialog: HTMLDialogElement

  function select(variant: string) {
    if (choose(variant)) dialog.close()
  }
</script>

<button class="variant-trigger" aria-haspopup="dialog" onclick={() => dialog.showModal()}>Choose</button>
<dialog class="variant-picker" bind:this={dialog} aria-label={`Choose ${label}`}>
  <h2>Choose {label}</h2>
  <PrimaryVariantButtons {variants} {suffix} {gameId} {artwork} {select} />
  <form method="dialog"><button class="action">Cancel</button></form>
</dialog>

<style>
  dialog { width:min(36rem, calc(100% - 24px)); max-height:calc(100dvh - 24px); padding:12px 20px; overflow:auto }
  h2 { margin:0 0 14px }
  .variant-trigger { min-height:32px }
  .variant-trigger:hover { transform:none }
</style>
