<script lang="ts">
  import GoldIcon from './GoldIcon.svelte'

  let { description }: { description: string } = $props()
</script>

{#each description.split('🪙') as segment, index}{#if index > 0}<GoldIcon />{/if}{segment}{/each}
