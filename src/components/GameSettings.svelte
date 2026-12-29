<script lang="ts">
  import { tick } from 'svelte'
  import { attemptScale, variantGroups } from '../stores/gameSettings'
  import { primaryArtworkFor } from '../data/gameAssets'
  import { clampPrimaryLevel, primaryLevel, primaryDifficulties, primaryLevelLabel, sameGameSettings, type GameSettings } from '../stores/gameSettings'
  import type { Game, ObjectiveDifficulty, PrimaryDifficultyScale, PrimaryLevels } from '../types/run'
  import PrimaryVariantButtons from './PrimaryVariantButtons.svelte'
  import GameCard from './GameCard.svelte'

  let { games, settings, save, storageError }: {
    games: Game[]
    settings: GameSettings
    save: (settings: GameSettings) => void
    storageError: boolean
  } = $props()
  let dialog: HTMLDialogElement
  let draft = $state.raw<GameSettings>({})
  let savedDraft = $state.raw<GameSettings>()
  let savedCount = $state(0)
  let confirmDiscard = $state(false)
  let keepEditingButton = $state<HTMLButtonElement>()
  let exitButton = $state<HTMLButtonElement>()
  let content = $state<HTMLDivElement>()
  let game = $state.raw<Game>()
  let previewLevels = $state<PrimaryLevels>({})
  let attempts = $state<PrimaryLevels>({})
  let gameHeading = $state<HTMLDivElement>()
  let grid = $state<HTMLDivElement>()
  const groups = $derived(game ? variantGroups(game) : [])
  const hasVariants = $derived(groups.some(group => group.variants.length))
  const difficulties = $derived(game ? primaryDifficulties(game) : [])
  const tierLabels = { easy: 'Easy', normal: 'Normal', hard: 'Hard' }
  const changedCount = $derived(games.filter(entry => !sameGameSettings([entry], draft, settings)).length)
  const hasChanges = $derived(changedCount > 0)
  const differsFromDefaults = $derived(!sameGameSettings(games, draft, {}))

  function saveChanges() {
    savedCount = changedCount
    save(draft)
    savedDraft = draft
  }

  function openSettings() {
    savedDraft = undefined
    draft = settings
    dialog.showModal()
    if (content) content.scrollTop = 0
  }

  async function exitSettings() {
    if (!hasChanges) {
      dialog.close()
      return
    }
    confirmDiscard = true
    await tick()
    keepEditingButton?.focus()
  }

  async function keepEditing() {
    confirmDiscard = false
    await tick()
    exitButton?.focus()
  }

  function handleCancel(event: Event) {
    event.preventDefault()
    if (confirmDiscard) void keepEditing()
    else if (game) void returnToGames()
    else void exitSettings()
  }

  function update(selected: Game, preference: GameSettings[string]) {
    draft = { ...draft, [selected.id]: { ...draft[selected.id], ...preference } }
  }

  function toggle(selected: Game, variant: string, variants: string[]) {
    const disabled = draft[selected.id]?.disabledVariants ?? []
    if (disabled.includes(variant)) {
      update(selected, { disabledVariants: disabled.filter(value => value !== variant) })
    } else if (variants.some(other => other !== variant && !disabled.includes(other))) {
      update(selected, { disabledVariants: [...disabled, variant] })
    }
  }

  async function openGame(selected: Game) {
    attempts = { ...selected.primaryAttemptDefaults, ...draft[selected.id]?.attemptLimits }
    previewLevels = {}
    game = selected
    await tick()
    if (content) content.scrollTop = 0
    gameHeading?.focus()
  }

  async function returnToGames() {
    dialog.querySelector<HTMLInputElement>('.level-number:focus')?.blur()
    if (game?.primaryAttemptDefaults) {
      const attemptLimits: PrimaryLevels = {}
      for (const tier of difficulties) {
        const value = attempts[tier]
        if (value !== game.primaryAttemptDefaults[tier]) attemptLimits[tier] = value
      }
      update(game, { attemptLimits })
    }
    const index = games.findIndex(entry => entry.id === game?.id)
    game = undefined
    await tick()
    grid?.querySelectorAll('button')[index]?.focus()
  }

  function constrainDifficulty(input: HTMLInputElement, selected: Game, scale: PrimaryDifficultyScale, tier: ObjectiveDifficulty) {
    const value = clampPrimaryLevel(scale, draft[selected.id]?.primaryLevels, tier, input.valueAsNumber)
    if (input.valueAsNumber !== value) input.valueAsNumber = value
    return value
  }
</script>

