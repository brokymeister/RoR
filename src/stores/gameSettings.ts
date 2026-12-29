import { requiredLevels } from '../data/geometryDash.ts'
import { primaryVariants } from '../engine/blessings.ts'
import { formatPrimaryCounts } from '../engine/primaryAdjustments.ts'
import type { Game, Objective, ObjectiveDifficulty, PrimaryDifficultyScale, PrimaryLevels } from '../types/run'

type GamePreference = {
  attemptLimits?: PrimaryLevels
  disabledVariants?: string[]
  disabledDifficulties?: ObjectiveDifficulty[]
  primaryLevels?: PrimaryLevels
}
export type GameSettings = Record<string, GamePreference>
export const gameSettingsKey = 'ror.gameSettings'
const tiers: ObjectiveDifficulty[] = ['easy', 'normal', 'hard']

export function validAttemptLimit(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

export function attemptScale(defaults: Record<ObjectiveDifficulty, number>, tier: ObjectiveDifficulty) {
  return { defaults, min: requiredLevels[tier], prefix: 'within ', label: 'total attempts' }
}

function attemptOverrides(game: Game, limits?: PrimaryLevels, legacy?: unknown) {
  const result: PrimaryLevels = {}
  if (!game.primaryAttemptDefaults) return result
  const saved = limits ?? (validAttemptLimit(legacy) ? { easy: legacy, normal: legacy, hard: legacy } : {})
  const bounded: PrimaryLevels = {}
  for (const tier of tiers) {
    const value = saved[tier]
    if (typeof value === 'number' && Number.isSafeInteger(value)) bounded[tier] = Math.max(requiredLevels[tier], value)
  }
  const ordered = orderedPrimaryLevels(attemptScale(game.primaryAttemptDefaults, 'easy'), bounded)
  for (const tier of tiers) {
    const value = ordered[tier]
    if (validAttemptLimit(value) && value !== game.primaryAttemptDefaults[tier]) result[tier] = value
  }
  return result
}

export function primaryDifficulties(game: Game) {
  return tiers.filter(tier => game.objectives.some(objective =>
    objective.category === 'primary' && objective.difficulty === tier))
}

function validatedDisabledTiers(game: Game, disabled: ObjectiveDifficulty[]) {
  const difficulties = primaryDifficulties(game)
  return difficulties.filter(tier => disabled.includes(tier)).slice(0, Math.max(0, difficulties.length - 1))
}

export function defaultPrimaryLevel(scale: PrimaryDifficultyScale, tier: ObjectiveDifficulty) {
  return 'options' in scale ? scale.options.indexOf(String(scale.defaults[tier])) : Number(scale.defaults[tier])
}

export function primaryLevel(scale: PrimaryDifficultyScale, levels: PrimaryLevels | undefined, tier: ObjectiveDifficulty) {
  return levels?.[tier] ?? defaultPrimaryLevel(scale, tier)
}

export function sameGameSettings(games: Game[], first: GameSettings, second: GameSettings) {
  function sameSelection<T>(left: T[] = [], right: T[] = []) {
    return left.length === right.length && left.every(value => right.includes(value))
  }
  return games.every(game => {
    const left = first[game.id]
    const right = second[game.id]
    const scale = game.primaryDifficultyScale
    return tiers.every(tier => left?.attemptLimits?.[tier] === right?.attemptLimits?.[tier]) &&
      sameSelection(left?.disabledVariants, right?.disabledVariants) &&
      sameSelection(left?.disabledDifficulties, right?.disabledDifficulties) &&
      (!scale || tiers.every(tier =>
        primaryLevel(scale, left?.primaryLevels, tier) === primaryLevel(scale, right?.primaryLevels, tier)))
  })
}

export function clampPrimaryLevel(scale: PrimaryDifficultyScale, levels: PrimaryLevels | undefined,
  tier: ObjectiveDifficulty, value: number) {
  const min = tier === 'easy' ? ('options' in scale ? 0 : scale.min)
    : primaryLevel(scale, levels, tier === 'hard' ? 'normal' : 'easy')
  const max = tier === 'hard' ? ('options' in scale ? scale.options.length - 1 : scale.max ?? Infinity)
    : primaryLevel(scale, levels, tier === 'easy' ? 'normal' : 'hard')
  return Math.min(max, Math.max(min, 'options' in scale ? 0 : scale.min, value))
}

function orderedPrimaryLevels(scale: PrimaryDifficultyScale, levels?: PrimaryLevels) {
  const selected: PrimaryLevels = {}
  for (const tier of tiers) {
    const value = levels?.[tier]
    if (validPrimaryLevel(scale, value)) selected[tier] = value
  }
  const normal = primaryLevel(scale, selected, 'normal')
  if (primaryLevel(scale, selected, 'easy') > normal) selected.easy = normal
  if (primaryLevel(scale, selected, 'hard') < normal) selected.hard = normal
  return selected
}

function validPrimaryLevel(scale: PrimaryDifficultyScale, value: unknown): value is number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) return false
  return 'options' in scale ? value >= 0 && value < scale.options.length :
    value >= scale.min && (scale.max === undefined || value <= scale.max)
}

