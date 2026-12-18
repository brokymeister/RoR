import minecraftDesign from '../../game-design/MINECRAFT.md?raw'
import stardewValleyDesign from '../../game-design/STARDEWVALLEY.md?raw'
import terrariaDesign from '../../game-design/TERRARIA.md?raw'
import type { Game } from '../types/run'

function extractRules(design: string) {
  return design
    .split(/^Primary Objectives:/m, 1)[0]
    ?.match(/^Game Rules:([\s\S]*)/m)?.[1].trim()
}

const gameRules: Partial<Record<string, string>> = {
  minecraft: extractRules(minecraftDesign),
  'stardew-valley': extractRules(stardewValleyDesign),
  terraria: extractRules(terrariaDesign),
}

export function rulesForGame(game: Game) {
  return gameRules[game.id]
}
