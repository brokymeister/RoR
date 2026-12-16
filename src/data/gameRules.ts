import minecraftDesign from '../../game-design/MINECRAFT.md?raw'

const minecraftRules = minecraftDesign
  .split(/^Primary Objectives:/m, 1)[0]
  ?.match(/^Game Rules:([\s\S]*)/m)?.[1].trim()

export const gameRules: Partial<Record<string, string>> = {
  minecraft: minecraftRules,
}
