<script lang="ts">
  import { assetUrl } from '../assetUrl'
  let { bright, stage, tint, background }: { bright: boolean; stage: boolean; tint?: string; background?: string } = $props()
  // Fixed scenery keeps the sky stable across navigation and independent of game rolls.
  const stars = Array.from({ length: 105 }, (_, i) => ({
    x: (i * 179 + 23) % 480, y: (i * i * 13 + 29 * i + 7) % 142
  }))

  async function showBackground(event: Event) {
    const image = event.currentTarget
    if (!(image instanceof HTMLImageElement)) return
    try {
      await image.decode()
    } catch {
      return
    }
    if (!image.isConnected) return
    image.classList.add('loaded')
  }
</script>

<div class:bright class:stageBackground={stage} style:--tint={tint ?? '#8360be'} aria-hidden="true">
  <svg viewBox="0 0 480 270" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges">
    <defs>
      <linearGradient id="sky" x2="0" y2="1">
        <stop stop-color="#0c102d"/><stop offset=".38" stop-color="#513d87"/>
        <stop offset=".6" stop-color="#dc7899"/><stop offset=".8" stop-color="#ffb675"/>
      </linearGradient>
      <radialGradient id="halo">
        <stop stop-color="#fff4bc" stop-opacity=".78"/><stop offset="1" stop-color="#ef947d" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="gate" x2="0" y2="1">
        <stop stop-color="#573fa4"/><stop offset=".52" stop-color="#bf7bec"/><stop offset="1" stop-color="#ffebaa"/>
      </linearGradient>
      <path id="fir" d="M0 0h2v4h2v5h2v3H4v2h3v4h3v3H6v2h4v4h3v3H3v6h-5v-6h-10v-3h3v-4h4v-2h-4v-3h3v-4h3v-2h-2V9h2V4h2Z"/>
      <g id="torch">
        <path fill="#17132c" d="M-3 0h6v-12h3v-3H-6v3h3z"/>
        <circle cy="-20" r="19" fill="url(#halo)"/>
        <path fill="#ff8c42" d="M-4-15v-7h2v-4h2v-5h2v9h2v7Z"/>
        <path fill="#fff6a0" d="M-2-15v-5h2v-3h1v5h1v3Z"/>
      </g>
    </defs>
    <path fill="url(#sky)" d="M0 0h480v270H0z"/>
    {#each stars as star, i}
      <g transform={'translate(' + star.x + ' ' + star.y + ')'} fill="#fff4dc" opacity={0.35 + i % 5 * 0.14}>
        <path d={i % 9 ? 'M0 0h1v1H0z' : 'M0-2h1v2h2v1H1v2H0V1h-2V0h2z'}/>
      </g>
    {/each}
    <circle cx="348" cy="93" r="103" fill="url(#halo)"/>
    <circle cx="348" cy="93" r="46" fill="#ffe2ae" opacity=".14"/>
    <circle cx="348" cy="93" r="40" fill="#ffe5b1"/>
    <path fill="#e897a3" opacity=".66" d="M225 93h22v-4h17v-4h31v4h9v4h22v3H225zM368 78h18v-4h9v-5h32v5h13v4h20v3h-92zM353 108h50v-3h44v7h-94z"/>
    <path fill="#734779" d="M0 148 47 93l35 35 41-20 69 40 64-48 36 43 41-22 38 35 42-53 18 12 49-41v196H0Z"/>
    <path fill="#473567" d="M0 127 46 99l39 49 53-13 82 39 58-41 18 12 27 22 57 3 57-46 19 11 24-16v151H0Z"/>
    <path fill="#2b2450" d="M0 157 63 132l93 27 57 34 40-20 53 14 77-4 97-45v132H0Z"/>
    {#each Array(55) as _, i}
      <use href="#fir" fill="#211d40" transform={'translate(' + i * 9 + ' ' + (163 + i * 13 % 20) + ') scale(' + (.5 + i % 4 * .18) + ')'}/>
    {/each}
    <path fill="#18162e" d="M0 182h167v8h48v9h47v-8h28v-9h15v-6h86v6h13v9h31v-6h45v85H0Z"/>
    <path fill="#aa78a1" d="M305 176h86v3h-86zM290 182h112v2H290z"/>
    <g transform="translate(348 176)">
      <path fill="#231e42" stroke="#ffd39f" stroke-width="1" d="M-29 0v-49h5v-10h7v-6h9v-5H8v5h9v6h7v10h5V0Z"/>
      <path fill="url(#gate)" stroke="#efbafc" stroke-width="2" d="M-19 0v-45h4v-8h6v-5H9v5h6v8h4V0Z"/>
      <path fill="#fff1c6" d="M0-44 2-33 9-31 2-29 0-18-2-29-9-31-2-33Z"/>
      <path fill="#ffda8d" d="M0-79 6-70 0-61-6-70Z"/>
      {#each [-1,1] as side}
        <g transform={'scale(' + side + ' 1)'}>
          <path fill="#463560" d="M21 0v-45h10V0zM19-44v-6h14v6zM19 0v-7h14v7z"/>
          <path fill="#ac7397" d="M21-41h2v32h-2zM19-50h14v2H19zM19-7h14v2H19z"/>
          <use href="#torch" x="42" y="7"/>
        </g>
      {/each}
    </g>
    {#each Array(13) as _, i}
      <rect x={328-i*5} y={176+i*4+i*i*.3} width={40+i*10} height={2+i*.23} fill="#f4b5c0" opacity={.88-i*.063}/>
    {/each}
    {#each [5,35,68,110,157,198,230,256,426,448,468,480] as x, i}
      <use href="#fir" fill="#0d1024" transform={'translate(' + x + ' ' + (195 - Math.abs(335-x)*.36 - (i%3)*14) + ') scale(' + (1.3 + Math.abs(335-x)*.015) + ')'}/>
    {/each}
    <path fill="#0c0e21" d="M0 195h137v9h85v9h57v12h26v16h-27v15h-35v14H0ZM480 194h-44v16h-36v16h-13v10h28v17h34v17h31Z"/>
  </svg>
  {#if background}
    {#key background}
      <img src={assetUrl(background)} alt="" draggable="false" decoding="async" onload={showBackground} />
    {/key}
  {/if}
</div>

<style>
  div { position:fixed; inset:0; overflow:clip; pointer-events:none; z-index:-1; background:#0c0d1b }
  svg { display:block; width:100%; height:100%; opacity:.16; transition:opacity .45s }
  img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:center; opacity:0 }
  img[src*='/assets/games/dungeons&degenerategamblers/'] { scale:1.14 }
  img:global(.loaded) { opacity:.24; animation:background-reveal var(--game-reveal-duration) ease-out }
  div:has(img:global(.loaded)) svg { opacity:0; transition-duration:var(--game-reveal-duration); transition-timing-function:ease-out }
  @keyframes background-reveal { from { opacity:0 } to { opacity:.24 } }
  div::after { content:''; position:absolute; inset:0; background:radial-gradient(ellipse at 75% 0%,color-mix(in srgb,var(--tint) var(--tint-strength, 22%),transparent),transparent 65%),linear-gradient(#0c0d1b33,#0c0d1bcc) }
  .stageBackground { --tint-strength:12% }
  .bright svg { opacity:1 }
  .bright::after { background:linear-gradient(90deg,#090c20ed 0%,#11142aba 34%,transparent 67%) }
  @media(max-aspect-ratio: 6/5) {
    .bright svg { position:absolute; width:max(180vw,116vh); left:50%; transform:translateX(-72.5%); height:65%; mask-image:linear-gradient(black 60%,transparent) }
    .bright::after { background:linear-gradient(transparent 12%,#0c0d1b 62%) }
  }
  @media(min-aspect-ratio: 21/9) { .bright svg { height:135%; position:absolute; top:-15% } }
</style>
