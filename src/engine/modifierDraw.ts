import type { Modifier, Stage } from '../types/run'

type Kind = Modifier['kind']

export function remaining(stage: Stage, kind: Kind) {
  return stage.game.sampleModifiers[kind].filter(name => !stage.modifiers.some(m => m.name === name))
}

export function addModifier(stage: Stage, kind: Kind, random = Math.random,
  points = kind === 'curse' ? 50 : 0, rerolled = false) {
  const pool = remaining(stage, kind)
  if (!pool.length) return false
  const name = pool[Math.floor(random() * pool.length)]
  if (!name) return false
  stage.modifiers.push({ kind, name, points, ...(rerolled && { rerolled }) })
  return true
}