{#snippet resetDifficulty(selectedGame: Game, disabled: boolean)}
  <div class="settings-heading">
    <h4 id="game-difficulty-heading">Objective Difficulty Levels</h4>
    <button class="menu-button" {disabled}
      onclick={() => update(selectedGame, { disabledDifficulties: [], primaryLevels: {} })}>Reset difficulty</button>
  </div>
{/snippet}

<button class="action game-settings-trigger" onclick={openSettings}>
  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="2" stroke-linejoin="round">
    <circle cx="12" cy="12" r="3" />
    <circle cx="12" cy="12" r="7" />
    <path stroke-width="3.5" d="M12 1v4m0 14v4M1 12h4m14 0h4M4.2 4.2 7 7m10 10 2.8 2.8M4.2 19.8 7 17M17 7l2.8-2.8" />
  </svg>
  Game settings
</button>
<dialog bind:this={dialog} aria-label="Game settings" oncancel={handleCancel}
  onclose={() => { game = undefined; confirmDiscard = false }}>
  <div class="dialog-page" inert={confirmDiscard}>
  <div class="dialog-heading">
    <h2>Game settings</h2>
    {#if game}
      <button class="menu-button" onclick={returnToGames}><span aria-hidden="true">←</span> Back to All Games</button>
    {:else}
      <button class="menu-button" disabled={!differsFromDefaults} onclick={() => draft = {}}>Reset all games</button>
    {/if}
  </div>
  {#if storageError}<p role="status">Game settings storage is unavailable.</p>{/if}
  <div class="dialog-content" bind:this={content}>
  {#if game}
    {@const selectedGame = game}
    {@const preference = draft[game.id]}
    {@const disabled = preference?.disabledDifficulties ?? []}
    {@const scale = game.primaryDifficultyScale}
    {#snippet numberField(bounds: PrimaryDifficultyScale, levels: PrimaryLevels | undefined, tier: ObjectiveDifficulty,
      label: string, commit: (value: number) => void)}
      {@const value = primaryLevel(bounds, levels, tier)}
      {@const min = clampPrimaryLevel(bounds, levels, tier, -Infinity)}
      {@const max = clampPrimaryLevel(bounds, levels, tier, Number.MAX_SAFE_INTEGER)}
      <input class="level-number" type="number" aria-label="{tierLabels[tier]} {label}" disabled={disabled.includes(tier)}
        {min} {max} step="1" required {value}
        onblur={event => {
          const input = event.currentTarget
          const next = Number.isSafeInteger(input.valueAsNumber)
            ? clampPrimaryLevel(bounds, levels, tier, input.valueAsNumber) : value
          input.value = String(next)
          if (next !== value) commit(next)
        }} />
    {/snippet}
    {#snippet tierToggle(tier: ObjectiveDifficulty)}
      <input type="checkbox" checked={!disabled.includes(tier)}
        disabled={disabled.length >= difficulties.length - 1 && !disabled.includes(tier)}
        onchange={event => {
          const enabled = event.currentTarget.checked
          update(selectedGame, { disabledDifficulties: enabled
            ? disabled.filter(value => value !== tier) : [...disabled, tier] })
        }} />
      {selectedGame.primaryDifficultyLabels?.[tier] ?? tierLabels[tier]}
    {/snippet}
    <section>
      <div class="game-heading-card" bind:this={gameHeading} tabindex="-1" role="heading" aria-level="3" aria-label={game.name}>
        <GameCard {game} compact />
      </div>
      {#if hasVariants}
        {@const variantLabel = game.primaryVariantLabel ?? 'starting deck'}
        {@const selectionLabel = variantLabel === 'starting deck' ? 'Decks' : variantLabel === 'class' ? 'Classes' : variantLabel[0].toUpperCase() + variantLabel.slice(1) + 's'}
        <div class="settings-section variant-section" role="group" aria-labelledby="game-variant-heading">
          <div class="settings-heading">
            <h4 id="game-variant-heading">{variantLabel === 'starting deck' ? 'Deck' : variantLabel[0].toUpperCase() + variantLabel.slice(1)} Selection</h4>
            <button class="menu-button" disabled={!preference?.disabledVariants?.length}
              onclick={() => update(selectedGame, { disabledVariants: [] })}>Reset {selectionLabel.toLowerCase()}</button>
          </div>
          {#each groups as { tier, variants }}
            {#if tier}<strong class="variant-tier">{tierLabels[tier]}</strong>{/if}
            <PrimaryVariantButtons {variants} suffix={variantLabel === 'starting deck' ? ' Deck' : ''}
              gameId={game.id} artwork={primaryArtworkFor(game)}
              disabledVariants={variants.filter(variant => preference?.disabledVariants?.includes(variant))}
              select={variant => toggle(selectedGame, variant, variants)} />
          {/each}
        </div>
      {/if}
      {#if scale && 'input' in scale && scale.input === 'number'}
        <div class="settings-section" role="group" aria-labelledby="game-difficulty-heading">
          <div class="settings-heading">
            <h4 id="game-difficulty-heading">{scale.label}</h4>
            <button class="menu-button" disabled={!disabled.length && !Object.keys(preference?.primaryLevels ?? {}).length}
              onclick={() => update(selectedGame, { disabledDifficulties: [], primaryLevels: {} })}>Reset difficulty</button>
          </div>
          {#each difficulties as tier}
            {@const levels = preference?.primaryLevels}
            <div class="attempt" class:inactive={disabled.includes(tier)}>
              <label class="difficulty">{@render tierToggle(tier)}</label>
              {@render numberField(scale, levels, tier, scale.label, next =>
                update(selectedGame, { primaryLevels: { ...levels, [tier]: next } }))}
            </div>
          {/each}
        </div>
      {:else if scale}
        {@const min = 'options' in scale ? 0 : scale.min}
        {@const max = 'options' in scale ? scale.options.length - 1 : scale.max ??
          Math.max(20, primaryLevel(scale, preference?.primaryLevels, 'hard') + 5)}
        <div class="settings-section" role="group" aria-labelledby={game.id === 'geometrydash' ? 'star-heading' : 'game-difficulty-heading'}>
          {#if game.id === 'geometrydash'}
            <div class="settings-heading">
              <h4 id="star-heading">Minimum Star Rating</h4>
              <button class="menu-button" disabled={!disabled.length && !Object.keys(preference?.primaryLevels ?? {}).length}
                onclick={() => update(selectedGame, { disabledDifficulties: [], primaryLevels: {} })}>Reset stars</button>
            </div>
          {:else}
            {@render resetDifficulty(selectedGame, !disabled.length && !Object.keys(preference?.primaryLevels ?? {}).length)}
          {/if}
          {#each difficulties as tier}
            {@const value = primaryLevel(scale, preference?.primaryLevels, tier)}
            {@const preview = primaryLevelLabel(scale, previewLevels[tier] ?? value)}
            <div class="slider" class:inactive={disabled.includes(tier)}>
              <span><label class="difficulty">{@render tierToggle(tier)}</label> <b>{preview}</b></span>
              <input type="range" disabled={disabled.includes(tier)}
                aria-label="{tierLabels[tier]} requirement" {min} {max} {value} aria-valuetext={preview}
                oninput={event => {
                  const next = constrainDifficulty(event.currentTarget, selectedGame, scale, tier)
                  previewLevels[tier] = next === value ? undefined : next
                }}
                onchange={event => {
                  const next = constrainDifficulty(event.currentTarget, selectedGame, scale, tier)
                  if (next !== value) update(selectedGame, { primaryLevels: { ...preference?.primaryLevels, [tier]: next } })
                  previewLevels[tier] = undefined
                }} />
            </div>
          {/each}
        </div>
      {/if}
      {#if game.primaryAttemptDefaults}
        {@const defaults = game.primaryAttemptDefaults}
        <div class="settings-section" role="group" aria-labelledby="attempt-heading">
          <div class="settings-heading">
            <h4 id="attempt-heading">Total Attempts</h4>
            <button class="menu-button" disabled={difficulties.every(tier => attempts[tier] === defaults[tier])}
              onclick={() => attempts = { ...defaults }}>Reset attempts</button>
          </div>
          {#each difficulties as tier}
            <label class="attempt" class:inactive={disabled.includes(tier)}>{tierLabels[tier]}
              {@render numberField(attemptScale(defaults, tier), attempts, tier, 'total attempts', next => attempts[tier] = next)}
            </label>
          {/each}
        </div>
      {/if}
      {#if !scale && difficulties.length > 1}
        <div class="settings-section" role="group" aria-labelledby="game-difficulty-heading">
          {@render resetDifficulty(selectedGame, !disabled.length)}
          {#each difficulties as tier}
            <label class="difficulty" class:inactive={disabled.includes(tier)}>
              {@render tierToggle(tier)}
            </label>
          {/each}
        </div>
      {/if}
      {#if !hasVariants && !scale && difficulties.length <= 1}
        <p>This game has no configurable settings.</p>
      {/if}
    </section>
  {:else}
    <div class="catalog" bind:this={grid}>
      {#each games as entry (entry.id)}
        <GameCard game={entry} settings={draft} compact open={() => openGame(entry)} />
      {/each}
    </div>
  {/if}
  </div>
  {#if !game}
    <div class="dialog-footer">
      <span class="save-status" role="status">
        {#if savedDraft === draft && !hasChanges && !storageError}
          Settings saved for {savedCount} {savedCount === 1 ? 'game' : 'games'}!
        {/if}
      </span>
      <button class="menu-button" disabled={!hasChanges} onclick={saveChanges}>Save</button>
      <button class="menu-button" bind:this={exitButton} onclick={exitSettings}>Exit</button>
    </div>
  {/if}
  </div>
  {#if confirmDiscard}
    <div class="discard-overlay">
      <div class="discard-confirmation" role="alertdialog" aria-modal="true"
        aria-labelledby="discard-heading" aria-describedby="discard-description">
        <h3 id="discard-heading">Discard unsaved changes?</h3>
        <p id="discard-description">Your game settings will return to the last saved version.</p>
        <div class="dialog-footer">
          <button class="menu-button" bind:this={keepEditingButton} onclick={keepEditing}>Keep editing</button>
          <button class="menu-button discard" onclick={() => dialog.close()}>Discard changes</button>
        </div>
      </div>
    </div>
  {/if}
</dialog>

<style>
  .game-settings-trigger { display:inline-flex; align-items:center; justify-content:center; gap:8px;
    background:#291d23; color:#ffd276; border-color:currentColor; box-shadow:none }
  .game-settings-trigger:enabled:hover { background:#392b2b }
  dialog { width:min(36rem, calc(100% - 2rem)); max-height:calc(100dvh - 2rem); overflow:hidden; padding:20px; border:1px solid #a38acb; border-radius:12px; background:#19182dcc; color:#effaf5 }
  dialog[open] { display:flex; flex-direction:column }
  .dialog-page { display:flex; flex-direction:column; min-height:0 }
  .dialog-content { min-height:0; overflow-y:auto; scrollbar-width:none; padding:7px; margin-inline:-7px }
  .dialog-content::-webkit-scrollbar { display:none }
  .dialog-footer { display:flex; flex:none; justify-content:flex-end; flex-wrap:wrap; gap:8px; padding:8px 0 4px }
  .dialog-page > .dialog-footer { border-top:1px solid #544669 }
  .save-status { flex:1; align-self:center; color:#78e4ba; font-size:14px; font-weight:600 }
  dialog::backdrop { background:#0c0d1bc9 }
  h2 { margin:0 }
  .dialog-heading { display:flex; flex:none; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; padding-bottom:10px; border-bottom:1px solid #544669 }
  p { margin:8px 0 16px }
  .catalog { isolation:isolate; display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:8px }
  @media(max-width:430px) { .catalog { grid-template-columns:repeat(3,minmax(0,1fr)) } }
  .game-heading-card { width:96px; margin:0 auto 8px }
  .menu-button { padding:5px 9px; background:#1b1b32cc; color:#effaf5; border:1px solid #544669; border-radius:7px; font: .8rem Consolas,monospace }
  .dialog-footer .menu-button { min-height:44px; min-width:96px; padding:10px 20px; font-size:1rem }
  .discard-overlay { position:absolute; inset:0; z-index:1; display:grid; place-items:center; padding:16px; background:#0c0d1b80 }
  .discard-confirmation { display:grid; width:min(100%, 26rem); gap:8px; padding:16px; border:1px solid #a38acb; border-radius:10px; background:#19182d; box-shadow:0 8px 24px #0c0d1bbf }
  .discard-confirmation h3, .discard-confirmation p { margin:0 }
  .menu-button.discard { color:#ffc0bd; border-color:#a75d68 }
  .menu-button:enabled:hover { border-color:#a38acb; background:#292540cc }
  .settings-section { display:grid; gap:8px; min-width:0; padding:8px 10px; border:1px solid #68647d; border-radius:8px }
  .variant-section { --variant-grid-margin:8px; row-gap:0; padding-bottom:0 }
  .variant-tier { margin-top:8px; font-size:0.9rem; color:#ffd276 }
  .settings-heading { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px }
  .settings-heading h4 { margin:0 }
  .slider { display:grid; gap:4px }
  .attempt { display:flex; align-items:center; justify-content:space-between }
  .level-number { width:8em; padding:6px; font:inherit; background:#111125; color:inherit; border:1px solid #a38acb; border-radius:6px }
  .slider span { display:flex; justify-content:space-between; gap:12px }
  .slider input[type="range"] { width:100%; margin:0; accent-color:#bca3ef }
  .difficulty { display:flex; align-items:center; gap:8px; min-height:32px }
  .inactive { filter:grayscale(1); opacity:.55 }
  .difficulty:has(input:enabled), .difficulty input:enabled { cursor:pointer }
</style>
