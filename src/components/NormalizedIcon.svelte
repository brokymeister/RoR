<script lang="ts">
  import { assetUrl } from '../assetUrl'
  import { characterArtworkStyle, objectiveAnimationTransform } from '../data/spriteBounds'

  let { src, title, compact = false, animationTransform, matchHeight = false }: {
    src: string; title?: string; compact?: boolean; animationTransform?: string; matchHeight?: boolean
  } = $props()
  let canvas = $state<HTMLCanvasElement>()
  let normalized = $state(false)
  let artworkRatio = $state(1)
  const transform = $derived(animationTransform ?? objectiveAnimationTransform(src))
  const artworkStyle = $derived(characterArtworkStyle(src))

  function trim(image: HTMLImageElement) {
    if (!canvas) return
    const sample = document.createElement('canvas')
    const scale = Math.min(1, 256 / Math.max(image.naturalWidth, image.naturalHeight))
    const width = sample.width = Math.max(1, Math.round(image.naturalWidth * scale))
    const height = sample.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = sample.getContext('2d', { willReadFrequently: true })
    const output = canvas.getContext('2d')
    if (!context || !output) return

    context.drawImage(image, 0, 0, width, height)
    let pixels: Uint8ClampedArray
    try {
      pixels = context.getImageData(0, 0, width, height).data
    } catch {
      return
    }

    let left = width, right = -1, top = height, bottom = -1
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (pixels[(y * width + x) * 4 + 3] < 24) continue
        left = Math.min(left, x)
        right = Math.max(right, x)
        top = Math.min(top, y)
        bottom = Math.max(bottom, y)
      }
    }
    if (right < left || bottom < top) return

    const sourceX = left * image.naturalWidth / width
    const sourceY = top * image.naturalHeight / height
    const sourceWidth = (right - left + 1) * image.naturalWidth / width
    const sourceHeight = (bottom - top + 1) * image.naturalHeight / height
    canvas.width = right - left + 1
    canvas.height = bottom - top + 1
    output.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, canvas.width, canvas.height)
    if (matchHeight) artworkRatio = canvas.width / canvas.height
    normalized = true
  }
</script>

<span class="icon" class:compact class:animated={!!transform} class:match-height={matchHeight}
  style:--character-scale={artworkStyle?.scale} style:--character-offset-x={artworkStyle?.offsetX}
  style:--artwork-ratio={matchHeight ? artworkRatio : undefined} {title}>
  {#if transform}
    <img src={assetUrl(src)} alt="" draggable="false" style:transform />
  {:else}
    <img src={assetUrl(src)} alt="" draggable="false" hidden={normalized} onload={event => {
      if (event.currentTarget instanceof HTMLImageElement) trim(event.currentTarget)
    }} />
    <canvas bind:this={canvas} hidden={!normalized}></canvas>
  {/if}
</span>

<style>
  .icon {
    --icon-size: var(--normalized-icon-size, clamp(52px, 10vw, 84px));
    display:grid;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
    place-items:center;
    width:var(--icon-size);
    height:var(--icon-size);
  }
  img, canvas { width:100%; height:100%; object-fit:contain; min-width:0; min-height:0 }
  canvas { scale:var(--character-scale, 1); translate:var(--character-offset-x, 0) }
  .match-height {
    height:var(--normalized-icon-height, var(--icon-size));
    width:calc(var(--normalized-icon-height, var(--icon-size)) * var(--artwork-ratio));
  }
  .compact img,.compact canvas { width:90%; height:90% }
  .animated { overflow:hidden }
  .animated img { image-rendering:pixelated }
</style>
