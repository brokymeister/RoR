import { capacity, owns, objectiveBias } from './relics.ts'
import type { Modifier, Objective, Stage } from '../types/run'
import { draw, drawObjective, generateStage, preferUnseenObjectives, replaceObjective, replacements, strippedWeights, unusedObjectives } from './generation.ts'
import { basePoints, objectiveBoosts, recordDiscard, review, type Run } from './run.ts'
import { items } from '../data/items.ts'
import { applyModifierItem, modifierMenu } from './modifiers.ts'
import { addModifier, modifierKey } from './modifierDraw.ts'
import { recordModifiers, recordObjectiveReroll } from './runStats.ts'

export function temporaryObjectiveBonuses(objective: Objective) {
  const bonuses: string[] = [...new Set(objectiveBoosts(objective))]
  if (objective.preservedPoints !== undefined) {
    bonuses.push(objective.category === 'secondary' && objective.blessing ? objective.blessing : 'Staircase')
  }
  return bonuses
}

function arcanaOfferSize(stage: Stage, targetId: string) {
  if (targetId !== stage.primary.id) return 3
  const primaryCount = stage.game.objectives.filter(o => o.category === 'primary' && o.gameId === stage.game.id).length
  return primaryCount < 2 ? 0 : Math.min(3, primaryCount)
}

// Both the picker and the commit path use the same eligibility checks.
export function objectiveChoices(stage: Stage, item: string, targetId: string): Objective[] {
  const active = [stage.primary, ...stage.secondary]
  const target = active.find(o => o.id === targetId)
  if (!target) return []
  switch (item) {
    case 'Primary Scroll':
      return target.category === 'primary' ? replacements(stage, targetId) : []
    case 'Secondary Scroll':
      return target.category === 'secondary' ? replacements(stage, targetId) : []
    case 'Arcana Pack':
      return arcanaOfferSize(stage, targetId) ? replacements(stage, targetId) : []
    case 'Staircase': {
      if (target.difficulty === 'easy') return []
      const difficulty = target.difficulty === 'hard' ? 'normal' : 'easy'
      return replacements(stage, targetId, true).filter(o =>
        o.difficulty === difficulty && !(o.category === 'secondary' && o.kind === 'stretch')
      ).map(easier => ({
        ...easier, boosts: objectiveBoosts(target), rerolled: target.rerolled,
        originalDifficulty: target.originalDifficulty ?? target.difficulty,
        preservedPoints: basePoints(target),
        transmutations: (target.transmutations ??
          Number(temporaryObjectiveBonuses(target).includes('Staircase'))) + 1,
      }))
    }
    case 'Small Dice':
    case 'Large Dice':
      return target.category === 'secondary' ? [{ ...target, boosts: [...objectiveBoosts(target), item] }] : []
    default:
      return []
  }
}

export function wildcardChoices(run: Run, stage: Stage, slot: number) {
  const offer = run.wildcardOffers?.find(o => o.slot === slot)
  if (!offer) return undefined
  const eligible = objectiveChoices(stage, 'Arcana Pack', offer.targetId)
  const size = arcanaOfferSize(stage, offer.targetId)
  const options = offer.choices.flatMap(id => eligible.filter(o => o.id === id)).slice(0, size)
  if (!options.length) return undefined
  // Keep the shortlist from older saves and repeat its choices to fill empty slots.
  const savedCount = options.length
  for (let i = 0; options.length < size; i++) options.push(options[i % savedCount]!)
  return { targetId: offer.targetId, options }
}

export function rollWildcard(run: Run, slot: number, targetId: string, random = Math.random) {
  const stage = run.stages[run.results.length]
  if (run.phase.kind !== 'stage' || !stage || run.wallet.inventory[slot]?.name !== 'Arcana Pack' ||
      wildcardChoices(run, stage, slot)) return false
  const pool = objectiveChoices(stage, 'Arcana Pack', targetId)
  if (!pool.length) return false
  const choices: string[] = []
  const size = arcanaOfferSize(stage, targetId)
  for (let i = 0; i < size; i++) {
    const remaining = pool.filter(o => !choices.includes(o.id))
    const preferred = preferUnseenObjectives(stage, remaining.length ? remaining : pool)
    choices.push(drawRunObjective(run, stage, preferred, random).id)
  }
  run.wildcardOffers = [...(run.wildcardOffers ?? []).filter(o => o.slot !== slot), { slot, targetId, choices }]
  return true
}

