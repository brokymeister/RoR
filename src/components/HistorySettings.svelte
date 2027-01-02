<script lang="ts">
  import SettingRow from './SettingRow.svelte'
  import { createHistoryBackup, readHistoryBackup } from '../stores/historyBackup'
  import type { Entry } from '../stores/saves'

  let { history, replaceHistory, canImport }: {
    history: Entry[]
    replaceHistory: (entries: Entry[]) => void
    canImport: boolean
  } = $props()

  let picker: HTMLInputElement
  let pending = $state.raw<Entry[] | null>(null)
  let reading = $state(false)
  let status = $state('')
  const runs = (n: number) => n + (n === 1 ? ' run' : ' runs')

  function download() {
    try {
      const link = document.createElement('a')
      link.download = 'GG-history-' + new Date().toISOString().replaceAll(':', '-') + '.json'
      link.href = URL.createObjectURL(createHistoryBackup(history))
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      link.click()
      status = ''
    } catch {
      status = 'Could not export data. Check that the records are valid and under 10 MB.'
    }
  }

  async function preview() {
    const file = picker.files?.[0]
    picker.value = ''
    if (!file) return
    reading = true
    status = ''
    try {
      pending = await readHistoryBackup(file)
    } catch {
      status = 'Invalid file. Your data is unchanged.'
    } finally {
      reading = false
    }
  }

  function confirmChange() {
    if (!pending) return
    try {
      replaceHistory(pending)
      status = ''
    } catch {
      status = 'Data unchanged. Browser storage may be full or another tab may have changed your save.'
    }
    pending = null
  }
</script>

<div class="data-controls">
  <input hidden type="file" accept=".json,application/json" bind:this={picker} onchange={preview} />
  <SettingRow title="Export Data">
    <button class="data-transfer" disabled={!history.length} onclick={download}>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1v9m-4-4 4 4 4-4M1 10v4h14v-4" /></svg>
      Export
    </button>
  </SettingRow>
  {#if !pending}
    <SettingRow title="Import Data">
      <button class="data-transfer" disabled={!canImport || reading} onclick={() => picker.click()}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 10V1M4 5l4-4 4 4M1 10v4h14v-4" /></svg>
        {reading ? 'Checking…' : 'Import'}
      </button>
    </SettingRow>
    <SettingRow title="Delete All Data" divider danger>
      <button class="danger" disabled={!history.length || reading} onclick={() => { status = ''; pending = [] }}>Delete</button>
    </SettingRow>
  {/if}
  {#if !canImport}<p>Import requires writable browser storage.</p>{/if}
  {#if pending}
    <div class="confirmation">
      <p role="alert">
        {#if !pending.length}
          Delete all completed runs and their stats? Your active run and settings will be kept.
        {:else if history.length}
          Replace your current data ({runs(history.length)}) with {runs(pending.length)} from this backup?
          Export your current data first to keep a copy.
        {:else}
          Restore {runs(pending.length)} from this backup?
        {/if}
      </p>
      <div class="actions">
        <button class="standard-button" onclick={() => { pending = null; status = '' }}>Cancel</button>
        <button class="standard-button" class:danger={!pending.length || history.length > 0} onclick={confirmChange}>
          {pending.length ? history.length ? 'Replace data' : 'Restore data' : 'Delete all data'}
        </button>
      </div>
    </div>
  {/if}
  <div role="status">{status}</div>
</div>

<style>
  .data-controls > p,.confirmation,[role=status]:not(:empty) { margin-top:var(--setting-gap) }
  p { margin:0 }
  .actions { display:flex; gap:var(--setting-gap) 10px; flex-wrap:wrap }
  button { display:inline-flex; align-items:center; flex:none; gap:6px; padding:6px 12px; font-size:.9rem }
  svg { width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:1.5; stroke-linejoin:round }
  .data-transfer,.danger { border:1px solid; border-radius:4px }
  .data-transfer { color:#cfbfdc }
  .danger { color:#ff8989; border-color:#dc6469 }
  .confirmation { display:grid; gap:var(--setting-gap); padding:var(--setting-gap); background:#1b1b32cc; border:1px solid #544669; border-radius:8px }
  .confirmation p { color:#fff6df }
  [role=status] { color:#ffd276 }
</style>
