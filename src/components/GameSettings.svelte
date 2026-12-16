<script lang="ts">
  import { primaryVariants } from '../engine/blessings'
  import { primaryArtworkFor } from '../data/gameAssets'
  import type { GameSettings } from '../stores/gameSettings'
  import type { Game } from '../types/run'
  import PrimaryVariantButtons from './PrimaryVariantButtons.svelte'

  let { games, settings, toggle, storageError }: {
    games: Game[]
    settings: GameSettings
    toggle: (game: Game, variant: string) => void
    storageError: boolean
  } = $props()
  let dialog: HTMLDialogElement
  const configurableGames = $derived(games.map(game => ({ game, variants: primaryVariants(game) }))
    .filter(({ variants }) => variants.length > 0))
</script>

<button class="action" disabled={!configurableGames.length} onclick={() => dialog.showModal()}>Game settings</button>
<dialog bind:this={dialog} aria-label="Game settings">
  <h2>Game settings</h2>
  <p>Toggle what can appear in primary objectives.</p>
  {#if storageError}<p role="status">Changes are only saved for this session.</p>{/if}
  {#each configurableGames as { game, variants } (game.id)}
    {@const disabled = settings[game.id] ?? []}
    <details>
      <summary>{game.name} · {variants.length - disabled.length}/{variants.length} enabled</summary>
      <PrimaryVariantButtons {variants} suffix={(game.primaryVariantLabel ?? 'starting deck') === 'starting deck' ? ' Deck' : ''}
        gameId={game.id} artwork={primaryArtworkFor(game)} disabledVariants={disabled}
        select={variant => toggle(game, variant)} />
    </details>
  {/each}
  <button class="action done" onclick={() => dialog.close()}>Done</button>
</dialog>

<style>
  dialog { width:min(36rem, calc(100% - 2rem)); max-height:calc(100dvh - 2rem); padding:20px; border:1px solid #a38acb; border-radius:12px; background:#19182d; color:#effaf5 }
  dialog::backdrop { background:#0c0d1bc9 }
  h2 { margin:0 0 6px }
  p { margin:8px 0 16px }
  details { padding:10px 12px; margin:8px 0; border:1px solid #68647d; border-radius:8px }
  summary { cursor:pointer }
  .done { margin-top:8px; min-height:44px; padding:10px 18px }
</style>
