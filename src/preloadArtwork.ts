import { assetUrl } from './assetUrl'
import { difficultyIcon, gameAssets, gameIcon, primaryArtworkFor, primaryRequirementArtwork } from './data/gameAssets'
import type { Stage } from './types/run'

export function createArtworkPreloader() {
  // Retain only the current stage and one stage ahead, including across shop visits.
  const images = new Map<string, HTMLImageElement>()
  return (stages: Stage[], cycles: Record<string, number>) => {
    const wanted = new Set<string>()
    const nextSequence = new Map<string, number>()
    for (const [index, stage] of stages.entries()) {
      const { game, primary, secondary } = stage
      const { backgrounds, background, logo, icon } = gameAssets(game.id)
      const sequence = stage.backgroundSequence ?? nextSequence.get(game.id) ?? cycles[game.id] ?? 0
      nextSequence.set(game.id, sequence + 1)
      const artwork = primaryArtworkFor(game)
      const paths = [
        backgrounds.length ? backgrounds[sequence % backgrounds.length] : background,
        logo, icon,
        gameIcon(game.id, primary.iconId) ?? (!artwork ? difficultyIcon(game.id, primary.difficulty) : undefined),
        primaryRequirementArtwork(primary)?.src,
        ...secondary.map(objective => gameIcon(game.id, objective.iconId)),
        ...Object.entries(artwork ?? {}).filter(([label]) =>
          primary.variant === label || primary.description.includes(label)).map(([, path]) => path),
      ]
      for (const path of paths) {
        if (!path || wanted.has(path)) continue
        wanted.add(path)
        const image = images.get(path) ?? new Image()
        image.fetchPriority = index === 0 ? 'auto' : 'low'
        if (!images.has(path)) {
          image.src = assetUrl(path)
          images.set(path, image)
        }
      }
    }
    for (const path of images.keys()) if (!wanted.has(path)) images.delete(path)
  }
}
