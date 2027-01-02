import test from 'node:test'
import assert from 'node:assert/strict'
import { games } from '../src/data/games.ts'
import { items } from '../src/data/items.ts'
import { createRun, finalize, review, retry, totals, points } from '../src/engine/run.ts'
import { acquire, capacity, chooseStarter, curseValue, discardRelic, relicDiscardReason } from '../src/engine/relics.ts'
import { purchase, rerollShop, shopRerollPrice } from '../src/engine/shop.ts'
import { grantPendingRewards, collect, leaveShop } from '../src/engine/rewards.ts'
import { useItem, useRemoteReroll } from '../src/engine/objectives.ts'
import { drawObjective, drawWithinDifficulty } from '../src/engine/generation.ts'
import { revealStage } from '../src/stores/saves.ts'

const item = name => items.find(i => i.name === name)
const normal = () => 0.5

function start(name, length = 3) {
  const run = createRun(games, length, normal)
  assert.equal(review(run), null)
  assert.equal(new Set(run.phase.choices.map(i => i.name)).size, 3)
  chooseStarter(run, 'invalid')
  if (name) run.phase.choices[0] = item(name)
  chooseStarter(run, run.phase.choices[0].name, normal)
  assert.equal(run.wallet.relics.length, 1)
  return run
}

function mark(run, ...marks) {
  review(run).objectives.forEach((o, i) => run.attempt.marks[o.id] = o.placements || o.matchResults ? 1 : marks[i] ?? true)
  return run
}

function give(run, ...names) {
  for (const name of names) acquire(run, item(name), normal)
}

function advance(run) {
  const rolls = [0, 0]
  grantPendingRewards(run, () => rolls.shift() ?? 0.9)
  collect(run)
  leaveShop(run)
}

test('Failing the primary halves secondary completion points while Band-Aid pays in full', () => {
  let run = mark(start('Band-Aid'), false, true, false)
  give(run, 'Textbook')
  const { stage } = review(run)
  const secondary = { ...stage.secondary[0], boosts: ['Small Dice'] }
  stage.secondary = [secondary, ...stage.secondary.slice(1)]
  const fullScore = points(secondary, run.wallet)
  const [failed, boosted] = review(run).objectiveScores
  assert.deepEqual(failed.breakdown.flat, [{ name: 'Band-Aid', label: '+5 pts' }])
  assert.equal(boosted.breakdown.penalty, 50)
  assert.deepEqual(boosted.breakdown.percentages, [{ name: 'Small Dice', label: '+50%' }])
  assert.deepEqual(review(run).objectiveScores.map(row => row.earned), [5, fullScore / 2, 5])
  const failedSecondary = review(run).objectives[2]
  delete run.attempt.marks[failedSecondary.id]
  const penalized = finalize(run).results[0].outcomes
  assert.deepEqual(penalized.map(outcome => outcome.earned), [5, fullScore / 2, 5])
  assert.equal(penalized[1].passed, true)
  assert.deepEqual(penalized[2].bonuses, [
    { name: 'Band-Aid', label: '+5 pts' },
  ])
  give(run, 'Valuable Junk')
  assert.deepEqual(review(run).objectiveScores.map(row => row.earned), [5, fullScore, 0])
  run = finalize(run)
  assert.deepEqual(run.results[0].outcomes.map(outcome => outcome.earned), [5, fullScore, 5])
})

test('Regal Pillow counts primary failures on retried attempts and secondary failures when finalizing', () => {
  for (const game of games) {
    let run = createRun([game], 3, normal, 3)
    run.phase.choices[0] = item('Regal Pillow')
    chooseStarter(run, 'Regal Pillow', normal)
    const { primary } = review(run).stage
    run = retry(primary.placements || primary.matchResults ? mark(run, true, false) : mark(run, false))
    run = finalize(mark(run))
    assert.equal(run.guaranteedEasyObjective, true)
    advance(run)
    assert.ok(review(run).objectives.some(objective => objective.difficulty === 'easy'), game.id)
    assert.equal(run.guaranteedEasyObjective, undefined)
    run = finalize(mark(run, true, false))
    grantPendingRewards(run, () => 0.9)
    collect(run, normal)
    leaveShop(run)
    const difficulties = review(run).objectives.map(objective => objective.difficulty)
    assert.ok(difficulties.includes('easy'), game.id)
    assert.ok(!difficulties.includes('hard'), game.id)
  }
})

