<script lang="ts">
  let { label, all, options, wide = false, selected = $bindable() }: {
    wide?: boolean
    label: string
    all: string
    options: { id: string; name: string }[]
    selected: string[]
  } = $props()

  let root: HTMLDivElement
  let trigger: HTMLButtonElement
  let open = $state(false)
  let caption = $derived(selected.length === 0 ? all : selected.length === 1
    ? options.find(option => option.id === selected[0])?.name
    : label + ' (' + selected.length + ')')

  function toggle(id: string, input: HTMLInputElement) {
    const next = input.checked ? [...selected, id] : selected.filter(value => value !== id)
    if (next.length === options.length) {
      // The browser checked this input, but its rendered state stays false across the reset.
      input.checked = false
      selected = []
    } else {
      selected = next
    }
  }

  function dismiss(event: Event) {
    if (open && !event.composedPath().includes(root)) open = false
  }

  function escape(event: KeyboardEvent) {
    if (open && event.key === 'Escape') {
      open = false
      trigger.focus()
    }
  }
</script>

<svelte:window onpointerdown={dismiss} onfocusin={dismiss} onkeydown={escape} />

<div class="filter" class:wide bind:this={root}>
  <button bind:this={trigger} aria-expanded={open} aria-label={label + ': ' + caption}
    onclick={() => open = !open}>
    <span>{caption}</span>
  </button>
  {#if open}
    <div class="options" role="group" aria-label={label}>
      <label>
        <input type="checkbox" checked={!selected.length} disabled={!selected.length} onchange={() => selected = []} />
        {all}
      </label>
      {#each options as option (option.id)}
        <label>
          <input type="checkbox" checked={selected.includes(option.id)} onchange={event => toggle(option.id, event.currentTarget)} />
          {option.name}
        </label>
      {/each}
    </div>
  {/if}
</div>

<style>
  .filter { position:relative; flex:0 1 144px; min-width:0; font-size:.84rem }
  .filter.wide { flex-basis:248px }
  .filter > button { display:flex; align-items:center; justify-content:space-between; gap:8px; width:100%; height:100%;
    padding:4px 12px; background:#29213d; border:1px solid #54446b; border-radius:0; text-transform:none }
  button:enabled:hover,button[aria-expanded=true] { transform:none; border-color:#bc99eb }
  .filter > button::after { content:''; border:4px solid transparent; border-bottom:0; border-top-color:currentColor }
  button[aria-expanded=true]::after { transform:rotate(180deg) }
  span { overflow:hidden; white-space:nowrap; text-overflow:ellipsis }
  .options { position:absolute; inset:100% 0 auto; z-index:5; max-height:min(45dvh,320px); overflow:auto;
    text-align:left; background:#241d36; border:1px solid #76628d; box-shadow:0 8px 22px #08051788 }
  label { display:flex; align-items:center; gap:9px; padding:4px 10px; cursor:pointer }
  label:hover,label:focus-within { background:#413356 }
  input { flex:none; margin:0; accent-color:#ffd276 }
</style>
