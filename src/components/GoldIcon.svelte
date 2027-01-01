<script lang="ts">
  import PixelSprite from './PixelSprite.svelte'

  let { size }: { size?: number } = $props()
</script>

<PixelSprite path="icons/gold.webp" size={size ? size + 'px' : undefined} alt="gold" />