test('Reroll Voucher makes the first reroll free in each shop and starts paid rerolls at 10 gold', () => {
  let run = finalize(mark(start('Reroll Voucher')))
  grantPendingRewards(run, () => 0.9)
  collect(run, normal)
  run.wallet.gold = 0
  assert.equal(shopRerollPrice(run.wallet, run.phase.rerolls), 0)
  assert.ok(rerollShop(run, normal))
  assert.equal(run.wallet.gold, 0)
  assert.equal(shopRerollPrice(run.wallet, run.phase.rerolls, run.phase.freeRerollUsed), 10)
  assert.equal(rerollShop(run, normal), false)
  give(run, 'Loyalty Card')
  run.wallet.gold = 8
  assert.ok(rerollShop(run, normal))
  assert.equal(run.wallet.gold, 0)
  assert.equal(shopRerollPrice(run.wallet, run.phase.rerolls, run.phase.freeRerollUsed), 16)
  leaveShop(run)
  run = finalize(mark(run))
  grantPendingRewards(run, () => 0.9)
  collect(run, normal)
  assert.equal(shopRerollPrice(run.wallet, run.phase.rerolls), 0)
})

for (const length of [3, 4, 5]) {
  test(length + ' stages pay Ghor’s Tome for completed objectives and apply end bonuses once', () => {
    let run = start('Ghor’s Tome', length)
    assert.equal(run.wallet.gold, 50)
    give(run, 'Ghor’s Tome', 'Dio’s Best Friend', 'Dio’s Best Friend')
    assert.equal(run.retries, length === 3 ? 2 : 3)
    run.ticketRetries = 2
    for (let i = 0; i < length; i++) {
      const gold = run.wallet.gold
      run = finalize(mark(run, false, i > 0, false))
      assert.equal(finalize(run), run)
      assert.equal(run.wallet.gold, gold + (i > 0 ? 20 : 0))
      if (i < length - 1) advance(run)
    }
    assert.equal(totals(run).total, totals(run).stages + (run.retries + run.ticketRetries) * 20)
  })
}

test('Loyalty Card discounts live stock and Utility Belt adds two slots', () => {
  const run = finalize(mark(start('Loyalty Card')))
  grantPendingRewards(run, () => 0.99)
  collect(run)
  const belt = { item: item('Utility Belt'), sold: false }
  run.phase.stock = [belt]
  run.wallet.gold = 120
  purchase(run, belt)
  purchase(run, belt)
  assert.equal(run.wallet.gold, 0)
  assert.equal(capacity(run.wallet), 5)
  assert.deepEqual(run.stages.map(s => s.secondary.length), [2, 2, 2])
})

test('discarding Utility Belt preserves items and restores base capacity once they fit', () => {
  const run = start('Utility Belt')
  const { wallet } = run
  wallet.inventory = Array(5).fill(item('Small Dice'))
  assert.ok(relicDiscardReason(wallet, 0))
  discardRelic(run, 0)
  assert.equal(capacity(wallet), 5)
  assert.equal(wallet.inventory.length, 5)
  assert.equal(run.discardedItems, undefined)
  wallet.inventory.splice(3)
  discardRelic(run, 0)
  assert.equal(wallet.relics.length, 0)
  assert.equal(capacity(wallet), 3)
  assert.equal(wallet.inventory.length, 3)
  assert.deepEqual(run.discardedItems, [{ stage: 1, phase: 'stage', attempt: 1, name: 'Utility Belt' }])
})

test('chest odds stack independently and Grindstone works once without another Golden Idol payout', () => {
  const feather = 'Guardian Angel'
  const paw = 'Sixth Chamber'
  for (const [blessing, curse] of [[0.549, 0.249], [0.55, 0.25]]) {
    const run = finalize(mark(start()))
    give(run, feather, paw, 'Omamori', 'Golden Idol', 'Darkstone Periapt', 'Grindstone')
    const rolls = [0, 0, 0.9, blessing, curse]
    grantPendingRewards(run, () => rolls.shift() ?? 0)
    collect(run)
    leaveShop(run)
    assert.equal(review(run).stage.modifiers.length, blessing < 0.55 ? 2 : 0)
    const chestGold = curse < 0.25 ? 175 : 125
    assert.equal(run.wallet.gold, 125)
    const cycles = {}
    revealStage(review(run).stage, cycles, run.wallet)
    revealStage(review(run).stage, cycles, run.wallet)
    assert.equal(run.wallet.gold, chestGold)
    run.wallet.inventory = ['Calling Bell', 'Cursed Scroll', 'Cursed Scroll'].map(item)
    assert.ok(useItem(run, 0, '', '', normal))
    const gold = run.wallet.gold
    assert.equal(gold, chestGold + 50)
    for (let i = 0; i < 2; i++) assert.ok(useItem(run, 0, review(run).stage.modifiers.at(-1).name))
    assert.equal(run.wallet.gold, gold)
    assert.equal(curseValue(run.wallet, review(run).stage.modifiers.at(-1)), 70)
    assert.equal(review(mark(run, false, false, false)).score, 0)
  }
})

