import test from 'node:test'
import assert from 'node:assert/strict'
import { historyRows } from '../src/engine/historyRows.ts'

const history = [
  { finished: 1, length: 5, ascension: 0, score: { total: 1202 } },
  { finished: 3, length: 4, ascension: 2, strippedMode: true, score: { total: 40 } },
  { finished: 2, length: 3, ascension: 5, strippedMode: true, score: { total: 700 } },
]

test('history sorts recorded values in both directions without changing saved runs', () => {
  const original = structuredClone(history)
  const orders = {
    Score: [3, 2, 1], Stages: [2, 3, 1], Ascension: [1, 3, 2], Mode: [1, 3, 2], Date: [1, 2, 3],
  }
  for (const [column, ascending] of Object.entries(orders)) {
    const ids = descending => historyRows(history, [], [], [], column, descending).map(run => run.finished)
    assert.deepEqual(ids(false), ascending)
    assert.deepEqual(ids(true), column === 'Mode' ? [3, 2, 1] : ascending.toReversed())
  }
  assert.deepEqual(history, original)
})

test('length selections combine with ascension and mode, including legacy standard runs', () => {
  assert.deepEqual(historyRows(history, ['3', '5'], [], [], 'Date', true), [history[2], history[0]])
  assert.deepEqual(historyRows(history, ['3', '5'], ['0'], ['standard'], 'Date', true), [history[0]])
  assert.deepEqual(historyRows(history, ['4'], ['5'], ['stripped'], 'Date', true), [])
})
