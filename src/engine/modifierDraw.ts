import type { Modifier, Stage } from '../types/run'
import { compatible } from './compatibility.ts'
import {
  adjustPrimaryDescription, canApplyStarSequence, isDefaultModifier, meetsAttemptMinimum,
  primaryAdjustmentAtBound, primaryAdjustmentFits, primaryAdjustmentsFit, primaryEffect,
} from './primaryAdjustments.ts'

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
  const { primary } = stage
  // A curse may depend on the attempts or Star reduction supplied by a blessing.
  if (replacing && stage.game.id === 'geometrydash' && !primaryAdjustmentsFit({ ...stage, modifiers })) {
    return definitions.filter(definition => kind === replacing.kind && definition.id === replacing.id &&
      (isDefaultModifier(kind, definition.iconId) || definition.id === 'geometrydash-c3') &&
      primaryAdjustmentsFit({ ...stage, modifiers: stage.modifiers.map(modifier =>
        modifier === replacing ? { ...definition, kind, points: 0 } : modifier) }))
  }
  const description = modifiers.reduce((current, modifier, index) =>
    adjustPrimaryDescription(current, primaryEffect(primary, modifiers, modifier, index)), primary.description)
  const effectFor = (definition: typeof definitions[number]) => primaryEffect(primary, modifiers, definition)
  const compatibleDefinitions = definitions.filter(definition =>
    (definition.id !== 'geometrydash-c4' || canApplyStarSequence(primary, description)) &&
    (definition.id !== 'geometrydash-c1' || meetsAttemptMinimum(stage.primary, adjustPrimaryDescription(description, definition.effect))) &&
    compatible({ ...stage, modifiers: [...modifiers, { ...definition, kind, points: 0 }] }))
  const distinct = compatibleDefinitions.filter(definition => primaryAdjustmentFits(description, effectFor(definition)) &&
    !stage.modifiers.some(m => m.name === definition.name))
  if (distinct.length) return distinct
  const useStars = stage.game.id === 'geometrydash' && kind === 'curse' &&
    !compatibleDefinitions.some(definition => definition.iconId === 'c1')
  return compatibleDefinitions.filter(definition => (useStars ? definition.iconId === 'c3' : isDefaultModifier(kind, definition.iconId)) &&
    (primaryAdjustmentFits(description, effectFor(definition)) || primaryAdjustmentAtBound(description, effectFor(definition))))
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
