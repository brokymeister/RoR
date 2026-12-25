<script lang="ts">
  import PixelSprite from './PixelSprite.svelte'
  import { itemSprite } from '../data/runArtwork'
  import type { Item } from '../data/items'

  let { item, size = 40 }: { item: Item; size?: number } = $props()
</script>

<PixelSprite path={itemSprite(item)} size={size + 'px'} />
