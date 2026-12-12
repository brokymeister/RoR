<script lang="ts">
  import PixelSprite from './PixelSprite.svelte'
  import type { Item } from '../data/items'

  let { item, size = 40 }: { item: Item; size?: number } = $props()
  let filename = $derived(item.name.toLowerCase().replace(/[’']/g, '').replaceAll(' ', '-'))
  let folder = $derived(item.kind === 'consumable' || item.name === 'Snowball' ? 'items' : 'relics')
</script>

<PixelSprite path={folder + '/' + filename + '.png'} size={size + 'px'} />
