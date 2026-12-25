<script lang="ts">
  import { onMount } from 'svelte'
  import { games } from '../data/games'
  import { feedbackMessageLimit } from '../data/feedback'

  const catalogue = [...games].sort((a, b) => a.name.localeCompare(b.name))
  const endpoint = import.meta.env.VITE_FEEDBACK_ENDPOINT || '/api/feedback'
  const cooldownKey = 'ror-feedback-cooldown'

  let dialog: HTMLDialogElement
  let game = $state('')
  let message = $state('')
  let pending = $state(false)
  let success = $state(false)
  let error = $state('')
  let readyAt = $state(0)
  let now = $state(Date.now())
  let remaining = $derived(Math.max(0, Math.ceil((readyAt - now) / 1000)))
  let lastBody = ''
  let submissionId = ''

  function readCooldown() {
    try {
      readyAt = Math.max(readyAt, Number(localStorage.getItem(cooldownKey)) || 0)
    } catch { /* Use the in-page cooldown when storage is unavailable. */ }
    now = Date.now()
  }

  onMount(() => {
    readCooldown()
    window.addEventListener('storage', readCooldown)
    return () => window.removeEventListener('storage', readCooldown)
  })

  $effect(() => {
    const deadline = readyAt
    if (deadline <= Date.now()) return
    const timer = window.setInterval(() => {
      now = Date.now()
      if (now >= deadline) window.clearInterval(timer)
    }, 1000)
    return () => window.clearInterval(timer)
  })

  function setCooldown(seconds: number) {
    now = Date.now()
    readyAt = now + seconds * 1000
    try {
      localStorage.setItem(cooldownKey, String(readyAt))
    } catch { /* The in-page cooldown remains active. */ }
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    readCooldown()
    if (pending || remaining || !message.trim()) return
    pending = true
    error = ''
    success = false
    try {
      const feedback = { game, message: message.trim() }
      const body = JSON.stringify(feedback)
      if (body !== lastBody) {
        submissionId = crypto.randomUUID()
        lastBody = body
      }
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        body: JSON.stringify({ ...feedback, id: submissionId }),
        signal: AbortSignal.timeout(15_000),
      })
      if (response.status === 204) {
        setCooldown(60)
        success = true
        message = ''
        lastBody = ''
      } else if (response.status === 429) {
        const seconds = Number(response.headers.get('Retry-After'))
        setCooldown(Number.isFinite(seconds) && seconds > 0 ? seconds : 60)
        error = 'Feedback is rate limited.'
      } else if (response.status === 409) {
        error = 'Still processing. Please try again shortly.'
      } else {
        error = 'Feedback could not be sent. Please try again later.'
      }
    } catch {
      error = 'Feedback could not be sent. Please try again later.'
    } finally {
      pending = false
    }
  }
</script>

<div class="launcher">
  <button type="button" aria-label="Send Feedback" aria-haspopup="dialog"
    aria-describedby="feedback-tooltip" onclick={() => { readCooldown(); dialog.showModal() }}>
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
      <path d="M8 9h8m-8 4h5" />
    </svg>
  </button>
  <span id="feedback-tooltip" role="tooltip">Send Feedback</span>
</div>

<dialog bind:this={dialog} aria-labelledby="feedback-title">
  <div class="heading">
    <h2 id="feedback-title">Send Feedback</h2>
    <button class="close" type="button" aria-label="Close feedback" onclick={() => dialog.close()}>×</button>
  </div>
  <form onsubmit={submit}>
    <fieldset disabled={pending}>
      <label>Game (optional)
        <select bind:value={game}>
          <option value="">No game selected</option>
          {#each catalogue as option (option.id)}
            <option value={option.id}>{option.name}</option>
          {/each}
        </select>
      </label>
      <label>Message
        <textarea bind:value={message} required maxlength={feedbackMessageLimit} rows="5"
          aria-describedby="feedback-count" oninput={() => { success = false; error = '' }}></textarea>
      </label>
      <span id="feedback-count" class="counter">{message.length.toLocaleString()} / {feedbackMessageLimit.toLocaleString()}</span>
    </fieldset>
    <div class="controls">
      <div class="messages">
        <p class="error" role="alert">{error}</p>
        <p role="status">{pending ? 'Sending feedback…' : success ? 'Feedback sent. Thank you!' : ''}</p>
        {#if remaining}<p>Send again in {remaining}s.</p>{/if}
      </div>
      <button class="action" disabled={pending || remaining > 0 || !message.trim()}>Send Feedback</button>
    </div>
  </form>
</dialog>

<style>
  .launcher { position:fixed; z-index:10; right:max(8px, env(safe-area-inset-right)); bottom:max(8px, env(safe-area-inset-bottom)); }
  .launcher button { display:grid; place-items:center; width:44px; height:44px; border:1px solid #9576bc; border-radius:50%; background:#19182dcc; color:#cfb6ff; box-shadow:0 3px 12px #090815aa; }
  .launcher button:enabled { transform:none; }
  [role=tooltip] { visibility:hidden; position:absolute; right:0; bottom:calc(100% + 6px); white-space:nowrap; background:#19182d; border:1px solid #9576bc; border-radius:6px; padding:4px 8px; pointer-events:none; }
  .launcher button:is(:hover,:focus-visible) + span { visibility:visible; }
  @media (max-width:1110px) {
    :global(#app > main:not(.game-setup)) { margin-bottom:calc(52px + env(safe-area-inset-bottom)); }
    :global(#app > main.game-setup) { padding-bottom:calc(54px + env(safe-area-inset-bottom)); }
  }
  dialog { width:min(36rem, calc(100% - 2rem)); max-height:calc(100dvh - 2rem); padding:20px; border:1px solid #a38acb; border-radius:12px; background:#19182dcc; color:#effaf5; }
  dialog::backdrop { background:#0c0d1baf; }
  .heading, .controls { display:flex; align-items:center; justify-content:space-between; gap:8px; }
  .heading { border-bottom:1px solid #544669; }
  h2 { margin:0; font-family:Georgia,serif; }
  .close { min-width:44px; min-height:44px; font-size:1.5rem; }
  fieldset { display:grid; gap:10px; margin:12px 0 8px; padding:0; border:0; min-inline-size:0; }
  label { display:grid; gap:4px; }
  select, textarea { width:100%; min-height:44px; background:#242139cc; color:inherit; border:1px solid #9576bc; border-radius:6px; font:inherit; padding:8px; }
  textarea { resize:vertical; }
  .counter { justify-self:end; color:#bdb7d1; font-size:.875rem; }
  .controls { display:grid; grid-template-columns:minmax(0, 1fr) auto; }
  .messages { font-size:.875rem; line-height:1.35; block-size:2lh; overflow:auto; }
  .controls p { margin:0; }
  .controls button { margin-inline-start:auto; }
  @media (max-width:34rem) {
    .controls { grid-template-columns:1fr; }
  }
  .error { color:#ff998b; }
</style>
