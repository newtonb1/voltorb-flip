import { CELL_COUNT, GRID_SIZE, type CellValue } from '../core/board'
import { solve, type SolverInput, type SolverResult } from '../core/solver'

// sum/voltorbs are null when the field hasn't been touched yet — distinct from an
// explicitly-entered 0, which must survive re-render instead of reverting to blank.
export interface PartialHint {
  sum: number | null
  voltorbs: number | null
}

export interface SolverToolState {
  rowHints: readonly PartialHint[] // length GRID_SIZE, user-entered
  colHints: readonly PartialHint[] // length GRID_SIZE, user-entered
  known: readonly (CellValue | null)[] // length CELL_COUNT, user-tapped
}

export function emptySolverTool(): SolverToolState {
  return {
    rowHints: Array.from({ length: GRID_SIZE }, () => ({ sum: null, voltorbs: null })),
    colHints: Array.from({ length: GRID_SIZE }, () => ({ sum: null, voltorbs: null })),
    known: Array(CELL_COUNT).fill(null),
  }
}

// null -> 1 -> 2 -> 3 -> Voltorb -> null
export function cycleKnownValue(current: CellValue | null): CellValue | null {
  if (current === null) return 1
  if (current === 1) return 2
  if (current === 2) return 3
  if (current === 3) return 0
  return null
}

// An empty/invalid field reads as "not entered yet" (null), not zero.
export function parseHintField(raw: string): number | null {
  if (raw.trim() === '') return null
  const n = Number(raw)
  return Number.isFinite(n) ? n : null
}

// Unset fields (null) read as 0 for solving purposes — an unentered clue can't yet rule
// anything out.
export function toSolverInput(tool: SolverToolState): SolverInput {
  return {
    rowHints: tool.rowHints.map((h) => ({ sum: h.sum ?? 0, voltorbs: h.voltorbs ?? 0 })),
    colHints: tool.colHints.map((h) => ({ sum: h.sum ?? 0, voltorbs: h.voltorbs ?? 0 })),
    known: tool.known,
  }
}

// solve() throws when no grid is consistent with the given clues — an expected outcome
// here, since these clues come straight from user input (partial entry, typos). This is
// the boundary where that gets turned into a UI-friendly "no result yet".
export function trySolve(tool: SolverToolState): SolverResult | null {
  try {
    return solve(toSolverInput(tool))
  } catch {
    return null
  }
}