export function primaryLevelLabel(scale: PrimaryDifficultyScale, value: number) {
  if ('label' in scale && scale.label === 'Stars') return value === 1 ? '1 Star' : `${value} Stars`
  return 'options' in scale ? scale.options[value]!.replace(/ difficulty$/, '') : `${scale.label} ${value}`
}

export function variantGroups(game: Game) {
  if (!game.groupVariantsByDifficulty) return [{ tier: undefined, variants: primaryVariants(game) }]
  return primaryDifficulties(game).map(tier => ({
    tier,
    variants: game.objectives.flatMap(o =>
      o.category === 'primary' && o.difficulty === tier && o.variant ? [o.variant] : []),
  }))
}

function validatedDisabledVariants(game: Game, disabled: string[]) {
  if (game.id === 'enterthegungeon' && disabled.includes('Blasphemy')) disabled = [...disabled, 'Bullet']
  return variantGroups(game).flatMap(({ variants }) =>
    variants.filter(variant => disabled.includes(variant)).slice(0, Math.max(0, variants.length - 1)))
}

export function readGameSettings(storage: Pick<Storage, 'getItem'>, games: Game[]): GameSettings {
  const saved: unknown = JSON.parse(storage.getItem(gameSettingsKey) ?? 'null')
  if (!saved || typeof saved !== 'object') return {}
  const settings: GameSettings = {}
  for (const game of games) {
    const entry = (saved as Record<string, unknown>)[game.id]
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue
    const preference: GamePreference = entry
    const scale = game.primaryDifficultyScale
    const disabledVariants = Array.isArray(preference.disabledVariants) ? preference.disabledVariants : []
    const disabledDifficulties = Array.isArray(preference.disabledDifficulties) ? preference.disabledDifficulties : []
    settings[game.id] = {
      disabledVariants: validatedDisabledVariants(game, disabledVariants),
      ...(game.primaryAttemptDefaults && { attemptLimits: attemptOverrides(game, preference.attemptLimits,
        'attemptLimit' in entry ? entry.attemptLimit : undefined) }),
      disabledDifficulties: validatedDisabledTiers(game, disabledDifficulties),
      primaryLevels: scale ? orderedPrimaryLevels(scale, preference.primaryLevels) : {},
    }
  }
  return settings
}

export function applyGameSettings(game: Game, preference: GamePreference = {}): Game {
  const { disabledDifficulties = [], primaryLevels = {} } = preference
  const disabledVariants = validatedDisabledVariants(game, preference.disabledVariants ?? [])
  const scale = game.primaryDifficultyScale
  const chosenLevels: PrimaryLevels = {}
  if (scale) for (const tier of tiers) {
    const value = primaryLevels[tier]
    if (validPrimaryLevel(scale, value) && value !== defaultPrimaryLevel(scale, tier)) chosenLevels[tier] = value
  }
  const limits = attemptOverrides(game, preference.attemptLimits)
  if (!Object.keys(limits).length && !disabledVariants.length && !disabledDifficulties.length && !Object.keys(chosenLevels).length) return game
  const excluded = validatedDisabledTiers(game, disabledDifficulties)
  function updateRequirement(description: string, tier: ObjectiveDifficulty) {
    const limit = limits[tier]
    if (limit) description = description.replace(/within \d+ total attempts/, `within ${limit} total attempts`)
    const value = chosenLevels[tier]
    if (!scale || value === undefined) return description
    const requirement = 'options' in scale ? scale.options[value] : value
    return description.replace(scale.prefix + scale.defaults[tier], scale.prefix + requirement)
  }
  return {
    ...game,
    objectives: game.objectives.flatMap<Objective>(objective => {
      if (objective.category !== 'primary') return [objective]
      if (excluded.includes(objective.difficulty) || (objective.variant && disabledVariants.includes(objective.variant))) return []
      if (!scale) return [objective]
      return [{
        ...objective,
        description: formatPrimaryCounts(updateRequirement(objective.description, objective.difficulty)),
        ...(objective.easier && { easier: updateRequirement(objective.easier, objective.difficulty === 'hard' ? 'normal' : 'easy') }),
        ...(objective.easiest && { easiest: updateRequirement(objective.easiest, 'easy') }),
      }]
    }),
  }
}
