import type { Modifier, Stage } from '../types/run'
import { compatible } from './compatibility.ts'
import { adjustPrimaryDescription, isDefaultModifier, primaryAdjustmentAtBound, primaryAdjustmentFits } from './primaryAdjustments.ts'

type Kind = Modifier['kind']

export function queueStageModifiers(stage: Stage, blessing: boolean, curse: boolean, random: () => number) {
  if (blessing) addModifier(stage, 'blessing', random)
  if (curse && addModifier(stage, 'curse', random)) stage.modifiers.at(-1)!.pendingReveal = true
}

export function modifierKey(gameId: string, kind: Kind, modifier: Pick<Modifier, 'id' | 'name'>) {
  return `${gameId}:${kind}:${modifier.id ?? modifier.name}`
}

export function remaining(stage: Stage, kind: Kind, replacing?: Modifier) {
  const definitions = stage.game.modifiers?.[kind] ?? stage.game.sampleModifiers[kind].map(name => ({ name, id: undefined, iconId: undefined, effect: undefined }))
  const modifiers = stage.modifiers.filter(m => m !== replacing)
  const description = modifiers.reduce((current, { effect }) => adjustPrimaryDescription(current, effect), stage.primary.description)
  const compatibleDefinitions = definitions.filter(definition => !stage.game.retiredModifierIds?.includes(definition.id ?? '') &&
    compatible({ ...stage, modifiers: [...modifiers, { ...definition, kind, points: 0 }] }))
  const distinct = compatibleDefinitions.filter(definition => primaryAdjustmentFits(description, definition.effect) &&
    !stage.modifiers.some(m => m.name === definition.name))
  if (distinct.length) return distinct
  return compatibleDefinitions.filter(definition => isDefaultModifier(kind, definition.iconId) &&
    (primaryAdjustmentFits(description, definition.effect) || primaryAdjustmentAtBound(description, definition.effect)))
}

export function addModifier(stage: Stage, kind: Kind, random = Math.random,
  points = kind === 'curse' ? 50 : 0, rerolled = false, replacing?: Modifier) {
  const eligible = remaining(stage, kind, replacing)
  const seen = new Set(stage.replacedModifierIds)
  const unseen = rerolled ? eligible.filter(definition => !seen.has(modifierKey(stage.game.id, kind, definition))) : []
  const pool = unseen.length ? unseen : eligible
  if (!pool.length) return false
  const definition = pool[Math.floor(random() * pool.length)]
  if (!definition) return false
  stage.modifiers.push({ ...definition, kind, points, ...(rerolled && { rerolled }) })
  return true
}
