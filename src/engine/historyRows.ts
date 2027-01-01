import type { Entry } from '../stores/saves.ts'

export const columns = ['Score', 'Stages', 'Ascension', 'Mode', 'Date'] as const
export type Column = typeof columns[number]

function value(run: Entry, column: Column) {
  switch (column) {
    case 'Score': return run.score.total
    case 'Stages': return run.length
    case 'Ascension': return run.ascension
    case 'Mode': return run.strippedMode ? 1 : 0
    case 'Date': return run.finished
  }
}

export function historyRows(history: Entry[], lengths: string[], ascensions: string[], modes: string[],
  column: Column, descending: boolean) {
  return history.filter(run =>
    (!lengths.length || lengths.includes(String(run.length))) &&
    (!ascensions.length || ascensions.includes(String(run.ascension))) &&
    (!modes.length || modes.includes(run.strippedMode ? 'stripped' : 'standard')))
    .sort((a, b) => (descending ? -1 : 1) * (value(a, column) - value(b, column)) || b.finished - a.finished)
}
