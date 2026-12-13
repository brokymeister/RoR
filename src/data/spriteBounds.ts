// These square exports have different transparent margins from the 64px sprites.
// Bounds are [left, top, width, height] in source pixels. Ignore faint pixels
// and trim the outer 1% of opaque pixel counts per edge to fit the main artwork.
export const spriteBounds: Partial<Record<string, [number, number, number, number]>> = {
  'icons/blessing.png': [242, 289, 770, 698],
  'icons/chest.png': [272, 317, 702, 627],
  'icons/curse.png': [247, 254, 759, 758],
  'icons/retry-token.png': [266, 253, 721, 745],
  'items/holy-water.png': [315, 249, 645, 757],
  'items/retry-ticket.png': [248, 379, 762, 555],
  'items/snowball.png': [272, 356, 693, 561],
  'items/wildcard.png': [348, 328, 553, 597],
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
  return objectiveAnimations[src]
}