test('stretch cards show objective bonuses without Snowball or the primary penalty', () => {
  const run = start('Snowball')
  give(run, 'Yoga Mat', 'Band-Aid')
  const stage = run.stages[0]
  const stretch = { ...stage.secondary[0], kind: 'stretch', thresholds: [1, 2, 3, 4], boosts: ['Small Dice'], preservedPoints: 35 }
  stage.secondary[0] = stretch
  const row = () => review(run).objectiveScores[1]
  for (const primary of [false, true]) {
    run.attempt.marks[stage.primary.id] = primary
    delete run.attempt.marks[stretch.id]
    const range = [60, 128]
    assert.deepEqual(row().stretchRange, range)
    for (const [i, level] of [1, 4].entries()) {
      run.attempt.marks[stretch.id] = level
      assert.equal(row().stretchRange, undefined)
      assert.equal(row().cardPoints, range[i])
      assert.equal(row().breakdown.penalty, primary ? 0 : 50)
      if (primary) assert.ok(row().earned > range[i])
      else assert.ok(row().earned < range[i])
    }
    run.attempt.marks[stretch.id] = false
    assert.deepEqual(row().stretchRange, range)
    assert.equal(row().earned, 5)
  }
})

test('primary flat relic and curse points are included before the Snowball percentage', () => {
  const run = mark(start('Snowball'))
  give(run, 'Textbook', 'Darkstone Periapt', 'Grindstone')
  const stage = run.stages[0]
  stage.modifiers.push({ kind: 'curse', name: 'Test curse', points: 100, rerolled: true })
  const scoring = review(run)
  const primary = scoring.objectiveScores[0]
  assert.equal(primary.cardPoints, 245)
  assert.deepEqual(primary.breakdown.flat, [{ name: 'Textbook', label: '+5 pts' }])
  assert.deepEqual(primary.breakdown.percentages, [{ name: 'Snowball', label: '+3%' }])
  const [curse] = primary.breakdown.curses
  assert.equal(curse.base, 50)
  assert.deepEqual(curse.additions, [{ name: 'Darkstone Periapt', points: 10 }, { name: 'Grindstone', points: 10 }])
  assert.equal(curse.multiplier, 2)
  assert.equal(curse.total, 140)
  assert.deepEqual(primary.bonuses, ['Textbook +5 pts', 'Curse +140 pts', 'Snowball +3%'])
  assert.equal(primary.earned, 252.35)
  assert.deepEqual(scoring.result.outcomes[0].bonuses, [
    { name: 'Textbook', label: '+5 pts' },
    { name: 'Snowball', label: '+3%' },
    { name: 'Darkstone Periapt', label: '+10 curse pts' },
    { name: 'Grindstone', label: '+10 curse pts' },
    { name: 'Calling Bell', label: '×2 curse pts' },
  ])
})

test('Snowball ignores discarded marks and stage multipliers add on a perfect finale', () => {
  let run = start()
  give(run, 'Snowball', 'Master Round', 'Silver Bullet')
  run = retry(mark(run, true, false))
  assert.equal(review(mark(run)).result.streak, 3)
  assert.equal(review(run).score, 242)
  run = finalize(run)
  advance(run)
  assert.equal(review(mark(run, true, true, false)).result.streak, 0)
  run = finalize(run)
  advance(run)
  const summary = review(mark(run))
  const finale = summary.result
  assert.equal(summary.subtotal, 210.5)
  assert.deepEqual(summary.stageBonusRows.map(bonus => bonus.points), [31.58, 21.05])
  assert.equal(summary.bonusPoints, 52.63)
  assert.equal(finale.score, 263)
  assert.deepEqual(finale.stageBonuses, [
    { name: 'Master Round', percent: 15 },
    { name: 'Silver Bullet', percent: 10 },
  ])
})

test('Gambling Chip clears the selected mark, survives retry and resets on the next stage', () => {
  let run = mark(start('Gambling Chip'), true, false, true)
  give(run, 'Grindstone')
  const stage = review(run).stage
  const target = stage.secondary[0]
  assert.equal(useRemoteReroll(run, 'invalid'), false)
  assert.ok(useRemoteReroll(run, target.id, normal))
  const replacement = stage.secondary[0]
  assert.notEqual(replacement.id, target.id)
  assert.equal(points(replacement, run.wallet), points(replacement) + 10)
  assert.equal(run.attempt.marks[target.id], undefined)
  run = retry(mark(run, true, false))
  assert.equal(useRemoteReroll(run, stage.primary.id), false)
  run = finalize(mark(run))
  advance(run)
  assert.ok(useRemoteReroll(run, review(run).stage.primary.id, normal))
})

