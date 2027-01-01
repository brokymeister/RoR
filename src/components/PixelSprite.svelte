<script lang="ts">
  import { assetUrl } from '../assetUrl'
  import { spriteBounds, spriteExportSize } from '../data/spriteBounds'

  let { path, size = '1em', alt = '' }: { path: string; size?: string; alt?: string } = $props()

  function fitArtwork([left, top, width, height]: NonNullable<(typeof spriteBounds)[string]>) {
    // Match the existing sprites, whose artwork fits inside 56 of the 64 pixels.
    const scale = (56 / 64) * spriteExportSize / Math.max(width, height)
    const x = (0.5 - (left + width / 2) / spriteExportSize) * scale * 100
    const y = (0.5 - (top + height / 2) / spriteExportSize) * scale * 100
    return `translate(${x}%, ${y}%) scale(${scale})`
  }

  let bounds = $derived(spriteBounds[path])
</script>

<span class="sprite" style:width={size} style:height={size}>
  <img src={assetUrl('/assets/' + path)} {alt} draggable="false" class:pixelated={!!bounds} style:transform={bounds && fitArtwork(bounds)} />
</span>

<style>
  .sprite {
    display: inline-block;
    overflow: hidden;
    vertical-align: middle;
    justify-self: center;
  }

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .pixelated {
    image-rendering: pixelated;
  }
</style>
