<script lang="ts">
  let { decks, choose }: { decks: string[]; choose: (deck: string) => boolean } = $props()
  let dialog: HTMLDialogElement

  function select(deck: string) {
    if (choose(deck)) dialog.close()
  }
</script>

<button class="open" onclick={() => dialog.showModal()}>Choose starting deck</button>
<dialog bind:this={dialog} aria-label="Choose starting deck">
  <h2>Choose starting deck</h2>
  <p>Pick a deck you’ve unlocked in Balatro. Your choice is final for this stage.</p>
  <div class="decks">
    {#each decks as deck (deck)}
      <button onclick={() => select(deck)}>{deck} Deck</button>
    {/each}
  </div>
  <button class="cancel" onclick={() => dialog.close()}>Cancel</button>
</dialog>

<style>
  dialog { width:min(36rem, calc(100% - 2rem)); max-height:calc(100dvh - 2rem); padding:20px; border:1px solid #78e4ba; border-radius:12px; background:#19182d; color:#effaf5 }
  dialog::backdrop { background:#0c0d1bc9 }
  h2 { margin:0 0 6px }
  .decks { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%, 8.5rem),1fr)); gap:10px; margin:16px 0 }
  button { min-height:44px; padding:9px 12px; border:1px solid #5a8d7d; border-radius:8px; background:#18292c; color:#effaf5 }
  button:hover { background:#23413d; transform:none }
  .open { display:block; margin-top:12px }
  .cancel { background:transparent }
</style>
