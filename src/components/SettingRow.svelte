<script lang="ts">
  import type { Snippet } from 'svelte'
  let { title, divider = false, danger = false, children }: {
    title: string
    divider?: boolean
    danger?: boolean
    children: Snippet
  } = $props()
</script>

<div class="row" class:divider>
  <strong class:danger>{title}</strong>
  {@render children()}
</div>

<style>
  .row { display:flex; align-items:center; justify-content:space-between; gap:16px; margin-top:var(--setting-gap) }
  .divider { border-top:1px solid #493e61; padding-top:var(--setting-gap) }
  strong { font-size:1.08rem }
  .danger { color:#ff8989 }
  @media(max-width:480px) {
    .row { gap:10px; font-size:.88rem }
    strong { font-size:1rem }
  }
</style>
