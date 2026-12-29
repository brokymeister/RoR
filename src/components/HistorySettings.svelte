<script lang="ts">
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
      link.download = 'RoR-history-' + new Date().toISOString().replaceAll(':', '-') + '.json'
      link.href = URL.createObjectURL(createHistoryBackup(history))
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      link.click()
      status = 'Download requested for ' + runs(history.length) + '.'
    } catch {
      status = 'Could not export data. Check that the records are valid and under 10 MB.'
    }
  }

  async function preview() {
    const file = picker.files?.[0]
    picker.value = ''
    if (!file) return
    reading = true
    status = 'Checking backup…'
    try {
      pending = await readHistoryBackup(file)
      status = ''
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
      status = pending.length ? 'Restored ' + runs(pending.length) + ' and updated stats.' : 'Run data deleted.'
    } catch {
      status = 'Data unchanged. Browser storage may be full or another tab may have changed your save.'
    }
    pending = null
  }
</script>

<div class="data-controls">
  <input hidden type="file" accept=".json,application/json" bind:this={picker} onchange={preview} />
  <div class="actions">
    <button disabled={!history.length} onclick={download}>Export data</button>
    {#if !pending}
      <button disabled={!canImport || reading} onclick={() => picker.click()}>Import data</button>
      <button class="danger" disabled={!history.length || reading} onclick={() => { status = ''; pending = [] }}>Delete all data</button>
    {/if}
  </div>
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
        <button onclick={() => { pending = null; status = '' }}>Cancel</button>
        <button class:danger={!pending.length || history.length > 0} onclick={confirmChange}>
          {pending.length ? history.length ? 'Replace data' : 'Restore data' : 'Delete all data'}
        </button>
      </div>
    </div>
  {/if}
  <div role="status">{status}</div>
</div>

<style>
  .data-controls { display:grid; gap:10px }
  p { margin:0 }
  .actions { display:flex; gap:10px; flex-wrap:wrap }
  button { padding:12px 16px; border:1px solid #82689f; border-radius:8px; background:#29213dcc; font-weight:650 }
  .danger { color:#ffb5a9; border-color:#925766 }
  .confirmation { display:grid; gap:12px; padding:16px; background:#1b1b32cc; border:1px solid #544669; border-radius:8px }
  .confirmation p { color:#fff6df }
  [role=status] { color:#ffd276 }
</style>
