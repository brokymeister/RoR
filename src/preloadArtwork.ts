import { items } from './data/items'
import { itemSprite, setupArtwork } from './data/runArtwork'
import { assetUrl } from './assetUrl'
import { difficultyIcon, gameAssets, gameIcon, objectiveArtwork, primaryArtworkFor, primaryRequirementArtwork } from './data/gameAssets'
import type { Game, Stage } from './types/run'

export function createArtworkPreloader(games: readonly Game[]) {
  const sprites = items.map(item => '/assets/' + itemSprite(item))
  const cards = games.flatMap(game => {
    const { icon, logo } = gameAssets(game.id)
    return game.id === 'risk-of-rain-2' && icon ? [icon] : [icon, logo]
  })
  const rerolls = new Map<string, string[]>()
  const images = new Map<string, HTMLImageElement>()
  return (stages: Stage[], cycles: Record<string, number>, showCards: boolean, strippedMode = false) => {
    const wanted = new Set<string>()
    function request(path: string | undefined, priority: 'auto' | 'low') {
      if (!path || wanted.has(path)) return
      wanted.add(path)
      const image = images.get(path) ?? new Image()
      image.fetchPriority = priority
      if (!images.has(path)) {
        images.set(path, image)
        image.src = assetUrl(path)
      }
    }
    if (showCards) {
      for (const path of setupArtwork) request(path, 'auto')
      for (const path of cards) request(path, 'auto')
    }
    for (const path of sprites) request(path, 'low')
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
      for (const path of paths) request(path, index === 0 ? 'auto' : 'low')
    }
    if (stages.length) {
      request('/assets/icons/blessing.png', 'low')
      request('/assets/icons/curse.png', 'low')
      if (!strippedMode) request('/assets/icons/chest.png', 'low')
    }
    // Stripped runs roll modifiers as the next stage opens, with no chest interlude.
    const next = stages[1]?.game
    if (strippedMode && next?.modifiers) {
      for (const modifier of [...next.modifiers.blessing, ...next.modifiers.curse]) {
        request(gameIcon(next.id, modifier.artworkId ?? modifier.iconId), 'low')
      }
    }
    const current = stages[0]?.game
    if (current) {
      const paths = rerolls.get(current.id) ?? objectiveArtwork(games.find(game => game.id === current.id) ?? current)
      rerolls.set(current.id, paths)
      for (const path of paths) request(path, 'low')
    }
    for (const path of images.keys()) if (!wanted.has(path)) images.delete(path)
  }
}
