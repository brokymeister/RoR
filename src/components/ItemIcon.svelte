<script lang="ts">
  import PixelSprite from './PixelSprite.svelte'
  import type { Item } from '../data/items'

  let { item, size = 40 }: { item: Item; size?: number } = $props()
  const webpRelics = new Set(['Band-Aid', 'Pillow', 'Spare Parts', 'Catalogue'])
  let filename = $derived(item.name.toLowerCase().replace(/[’']/g, '').replaceAll(' ', '-'))
  let folder = $derived(item.kind === 'consumable' ? 'items' : 'relics')
  let extension = $derived(item.kind === 'relic' && webpRelics.has(item.name) ? '.webp' : '.png')
</script>

<PixelSprite path={folder + '/' + filename + extension} size={size + 'px'} />
