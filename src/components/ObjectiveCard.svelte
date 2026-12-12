<script lang="ts">
  import type { Objective } from '../types/run'
  import { points } from '../engine/run'
  import type { Wallet } from '../engine/shop'
  let { wallet, objective, mark = $bindable() }: {
    wallet: Wallet
    objective: Objective
    mark: boolean | undefined
  } = $props()
</script>

<article class:passed={mark === true} class:failed={mark === false}>
  <small>{objective.category} · {objective.difficulty} · {points(objective, wallet)} pts{objective.boost ? ' · ' + objective.boost : ''}</small>
  {objective.description}
  <div role="group" aria-label={objective.description}>
    <button aria-pressed={mark === true} onclick={() => mark = true}>✓ Completed</button>
    <button aria-pressed={mark === false} onclick={() => mark = false}>✕ Failed</button>
  </div>
</article>

<style>
  article.passed { border-left-color:#78e4ba; background:linear-gradient(105deg,#193637,#19182d) }
  article.failed { border-left-color:#ff998b; background:linear-gradient(105deg,#412433,#19182d) }
  div { flex-wrap:wrap; display:flex; gap:8px; margin-top:10px }
  button { border:1px solid #716a87; font-size:14px; padding:7px 12px; border-radius:6px }
  [aria-pressed=true] { background:#78e4ba; color:#14222a; font-weight:bold }
  button:last-child[aria-pressed=true] { background:#ff998b }
</style>
