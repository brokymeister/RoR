<script lang="ts">
  let { src, title, compact = false }: { src: string; title?: string; compact?: boolean } = $props()
  let image: HTMLImageElement
  let canvas: HTMLCanvasElement
  let normalized = $state(false)

  function trim(image: HTMLImageElement) {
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
    normalized = true
  }
</script>

<span class="icon" class:compact {title}>
  <img bind:this={image} {src} alt="" hidden={normalized} onload={() => trim(image)} />
  <canvas bind:this={canvas} hidden={!normalized}></canvas>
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
  .compact img,.compact canvas { width:90%; height:90% }
</style>
