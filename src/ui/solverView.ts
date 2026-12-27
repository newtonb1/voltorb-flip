import { solve, solverInputFromState, type SolverResult, type TileEstimate } from '../core/solver'
import type { UiState } from './state'

// Always computed while a round is in progress — the explainer panel is a permanent
// fixture, independent of the on-board overlay toggle (see `ui.solverVisible`, which
// only gates whether per-tile percentages/highlights are drawn on the board itself).
export function computeSolverResult(ui: UiState): SolverResult | null {
  if (ui.game.status !== 'playing') return null
  return solve(solverInputFromState(ui.game))
}

export function estimatesByIndex(result: SolverResult): Map<number, TileEstimate> {
  return new Map(result.estimates.map((e) => [e.index, e]))
}

export function recommendedHighlightSet(estimates: Map<number, TileEstimate>): ReadonlySet<number> {
  const values = [...estimates.values()]
  const safe = values.filter((e) => e.pVoltorb === 0)
  if (safe.length > 0) return new Set(safe.map((e) => e.index))

  const minPVoltorb = Math.min(...values.map((e) => e.pVoltorb))
  return new Set(values.filter((e) => e.pVoltorb === minPVoltorb).map((e) => e.index))
}
