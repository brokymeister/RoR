<script lang="ts">
  import type { Item } from '../data/items'
  let { item, size = 40 }: { item: Item; size?: number } = $props()
  const designs: Record<string, string> = {
    'Mystery Box': 'M2 4h20v5H2ZM3 10h18v12H3Zm6 1v2h4v1h-2v3h2v-2h2v-4Zm2 7v2h2v-2Z',
    'Bounty Contract': 'M4 2h16v20l-4-2-4 2-4-2-4 2Zm8 3-2 4-4 1 3 3-1 4 4-2 4 2-1-4 3-3-4-1Z',
    'Golden Tooth': 'M4 3h5l3 2 3-2h5l2 5-4 13h-3l-3-9-3 9H6L2 8Z',
    'Golden Crown': 'M2 5l6 5 4-7 4 7 6-5-2 12H4Zm2 14h16v2H4Z',
    'Crown of Greed': 'M2 6l7 5 3-9 3 9 7-5-2 15H4Zm10 7-2 3 2 3 2-3Z',
    'Silver Trophy': 'M5 3h14v2h4v6l-6 4h-3v4h4v3H6v-3h4v-4H7l-6-4V5h4Zm0 4H3v3l4 2zm14 0-2 5 4-2V7Z',
    'Black Heart': 'M2 6l4-3h3l3 4 3-4h3l4 3v6L12 22 2 12Z',
    'Scholar’s Lens': 'M2 5l4-4h7l4 4v7l-1 2 7 6-3 3-7-7H6l-4-4Zm3 1v5l2 2h5l2-2V6l-2-2H7Z',
    'Snowball': 'M2 8l6-6h8l6 6v8l-6 6H8l-6-6Z',
    'Excalibur': 'M20 1h3v5L11 17l3 3-2 2-4-4-5 5-2-2 5-5-4-4 2-2 3 3Z',
    'Hunting Bow': 'M2 2h10l6 4 4 6v10Zm6 3 11 11-2-7-5-4ZM2 20 18 4l2 2L4 22Z',
    'King’s Scepter': 'M14 2h6l3 4-3 6h-5L5 23l-3-3L12 9V5Z',
    'Devil’s Horn': 'M4 2l4 8 5 3 8 2-3 7-9-2-6-7Z',
    'Evil Tome': 'M3 2h17v16H6v2h14v2H3Zm8 5v3H8v2h3v3h2v-3h3v-2h-3V7Z',
    'Backpack': 'M8 1h8v4h3v4h2v13H3V9h2V5h3Zm2 2v2h4V3Zm-4 9v2h12v-2Z',
    'Lucky Clover': 'M8 3h4v6h2V3h5v6h-4v2h6v6h-6v-4h-2l-5 9H5l6-10H9v5H3v-6h6V9H5V3Z',
    'Broken Compass': 'M7 2h10l5 5v10l-5 5H7l-5-5V7Zm11 4-8 4-4 8 8-4Z',
    'Holy Water': 'M9 2h6v3h-1v4l6 5v6l-2 2H6l-2-2v-6l6-5V5H9Z',
    'Holy Chalice': 'M4 3h16v7l-6 5v4h5v3H5v-3h5v-4l-6-5Z',
    'Transmutation Stone': 'M3 8l6-6h6l6 6v9l-6 5H9l-6-5Z',
    'Wildcard': 'M6 1h14v19H6Zm7 4-4 5 4 5 4-5ZM2 5h2v17h12v1H2Z',
    'Retry Ticket': 'M1 5h22v5h-3v4h3v5H1v-5h3v-4H1zm13 2v3h2V7zm0 6v4h2v-4Z'
  }
  const feather = 'M3 22 17 6 5 16V9l8-7h9l-1 8-7 1 5 1-5 4H9l-4 7Z'
  const scroll = 'M2 3h18v4h-2v12l-3 3H2v-5h3V7H2zm6 6v2h7V9zm0 4v2h5v-2Z'
  const dice = 'M3 3h18v18H3Zm3 3v3h3V6zm5 5v3h3v-3zm5 5v3h3v-3Z'
  const bag = 'M7 3h10l-3 5 6 6v6l-3 2H7l-3-2v-6l6-6Z'
  let path = $derived(designs[item.name] ?? (item.name.endsWith('Feather') ? feather :
    /Scroll|Contract/.test(item.name) ? scroll : item.name.endsWith('Dice') ? dice : bag))
  let color = $derived(item.name === 'Primary Scroll' ? '#ffd17c' :
    item.name === 'Unstable Scroll' ? '#ca9bff' :
    /Devil|Black|Evil|Phoenix/.test(item.name) ? '#ff8c86' :
    /Silver|Snow|Angel|Holy/.test(item.name) ? '#a5eaff' :
    item.kind === 'relic' || item.name.startsWith('Golden') ? '#ffd17c' : '#92ecc7')
</script>

<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill-rule="evenodd">
  <path d={path} transform="translate(0 1)" fill="#714268"/>
  <path d={path} fill={color}/>
  <path d="M4 0v3H1v1h3v3h1V4h3V3H5V0Z" fill="#fffae4"/>
</svg>

<style>
  svg { vertical-align:middle; filter:drop-shadow(0 4px 5px #070a1c80); justify-self:center }
</style>
