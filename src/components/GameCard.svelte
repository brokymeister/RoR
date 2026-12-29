<script lang="ts">
  import { assetUrl } from '../assetUrl'
  import type { Game } from '../types/run'
  import { gameAssets } from '../data/gameAssets'
  import NormalizedIcon from './NormalizedIcon.svelte'
  import { sameGameSettings, type GameSettings } from '../stores/gameSettings'
  let { game, settings, selected = false, toggle, open, compact = false }: {
    game: Game
    settings?: GameSettings
    selected?: boolean
    toggle?: () => void
    open?: () => void
    compact?: boolean
  } = $props()
  const assets = $derived(gameAssets(game.id))
  const customized = $derived(settings && !sameGameSettings([game], settings, {}))
  const label = $derived(customized ? `${game.name}, custom settings` : game.name)
  let pointerFocus = $state(false)
  const focusHandlers = {
    onpointerdown: () => { pointerFocus = true },
    onkeydown: () => { pointerFocus = false },
    onblur: () => { pointerFocus = false },
  }
  const normalizeStageBranding = $derived(!toggle && !open && game.id === 'sts2')
  const largerLogo = $derived(game.id === '9kings' || game.id === 'cloverpit')
</script>

{#snippet face()}
  {#if customized}
    <svg class="settings-cog" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <title>Custom game settings</title>
      <path fill-rule="evenodd" d="M10 1h4l.6 3 2 .9 2.6-1.7 2.8 3-1.8 2.5.8 2 3 .6v3.4l-3 .6-.8 2 1.8 2.5-2.8 3-2.6-1.7-2 .9-.6 3h-4l-.6-3-2-.9-2.6 1.7-2.8-3 1.8-2.5-.8-2-3-.6v-3.4l3-.6.8-2L2 6.2l2.8-3 2.6 1.7 2-.9zM12 9a4 4 0 1 0 0 8 4 4 0 1 0 0-8" transform="translate(0 -1)"/>
    </svg>
  {/if}
  {#if game.id === 'risk-of-rain-2' && assets.icon}
    <img class="combined-brand" src={assetUrl(assets.icon)} alt={game.name} draggable="false" />
  {:else}
  {#if assets.icon}
    {#if normalizeStageBranding}
      <span class="game-icon cropped-brand" aria-hidden="true">
        {#key assets.icon}<NormalizedIcon src={assets.icon} />{/key}
      </span>
    {:else}
      <img class="game-icon" class:spire-icon={game.id === 'slay-the-spire'}
        class:guildrun-icon={game.id === 'guildrun'}
        class:landlord-icon={game.id === 'luck-be-a-landlord'}
        class:cloverpit-icon={game.id === 'cloverpit'} class:valorant-icon={game.id === 'valorant'}
        src={assetUrl(assets.icon)} alt="" draggable="false" />
    {/if}
  {:else}
  <svg viewBox="0 0 96 80" aria-hidden="true" fill="currentColor">
    <path d="M9 21h3v-4h2v4h4v2h-4v4h-2v-4H9zM79 50h4v-5h2v5h4v2h-4v5h-2v-5h-4zM68 8h3v3h-3zM16 60h3v3h-3z"/>
    {#if game.emblem === 'cards'}
      <g transform="rotate(-16 37 40)">
        <rect x="19" y="13" width="37" height="51" rx="4"/>
        <rect x="23" y="17" width="29" height="43" fill="none" stroke="#401b2c" stroke-width="2"/>
      </g>
      <g transform="rotate(12 56 44)">
        <rect x="37" y="17" width="39" height="52" rx="4" fill="#fff0ce" stroke="#241625" stroke-width="3"/>
        <path d="M56 56 43 42v-7l4-4h5l4 4 4-4h5l4 4v7z" fill="#e34253"/>
      </g>
    {:else if game.emblem === 'spire'}
      <circle cx="48" cy="35" r="24" opacity=".35"/>
      <path d="M13 71 32 53 37 32 42 36 49 5 55 33 62 26 64 52 83 71Z"/>
      <path fill="#173442" d="M49 12 48 36 38 55 47 51 31 71H73L57 55 60 36 50 45Z"/>
      <path fill="#fff2b1" d="M46 70V58l4-5 4 5v12z"/>
    {:else if game.emblem === 'banner'}
      <path d="M14 12h68v6H14zM24 18h48v37L48 72 24 55z"/>
      <path fill="#174137" d="M29 18h38v34L48 65 29 52z"/>
      <path d="m48 23 5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z"/>
    {:else if game.emblem === 'rain'}
      <circle cx="47" cy="36" r="27" opacity=".35"/>
      <path d="M7 67 29 40l10 11 17-23 33 39z"/>
      <path fill="#214066" d="m56 28 5 22 17 17H45l8-14-10 3z"/>
      <path stroke="#dcf6ff" stroke-width="3" d="m36 13-9 15M51 8 39 28M63 11l-7 11M76 18 66 34M22 26l-8 13"/>
    {:else if game.emblem === 'crown'}
      <path d="M12 24 34 39 48 12 62 39 84 24 74 57H22zM22 61h52v7H22z"/>
      <path fill="#a95532" d="M22 51h52v6H22z"/>
      <path fill="#cd365c" d="m48 31 8 11-8 11-8-11z"/>
      <circle cx="12" cy="24" r="4"/><circle cx="84" cy="24" r="4"/><circle cx="48" cy="12" r="4"/>
    {:else}
      <path d="M15 33 31 14H65L81 33 48 71Z"/>
      <path fill="#7947c7" d="M15 33H81L48 71Z"/>
      <path d="M34 33 48 14 62 33 48 71Z"/>
      <path fill="#fff1ff" d="M15 33 31 14H48L34 33ZM62 33 65 14 81 33Z"/>
    {/if}
  </svg>
  {/if}
  {#if assets.logo}
    {#if normalizeStageBranding}
      <span class="game-logo cropped-brand" role="img" aria-label={game.name}>
        {#key assets.logo}<NormalizedIcon src={assets.logo} />{/key}
      </span>
    {:else}
      <img class="game-logo" class:spire-logo={game.id === 'slay-the-spire'} class:larger-logo={largerLogo}
        class:guildrun-logo={game.id === 'guildrun'}
        class:plateup-logo={game.id === 'plateup'}
        class:gamblers-logo={game.id === 'dungeons-and-degenerate-gamblers'}
        class:league-logo={game.id === 'league-of-legends'} class:valorant-logo={game.id === 'valorant'}
        class:minecraft-logo={game.id === 'minecraft'} class:muck-logo={game.id === 'muck'}
        src={assetUrl(assets.logo)} alt={game.name} draggable="false" />
    {/if}
  {:else}
    <strong>{game.name}</strong>
  {/if}
  {/if}
{/snippet}

{#if toggle}
  <button class="card" class:pointerFocus {...focusHandlers} style:--accent={game.color} aria-pressed={selected} aria-label={label} onclick={toggle}>
    <span aria-hidden="true">{selected ? '✓' : ''}</span>
    {@render face()}
  </button>
{:else if open}
  <button class="card" class:compact class:pointerFocus {...focusHandlers} style:--accent={game.color} aria-label={label} onclick={open}>
    {@render face()}
  </button>
{:else}
  <div class="card" class:stage-card={!compact} class:compact style:--accent={game.color}>{@render face()}</div>
{/if}

<style>
  /* Keep the logo and settings cog in the card's own stacking context. */
  button.card { isolation:isolate }
  button.card.pointerFocus:focus-visible { outline:none }
  .card { align-content:center; position:relative; display:grid; place-items:center; gap:14px; padding:34px 6px 24px; color:var(--accent); border:1px solid var(--accent); background:radial-gradient(ellipse at 50% 35%,color-mix(in srgb,var(--accent) 22%,transparent),transparent 73%),#191829cc; box-shadow:inset 0 -5px #100f20; }
  svg { width:130px; filter:drop-shadow(0 6px 0 #100f2080) }
  .game-icon { width:104px; height:80px; object-fit:contain; filter:drop-shadow(0 6px 0 #100f2080) }
  .spire-icon { transform:translateY(4px) scale(1.15) }
  .cloverpit-icon { transform:translateX(5px) }
  .landlord-icon { transform:scale(.92) }
  .valorant-icon { transform:scale(1.06) }
  .game-logo { display:block; width:min(var(--logo-width, 156px),100%); height:var(--logo-height, 36px); object-fit:contain }
  .spire-logo { --logo-width:192px; --logo-height:44px; position:relative; z-index:1 }
  /* Scale the wordmark without changing the card's icon or logo row. */
  .gamblers-logo { transform:translateY(8%) scale(2) }
  .larger-logo { transform:scale(1.33) }
  .plateup-logo { transform:scale(1.5) }
  .guildrun-icon { transform:translateY(4%) scale(1.12) }
  .guildrun-logo { transform:translateY(10%) scale(1.5) }
  .league-logo { transform:translateY(4px) scale(1.4) }
  .valorant-logo { transform:translateY(4px) scale(1.1) }
  .minecraft-logo { transform:translateY(12%) scale(2.3) }
  .muck-logo { transform:translateY(8%) scale(.65) }
  .combined-brand { display:block; width:min(156px,100%); height:122px; object-fit:contain; filter:drop-shadow(0 6px 0 #100f2080) }
  .stage-card { --brand-scale:1.8; transition:border-color var(--game-reveal-duration) ease-out }
  .stage-card .game-icon { width:min(calc(104px * var(--brand-scale)), 90%); height:calc(80px * var(--brand-scale)) }
  .stage-card .game-logo { width:min(calc(var(--logo-width, 156px) * var(--brand-scale)), 90%); height:calc(var(--logo-height, 36px) * var(--brand-scale)) }
  .stage-card .combined-brand { width:min(calc(156px * var(--brand-scale)), 90%); height:calc(116px * var(--brand-scale) + 14px) }
  .cropped-brand { --normalized-icon-size:100%; display:block }
  .stage-card .game-logo.cropped-brand { height:56px }
  strong { color:#fff7e5; font-size:19px }
  .compact { aspect-ratio:3/4; gap:4px; padding:5px 3px; text-align:center }
  .compact svg,.compact .game-icon { width:80%; height:clamp(20px,5vw,44px) }
  .compact .spire-icon { transform:translateY(2px) scale(1.15) }
  .compact .game-logo { width:100%; height:clamp(12px,3vw,23px) }
  .compact .spire-logo { height:clamp(15px,3.6vw,28px) }
  .compact .combined-brand { width:100%; height:clamp(36px,8vw,72px) }
  .compact strong { font-size:clamp(9px,2.2vw,13px); line-height:1.1; overflow-wrap:anywhere }
  button > span { position:absolute; right:12px; top:12px; width:21px; height:21px; border:1px solid var(--accent); border-radius:5px; background:var(--accent); color:#141422; font-weight:bold }
  [aria-pressed=false] { filter:grayscale(1); opacity:.6 }
  [aria-pressed=false] span { background:none }
  @media(min-width:651px){ button.card:not(.compact) { padding:15px 6px; gap:6px } button:not(.compact) svg { width:102px } }
  @media(max-width:650px){ button.card:not(.compact) { grid-template-columns:68px auto; justify-content:start; padding:8px 42px 8px 8px; gap:6px } button:not(.compact) svg { width:74px } strong { font-size:16px } }
  @media(max-width:650px){ button:not(.compact) .game-icon { width:64px; height:54px } button:not(.compact) .game-logo { max-width:124px } button:not(.compact) .combined-brand { grid-column:1/-1; height:94px } }
  @media(max-width:650px){ button:not(.compact) .spire-logo { max-width:152px } }
  .card svg.settings-cog {
    position:absolute; bottom:4px; right:4px; z-index:2; width:20px; height:20px;
    padding:3px; border-radius:50%; background:#171421; color:#ffd276; filter:none;
  }
</style>