export function discardInventoryItem(run: Run, slot: number) {
  const item = run.wallet.inventory[slot]
  if (!item || run.phase.kind === 'finished') return
  removeInventoryItem(run, slot)
  recordDiscard(run, item)
}

function removeInventoryItem(run: Run, slot: number) {
  if (!run.wallet.inventory[slot]) return
  run.wallet.inventory.splice(slot, 1)
  if (run.wildcardOffers) {
    run.wildcardOffers = run.wildcardOffers.filter(o => o.slot !== slot)
      .map(o => o.slot > slot ? { ...o, slot: o.slot - 1 } : o)
  }
}

function swapCandidates(run: Run, current: Stage) {
  const alternatives = run.selectedGames.filter(game => game.id !== current.game.id)
  return alternatives.length ? alternatives : [current.game]
}

function swapGame(run: Run, stage: Stage, random: () => number) {
  const index = run.results.length
  const used = new Set([...run.stages.slice(0, index + 1).map(stage => stage.game.id), ...run.rerolledGameIds ?? []])
  const candidates = swapCandidates(run, stage)
  const bias = objectiveBias(run.wallet)
  while (candidates.length) {
    const unseen = candidates.filter(game => !used.has(game.id))
    const eligible = unseen.length ? unseen : candidates
    const game = eligible.length === 1 ? eligible[0]! : draw(eligible, 1, random)[0]!
    candidates.splice(candidates.indexOf(game), 1)
    const next = generateStage(game, random, run.ascension, bias, {
      history: stage.replacedObjectiveIds, active: [stage.primary, ...stage.secondary],
    }, run.strippedMode ? strippedWeights(run.ascension) : undefined)
    next.replacedModifierIds = [...new Set([
      ...stage.replacedModifierIds ?? [],
      ...stage.modifiers.map(modifier => modifierKey(stage.game.id, modifier.kind, modifier)),
    ])]
    if (!stage.modifiers.every(m => addModifier(next, m.kind, random, m.points, true))) continue
    for (const objective of [stage.primary, ...stage.secondary]) recordObjectiveReroll(run, objective)
    recordModifiers(run.stats, next.modifiers)

    next.primary = { ...next.primary, rerolled: true }
    next.secondary = next.secondary.map(o => ({ ...o, rerolled: true }))
    const changedGame = game.id !== stage.game.id
    if (changedGame) run.rerolledGameIds = [...new Set([...run.rerolledGameIds ?? [], stage.game.id])]
    run.stages[index] = next
    used.add(game.id)
    for (let future = index + 1; changedGame && future < run.stages.length; future++) {
      const planned = run.stages[future]!
      let unseen = run.selectedGames.filter(game => !used.has(game.id))
      if (!unseen.length) {
        used.clear()
        unseen = run.selectedGames
      }
      if (!unseen.some(game => game.id === planned.game.id)) {
        const replacement = draw(unseen, 1, random)[0]!
        run.stages[future] = generateStage(replacement, random, run.ascension, bias,
          undefined, run.strippedMode ? strippedWeights(run.ascension) : undefined)
      }
      used.add(run.stages[future]!.game.id)
    }
    run.attempt.marks = {}
    run.wildcardOffers = undefined
    return true
  }
  return false
}

export function usableAnytime(name: string) {
  return name === "Pandora's Box" || name === 'Fairy in a Bottle'
}

