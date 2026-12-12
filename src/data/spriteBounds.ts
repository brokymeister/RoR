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