test('objective odds and score bonuses apply to the intended difficulty or type', () => {
  const [easy, standard, stretch, timed] = [
    { category: 'secondary', difficulty: 'easy', kind: 'normal' },
    { category: 'secondary', difficulty: 'normal', kind: 'normal' },
    { category: 'secondary', difficulty: 'normal', kind: 'stretch', thresholds: [1, 2] },
    { category: 'secondary', difficulty: 'normal', kind: 'timed' },
  ]
  const hard = { ...standard, difficulty: 'hard' }
  for (const [level, easyChance] of [[0, 0.4], [1, 0.4], [2, 0.25], [3, 0.25], [4, 0.25], [5, 0.25]]) {
    const pool = [easy, standard, hard]
    assert.equal(drawObjective(pool, level, () => easyChance - 0.001, undefined, { easy: true }), easy)
    assert.notEqual(drawObjective(pool, level, () => easyChance, undefined, { easy: true }), easy)
    const hardBoundary = level >= 4 ? 0.6 : 0.8
    assert.equal(drawObjective(pool, level, () => hardBoundary - 0.001, undefined, { easy: true }), standard)
    assert.equal(drawObjective(pool, level, () => hardBoundary, undefined, { easy: true }), hard)
  }
  assert.equal(drawObjective([easy, standard], 0, () => 0.474, undefined, { easy: true }), easy)
  assert.equal(drawObjective([easy, standard], 0, () => 0.475, undefined, { easy: true }), standard)

  assert.equal(drawObjective([easy, hard], 0, () => 0.62, undefined, { easy: true }), hard)

  const normalPool = [standard, stretch, timed]
  for (const [bias, expected] of [
    [{}, { normal: 85, stretch: 10, timed: 5 }],
    [{ stretch: true }, { normal: 75, stretch: 20, timed: 5 }],
  ]) {
    const counts = { normal: 0, stretch: 0, timed: 0 }
    for (let i = 0; i < 100; i++) {
      counts[drawWithinDifficulty(normalPool, () => (i + 0.5) / 100, undefined, bias).kind]++
    }
    assert.deepEqual(counts, expected)
  }
  const hardPool = normalPool.map(o => ({ ...o, difficulty: 'hard' }))
  assert.equal(drawWithinDifficulty(hardPool, () => 0.1, undefined, { stretch: true }), hardPool[0])
  assert.equal(drawWithinDifficulty([standard, stretch], () => 0.1, { timed: 0, stretch: 10 }), standard)
  const wallet = { relics: ['Yoga Mat', 'Textbook', 'Black Belt'].map(item) }
  assert.equal(points(standard, wallet), 55)
  assert.equal(points(stretch, wallet, 0, 1), 30)
  assert.equal(points(timed, wallet), 55)
  assert.equal(points({ ...standard, originalDifficulty: 'hard', preservedPoints: 75 }, wallet), 85)
})

test('chest relics and shop stock exclude the four relics starting at the final chest', () => {
  const restricted = ['Guardian Angel', 'Omamori', 'Sixth Chamber', 'Golden Idol']
  for (const length of [3, 4, 5]) {
    for (const name of restricted) {
      const early = finalize(mark(start('Loyalty Card', length)))
      const pool = items.filter(item => item.kind === 'relic' && item.name !== 'Loyalty Card')
      const roll = (pool.findIndex(item => item.name === name) + 0.5) / pool.length
      const rolls = [0, roll]
      grantPendingRewards(early, () => rolls.shift() ?? 0.9)
      assert.equal(early.phase.relic.name, name)

      let last = start('Loyalty Card', length)
      for (let i = 1; i < length - 1; i++) {
        last = finalize(mark(last))
        advance(last)
      }
      last = finalize(mark(last))
      const finalRolls = [0, roll]
      grantPendingRewards(last, () => finalRolls.shift() ?? 0.9)
      assert.ok(!restricted.includes(last.phase.relic.name))
      collect(last, () => roll)
      assert.equal(last.phase.stock.filter(offer => offer.item.kind === 'relic').length, 2)
      assert.ok(last.phase.stock.every(offer => !restricted.includes(offer.item.name)))
    }
  }
})
