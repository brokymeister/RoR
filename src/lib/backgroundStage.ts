import type { Run } from '../engine/run'

export function backgroundStage(run: Run) {
  const completed = run.results.length
  if (run.phase.kind === 'stage') {
    const stage = run.stages[completed]
    if (stage?.revealedSlots) return stage
    if (!run.pendingGift) return undefined
  }
  return run.stages[completed - 1]
}