export function useItem(run: Run, slot: number, targetId = '', choiceId = '', random = Math.random) {
  const item = run.wallet.inventory[slot]
  const stage = run.stages[run.results.length]
  if (!stage || run.phase.kind === 'finished' || item?.kind !== 'consumable') return false
  if (run.phase.kind !== 'stage' && !usableAnytime(item.name)) return false
  const log = { stage: run.results.length + 1, attempt: run.attempt.number, name: item.name }
  if (item.name === "Pandora's Box") {
    const pool = items.filter(i => i.kind === 'consumable' && i.name !== item.name)
    const prize = pool[Math.floor(random() * pool.length)]
    if (!prize) return false
    run.usedItems.push(log)
    run.wallet.inventory[slot] = prize
    while (run.wallet.inventory.length < capacity(run.wallet)) {
      run.wallet.inventory.push(pool[Math.floor(random() * pool.length)])
    }
    return true
  } else if (item.name === 'Fairy in a Bottle') {
    run.ticketRetries++
  } else if (item.name === 'Double Tag') {
    const pool = preferUnseenObjectives(stage, unusedObjectives(stage, 'secondary'))
    if (!pool.length) return false
    const extra = drawRunObjective(run, stage, pool, random)
    stage.secondary.push({ ...extra, boosts: ['Double Tag'] })
  } else if (item.name === 'Chorus Fruit') {
    if (!swapGame(run, stage, random)) return false
  } else if (modifierMenu(run, item.name)) {
    if (!applyModifierItem(run, item.name, targetId, random)) return false
  } else {
    const options = preferUnseenObjectives(stage, objectiveChoices(stage, item.name, targetId))
    if (!options.length) return false
    const offer = item.name === 'Arcana Pack' ? wildcardChoices(run, stage, slot) : undefined
    let replacement = item.name === 'Arcana Pack'
      ? (offer?.targetId === targetId ? offer.options.find(o => o.id === choiceId) : undefined)
      : options.length === 1 ? options[0]
      : item.name === 'Staircase' ? draw(options, 1, random)[0]
      : drawRunObjective(run, stage, options, random)
    if (!replacement) return false
    if (item.name.endsWith(' Scroll') || item.name === 'Arcana Pack') replacement = { ...replacement, rerolled: true }
    if (item.name === 'Small Dice' || item.name === 'Large Dice') {
      stage.secondary = stage.secondary.map(objective => objective.id === targetId ? replacement : objective)
    } else {
      const target = [stage.primary, ...stage.secondary].find(objective => objective.id === targetId)!
      replaceObjective(stage, target, replacement)
      if (item.name !== 'Staircase') recordObjectiveReroll(run, target)
      delete run.attempt.marks[targetId]
    }
  }
  run.usedItems.push(log)
  removeInventoryItem(run, slot)
  return true
}

export function remoteRerollTargets(run: Run, stage: Stage) {
  if (!owns(run.wallet, 'Gambling Chip') || run.remoteRerollUsed || run.phase.kind !== 'stage') return []
  return [stage.primary, ...stage.secondary].filter(objective => replacements(stage, objective.id).length)
}

export function useRemoteReroll(run: Run, targetId: string, random = Math.random) {
  const stage = run.stages[run.results.length]
  if (!stage) return false
  const target = remoteRerollTargets(run, stage).find(objective => objective.id === targetId)
  if (!target || !rerollObjective(run, stage, target, random)) return false
  run.remoteRerollUsed = true
  return true
}

function rerollObjective(run: Run, stage: Stage, target: Objective, random: () => number) {
  const pool = preferUnseenObjectives(stage, replacements(stage, target.id))
  if (!pool.length) return false
  const replacement = { ...drawRunObjective(run, stage, pool, random), rerolled: true }
  replaceObjective(stage, target, replacement)
  recordObjectiveReroll(run, target)
  delete run.attempt.marks[target.id]
  return true
}

export function blessingRerollTargets(stage: Stage, blessing: Modifier) {
  if (blessing.effect?.kind !== 'reroll-secondary' || blessing.applied) return []
  return stage.secondary.filter(objective => replacements(stage, objective.id).length)
}

export function rerollBlessedSecondary(run: Run, blessing: Modifier, targetId: string, random = Math.random) {
  const stage = run.stages[run.results.length]
  if (!stage || run.phase.kind !== 'stage' || !stage.modifiers.includes(blessing)) return false
  const target = blessingRerollTargets(stage, blessing).find(objective => objective.id === targetId)
  if (!target || !rerollObjective(run, stage, target, random)) return false
  blessing.applied = true
  run.wildcardOffers = undefined
  return true
}

export function rerollAllObjectives(run: Run, random = Math.random) {
  const current = review(run)
  if (!current) return
  const { stage } = current
  for (const target of [stage.primary, ...stage.secondary]) {
    if (rerollObjective(run, stage, target, random)) run.wildcardOffers = undefined
  }
}

function drawRunObjective(run: Run, stage: Stage, pool: Objective[], random: () => number) {
  return drawObjective(pool, run.ascension, random, stage.game.normalObjectiveChances, objectiveBias(run.wallet),
    run.strippedMode ? strippedWeights(run.ascension) : undefined)
}
