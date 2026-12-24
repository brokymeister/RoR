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

<button class="open" onclick={() => dialog.showModal()}>Choose {label}</button>
<dialog bind:this={dialog} aria-label={`Choose ${label}`}>
  <h2>Choose {label}</h2>
  <p>Your choice is final for this stage.</p>
  <PrimaryVariantButtons {variants} {suffix} {gameId} {artwork} {select} />
  <button class="cancel" onclick={() => dialog.close()}>Cancel</button>
</dialog>

<style>
  dialog { width:min(36rem, calc(100% - 2rem)); max-height:calc(100dvh - 2rem); padding:20px; border:1px solid #78e4ba; border-radius:12px; background:#19182dcc; color:#effaf5 }
  dialog::backdrop { background:#0c0d1bc9 }
  h2 { margin:0 0 6px }
  button { min-height:44px; padding:9px 12px; border:1px solid #5a8d7d; border-radius:8px; background:#18292ccc; color:#effaf5 }
  button:hover { background:#23413dcc; transform:none }
  .open { display:block; margin-top:10px; min-height:36px; padding:6px 10px; font-size:14px }
  .cancel { background:transparent }
</style>
