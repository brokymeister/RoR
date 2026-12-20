// Artwork bounds normalized to a 1254px square, in [left, top, width, height] order.
// Relic bounds follow the visible artwork within the supplied opaque backgrounds.
// Some relic bounds are adjusted to center the main shape and balance its apparent size.
export const spriteBounds: Partial<Record<string, [number, number, number, number]>> = {
  'icons/blessing.png': [242, 289, 770, 698],
  'icons/chest.png': [272, 317, 702, 627],
  'icons/curse.png': [247, 254, 759, 758],
  'icons/retry-token.png': [266, 253, 721, 745],
  'items/bounty-contract.png': [157, 98, 940, 1038],
  'items/broken-compass.png': [137, 98, 960, 1058],
  'items/devils-contract.png': [118, 98, 980, 1038],
  'items/dice.png': [98, 118, 1058, 1038],
  'items/golden-dice.png': [98, 118, 1058, 1038],
  'items/holy-chalice.png': [196, 78, 862, 1097],
  'items/holy-water.png': [314, 248, 647, 759],
  'items/lucky-clover.png': [118, 98, 999, 1038],
  'items/mystery-box.png': [78, 157, 1058, 940],
  'items/primary-scroll.png': [118, 98, 1019, 1038],
  'items/retry-ticket.png': [247, 378, 763, 557],
  'items/secondary-scroll.png': [118, 98, 1019, 1038],
  'items/transmutation-stone.png': [176, 118, 901, 1019],
  'items/unstable-scroll.png': [118, 118, 1019, 1019],
  'items/wildcard.png': [347, 327, 555, 599],
  'relics/1-up-mushroom.png': [188, 255, 882, 837],
  'relics/angels-feather.png': [251, 197, 851, 864],
  'relics/black-belt.png': [139, 246, 958, 802],
  'relics/blessed-pendant.png': [246, 130, 748, 999],
  'relics/blood-money.png': [188, 166, 873, 954],
  'relics/checkered-flag.png': [99, 161, 1008, 887],
  'relics/eraser.png': [155, 285, 890, 695],
  'relics/flawless-diamond.png': [202, 262, 882, 766],
  'relics/loyalty-card.png': [232, 319, 884, 655],
  'relics/money-tree.png': [134, 184, 990, 936],
  'relics/monkeys-paw.png': [170, 161, 896, 932],
  'relics/necronomicon.png': [130, 157, 963, 972],
  'relics/remote-control.png': [251, 148, 811, 949],
  'relics/snowball.png': [157, 296, 1021, 672],
  'relics/stopwatch.png': [197, 108, 806, 1048],
  'relics/textbook.png': [130, 179, 958, 896],
  'relics/training-wheels.png': [181, 193, 940, 932],
  'relics/utility-belt.png': [160, 380, 930, 576],
  'relics/yoga-mat.png': [160, 270, 978, 686],
}

export const spriteExportSize = 1254

// Visible bounds across all frames of each 180 × 180 Tiny Rogues GIF.
const tinyRoguesCharacterBounds: Partial<Record<string, [number, number, number, number]>> = {
  Alchemist: [52, 32, 84, 120],
  Bandit: [48, 24, 84, 136],
  Barbarian: [48, 24, 76, 140],
  Bard: [40, 32, 96, 124],
  Chaos: [30, 18, 120, 144],
  Cleric: [58, 42, 68, 112],
  Cyborg: [52, 16, 76, 148],
  Dancer: [44, 26, 92, 128],
  'Demon Hunter': [42, 20, 96, 144],
  Deprived: [48, 30, 84, 120],
  Doppelganger: [58, 27, 68, 124],
  Dragoon: [36, 11, 100, 168],
  Druid: [35, 14, 108, 148],
  Esper: [47, 46, 72, 88],
  Gunslinger: [55, 15, 80, 140],
  Jester: [38, 26, 112, 132],
  Knight: [40, 16, 100, 148],
  Monk: [22, 28, 100, 124],
  Mystic: [54, 30, 72, 120],
  Necromancer: [42, 31, 124, 124],
  Ninja: [58, 28, 60, 124],
  Paladin: [35, 4, 116, 160],
  Pirate: [48, 10, 92, 160],
  Pyromancer: [40, 28, 88, 120],
  Ranger: [39, 15, 88, 144],
  Samurai: [38, 22, 88, 136],
  Soldier: [54, 24, 92, 132],
  Sorcerer: [34, 42, 108, 124],
  'Super Hero': [42, 30, 88, 120],
  'The Hero': [55, 34, 68, 116],
  Thief: [44, 26, 76, 128],
  Wanderer: [37, 18, 92, 136],
  Warrior: [52, 28, 92, 140],
  Wizard: [45, 13, 96, 140],
}

export function tinyRoguesSpriteTransform(character: string) {
  const bounds = tinyRoguesCharacterBounds[character]
  return bounds ? fitAnimation(bounds, 180, 180, true) : 'scaleX(-1)'
}

function fitAnimation([left, top, width, height]: [number, number, number, number],
  sourceWidth: number, sourceHeight: number, mirror = false) {
  const direction = mirror ? -1 : 1
  const span = Math.max(width, height)
  const scale = Math.max(sourceWidth, sourceHeight) / span
  const x = (sourceWidth / 2 - left - width / 2) / span * 100 * direction
  const y = (sourceHeight / 2 - top - height / 2) / span * 100
  return `translate(${x}%, ${y}%) scale(${direction * scale}, ${scale})`
}

// Measured across all frames so the artwork stays centered without clipping.
const objectiveAnimations: Partial<Record<string, string>> = {
  '/assets/games/tinyrogues/objectives/b3.gif': fitAnimation([40, 24, 84, 136], 180, 180, true),
  '/assets/games/tinyrogues/objectives/c4.gif': fitAnimation([11, 6, 78, 88], 100, 100),
  '/assets/games/tinyrogues/objectives/h2.gif': fitAnimation([6, 6, 88, 88], 100, 100),
  '/assets/games/tinyrogues/objectives/n1.gif': fitAnimation([6, 11, 94, 72], 100, 94),
}

export function objectiveAnimationTransform(src: string) {
  // Keep new objective GIFs animated instead of flattening them onto a canvas.
  return objectiveAnimations[src] ?? (/\/objectives\/[^/]+\.gif$/i.test(src) ? 'none' : undefined)
}

// Adjust character artwork after trimming transparent padding.
const characterArtworkStyles: Partial<Record<string, { scale: number; offsetX: string }>> = {
  '/assets/games/slaythespire/characters/Ironclad.webp': { scale: 1.37, offsetX: '-8%' },
  '/assets/games/slaythespire/characters/Watcher.webp': { scale: 1.25, offsetX: '-25%' },
}

export function characterArtworkStyle(src: string) {
  return characterArtworkStyles[src]
}
