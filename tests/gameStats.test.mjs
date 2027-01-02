import assert from 'node:assert/strict'
import test from 'node:test'
import { games } from '../src/data/games.ts'
import { sortGames, summarizeGameStats, winRate, objectiveCountsByAscension } from '../src/engine/gameStats.ts'
import { createRun, finalize } from '../src/engine/run.ts'
import { record } from '../src/stores/saves.ts'

function completedRun(game, marks) {
  const random = () => 0.5
  let run = createRun([game], 3, random, 0, true)
  for (const mark of marks) {
    const { primary } = run.stages[run.results.length]
    run.attempt.marks[primary.id] = mark
    run = finalize(run, random)
  }
  return record(run)
}

test('game stats count each recorded stage and classify the worst ranked result as a loss', () => {
  const league = games.find(game => game.id === 'league-of-legends')
  const valorant = games.find(game => game.id === 'valorant')
  const minecraft = games.find(game => game.id === 'minecraft')
  const available = [minecraft, valorant, league]
  const stats = summarizeGameStats(available, [
    completedRun(league, [true, false, undefined]),
    completedRun(valorant, [2, 3, 4]),
    completedRun(valorant, [4, 3, 2]),
  ])
  assert.deepEqual(stats.get(league.id), { played: 3, wins: 1, losses: 2 })
  assert.deepEqual(stats.get(valorant.id), { played: 6, wins: 4, losses: 2 })
  assert.equal(winRate(stats.get(minecraft.id)), undefined)
  assert.deepEqual(sortGames(available, stats, 'most-played', false), [valorant, league, minecraft])
  assert.deepEqual(sortGames(available, stats, 'highest-winrate', true), [minecraft, league, valorant])
})

test('ascension completion counts individual final objectives from matching stages', () => {
  const stage = (...marks) => ({ outcomes: marks.map(passed => ({ passed })) })
  const excluded = stage(true, true)
  const history = [
    { ascension: 0, results: [stage(true, false, true), excluded] },
    { ascension: 5, results: [stage(false)] },
    { ascension: 0, results: [stage(true)] },
  ]
  const counts = objectiveCountsByAscension(history, result => result !== excluded)
  assert.deepEqual(counts[0], { completed: 3, attempted: 4 })
  assert.deepEqual(counts[2], { completed: 0, attempted: 0 })
  assert.deepEqual(counts[5], { completed: 0, attempted: 1 })
})

test('game stats use the primary objective pass or fail for ordinary games', () => {
  const minecraft = games.find(game => game.id === 'minecraft')
  const stats = summarizeGameStats([minecraft], [completedRun(minecraft, [true, false, true])])
  assert.deepEqual(stats.get(minecraft.id), { played: 3, wins: 2, losses: 1 })
  assert.equal(winRate(stats.get(minecraft.id)), 2 / 3)
})
