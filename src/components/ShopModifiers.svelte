<script lang="ts">
  import PixelSprite from './PixelSprite.svelte'
  import type { Run } from '../engine/run'

  let { run }: { run: Run } = $props()
  const upcomingModifiers = $derived(run.stages[run.results.length]?.modifiers ?? [])
</script>

{#if upcomingModifiers.length}
  <div class="upcoming" role="group" aria-label="Next stage modifiers">
    {#each ['blessing', 'curse'] as kind}
      {#if upcomingModifiers.some(modifier => modifier.kind === kind)}
        <span class="modifier" class:blessing={kind === 'blessing'} class:curse={kind === 'curse'}>
          <PixelSprite path={'icons/' + kind + '.gif'} size="24px" />
          {kind === 'blessing' ? 'Blessing next stage' : 'Curse next stage'}
        </span>
      {/if}
    {/each}
  </div>
{/if}

<style>
  .upcoming { display:flex; flex-wrap:wrap; min-width:0; gap:6px 16px }
  .modifier { display:inline-flex; align-items:center; gap:6px; font:700 14px/1.5 Consolas,"Segoe UI",system-ui,sans-serif }
  .blessing { color:#9df2d0 }
  .curse { color:#ffafa1 }
</style>
