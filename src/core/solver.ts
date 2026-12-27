import { CELL_COUNT, GRID_SIZE, type CellValue, type Hint } from './board'
import type { GameState } from './game'

const VALUES: readonly CellValue[] = [0, 1, 2, 3]

export interface SolverInput {
  rowHints: readonly Hint[]
  colHints: readonly Hint[]
  known: readonly (CellValue | null)[] // length 25, null = unflipped
}

export interface TileEstimate {
  index: number
  pVoltorb: number
  distribution: readonly [number, number, number, number] // indexed by CellValue
}

export interface SolverResult {
  estimates: readonly TileEstimate[] // one per unflipped tile
  consistentGrids: number
  recommendation: readonly number[] // tile indices, best move first
}

export function solverInputFromState(state: GameState): SolverInput {
  return {
    rowHints: state.board.rowHints,
    colHints: state.board.colHints,
    known: state.board.cells.map((value, i) => (state.flipped[i] ? value : null)),
  }
}

export function solve(input: SolverInput): SolverResult {
  const { rowHints, colHints, known } = input

  const candidatesByRow = Array.from({ length: GRID_SIZE }, (_, row) =>
    rowCandidates(known.slice(row * GRID_SIZE, row * GRID_SIZE + GRID_SIZE), rowHints[row]),
  )

  const counts: [number, number, number, number][] = Array.from({ length: CELL_COUNT }, () => [0, 0, 0, 0])
  let consistentGrids = 0

  const colSum = new Array<number>(GRID_SIZE).fill(0)
  const colVoltorbs = new Array<number>(GRID_SIZE).fill(0)
  const chosenRows: CellValue[][] = []

  function dfs(row: number): void {
    if (row === GRID_SIZE) {
      consistentGrids++
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          counts[r * GRID_SIZE + c][chosenRows[r][c]]++
        }
      }
      return
    }

    const rowsRemaining = GRID_SIZE - row - 1
    for (const candidate of candidatesByRow[row]) {
      // Checking column feasibility after every row (not just at the last row) is what
      // keeps this tractable: it prunes whole subtrees before they're ever expanded.
      if (!fitsColumns(candidate, colSum, colVoltorbs, colHints, rowsRemaining)) continue

      applyColumns(candidate, colSum, colVoltorbs, 1)
      chosenRows.push(candidate)
      dfs(row + 1)
      chosenRows.pop()
      applyColumns(candidate, colSum, colVoltorbs, -1)
    }
  }

  dfs(0)

  if (consistentGrids === 0) {
    throw new Error('no grid is consistent with the given hints and known cells')
  }

  const estimates: TileEstimate[] = []
  for (let i = 0; i < CELL_COUNT; i++) {
    if (known[i] !== null) continue
    const [c0, c1, c2, c3] = counts[i]
    estimates.push({
      index: i,
      pVoltorb: c0 / consistentGrids,
      distribution: [c0 / consistentGrids, c1 / consistentGrids, c2 / consistentGrids, c3 / consistentGrids],
    })
  }

  return { estimates, consistentGrids, recommendation: recommend(estimates) }
}

function rowCandidates(known: readonly (CellValue | null)[], hint: Hint): CellValue[][] {
  const results: CellValue[][] = []
  const row: CellValue[] = [0, 0, 0, 0, 0]

  function backtrack(pos: number, sum: number, voltorbs: number): void {
    if (sum > hint.sum || voltorbs > hint.voltorbs) return
    const remaining = GRID_SIZE - pos
    if (sum + 3 * remaining < hint.sum || voltorbs + remaining < hint.voltorbs) return

    if (pos === GRID_SIZE) {
      results.push(row.slice() as CellValue[])
      return
    }

    const fixed = known[pos]
    if (fixed !== null) {
      row[pos] = fixed
      backtrack(pos + 1, sum + fixed, voltorbs + (fixed === 0 ? 1 : 0))
      return
    }

    for (const value of VALUES) {
      row[pos] = value
      backtrack(pos + 1, sum + value, voltorbs + (value === 0 ? 1 : 0))
    }
  }

  backtrack(0, 0, 0)
  return results
}

function fitsColumns(
  candidate: readonly CellValue[],
  colSum: readonly number[],
  colVoltorbs: readonly number[],
  colHints: readonly Hint[],
  rowsRemaining: number,
): boolean {
  for (let c = 0; c < GRID_SIZE; c++) {
    const sum = colSum[c] + candidate[c]
    const voltorbs = colVoltorbs[c] + (candidate[c] === 0 ? 1 : 0)
    if (sum > colHints[c].sum || voltorbs > colHints[c].voltorbs) return false
    if (sum + 3 * rowsRemaining < colHints[c].sum || voltorbs + rowsRemaining < colHints[c].voltorbs) return false
  }
  return true
}

function applyColumns(candidate: readonly CellValue[], colSum: number[], colVoltorbs: number[], sign: 1 | -1): void {
  for (let c = 0; c < GRID_SIZE; c++) {
    colSum[c] += sign * candidate[c]
    colVoltorbs[c] += sign * (candidate[c] === 0 ? 1 : 0)
  }
}

function recommend(estimates: readonly TileEstimate[]): number[] {
  const safe = estimates.filter((e) => e.pVoltorb === 0)
  const ranked = safe.length > 0 ? safe : estimates
  return ranked
    .slice()
    .sort((a, b) => {
      if (safe.length > 0) {
        const aMultiplier = a.distribution[2] + a.distribution[3]
        const bMultiplier = b.distribution[2] + b.distribution[3]
        return bMultiplier - aMultiplier
      }
      return a.pVoltorb - b.pVoltorb
    })
    .map((e) => e.index)
}
