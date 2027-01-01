<script lang="ts">
  import { onMount } from 'svelte'
  import paths from 'virtual:public-game-assets'
  import { assetUrl } from '../assetUrl'

  const backgrounds = paths.filter(path => path.startsWith('/assets/menu/'))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    .map(assetUrl)
  let layers = $state<string[]>([])

  onMount(() => {
    let stopped = false
    let timer: number
    let index = 0

    async function advance() {
      // Decode the next image during the current slide's fade and hold.
      const next = new Image()
      next.src = backgrounds[index]
      const ready = next.decode().then(() => true, () => false)
      if (layers.length) await new Promise<void>(resolve => {
        timer = window.setTimeout(resolve, 6000)
      })
      const loaded = await ready
      if (stopped) return
      if (loaded) {
        layers = [...layers.slice(-1), backgrounds[index]]
        index++
      } else {
        backgrounds.splice(index, 1)
      }
      if (!backgrounds.length || (backgrounds.length === 1 && layers.length)) return
      index %= backgrounds.length
      void advance()
    }

    if (backgrounds.length) void advance()
    return () => {
      stopped = true
      window.clearTimeout(timer)
    }
  })
</script>

{#each layers as src (src)}
  <img {src} alt="" draggable="false" />
{/each}

<style>
  img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; animation:fade-in 1s linear }
  @keyframes fade-in { from { opacity:0 } to { opacity:1 } }
</style>
