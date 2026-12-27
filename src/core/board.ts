import { LEVELS, onesCount, type LevelConfig } from './levels'

export const GRID_SIZE = 5
export const CELL_COUNT = GRID_SIZE * GRID_SIZE

export type CellValue = 0 | 1 | 2 | 3 // 0 = Voltorb

export interface Hint {
  sum: number
  voltorbs: number
}

export interface Board {
  cells: readonly CellValue[]
  rowHints: readonly Hint[]
  colHints: readonly Hint[]
}

export function computeHints(cells: readonly CellValue[]): {
  rowHints: Hint[]
  colHints: Hint[]
} {
  const rowHints: Hint[] = []
  const colHints: Hint[] = []
  for (let i = 0; i < GRID_SIZE; i++) {
    rowHints.push(hintFor(rowCells(cells, i)))
    colHints.push(hintFor(colCells(cells, i)))
  }
  return { rowHints, colHints }
}

function rowCells(cells: readonly CellValue[], row: number): CellValue[] {
  return cells.slice(row * GRID_SIZE, row * GRID_SIZE + GRID_SIZE)
}

function colCells(cells: readonly CellValue[], col: number): CellValue[] {
  return Array.from({ length: GRID_SIZE }, (_, row) => cells[row * GRID_SIZE + col])
}

function hintFor(cells: readonly CellValue[]): Hint {
  return {
    sum: cells.reduce((total: number, value) => total + value, 0),
    voltorbs: cells.filter((value) => value === 0).length,
  }
}

export function generateBoard(level: number, rng: () => number = Math.random): Board {
  const configs = LEVELS[level - 1]
  const config = configs[Math.floor(rng() * configs.length)]
  const cells = layoutCells(config, rng)
  const { rowHints, colHints } = computeHints(cells)
  return { cells, rowHints, colHints }
}

function layoutCells(config: LevelConfig, rng: () => number): CellValue[] {
  const cells: CellValue[] = [
    ...Array<CellValue>(config.voltorbs).fill(0),
    ...Array<CellValue>(onesCount(config)).fill(1),
    ...Array<CellValue>(config.twos).fill(2),
    ...Array<CellValue>(config.threes).fill(3),
  ]
  shuffle(cells, rng)
  return cells
}

function shuffle<T>(values: T[], rng: () => number): void {
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const temp = values[i]
    values[i] = values[j]
    values[j] = temp
  }
}

// A line (row or column) is "dead" once every remaining unflipped, not-yet-found-Voltorb
// cell in it is forced to be a ×1: winning only requires ×2/×3, so a dead line has
// nothing left worth the risk of flipping. Equivalent identity: a line's known hint
// (voltorbs, sum) satisfies voltorbs + sum - 5 = (×2s in it) + 2×(×3s in it) — so once
// every ×2/×3 in the line has been flipped, the left side stops exceeding the right.
export function isLineDead(hint: Hint, line: readonly (CellValue | null)[]): boolean {
  const unflippedCount = line.filter((c) => c === null).length
  const remainingVoltorbs = hint.voltorbs - line.filter((c) => c === 0).length
  const flippedSum = line.reduce((sum: number, c) => sum + (c !== null && c !== 0 ? c : 0), 0)
  const remainingSum = hint.sum - flippedSum
  return remainingSum === unflippedCount - remainingVoltorbs
}

export function countDeadLines(
  rowHints: readonly Hint[],
  colHints: readonly Hint[],
  known: readonly (CellValue | null)[],
): number {
  let count = 0
  for (let r = 0; r < GRID_SIZE; r++) {
    if (isLineDead(rowHints[r], known.slice(r * GRID_SIZE, r * GRID_SIZE + GRID_SIZE))) count++
  }
  for (let c = 0; c < GRID_SIZE; c++) {
    const column = Array.from({ length: GRID_SIZE }, (_, r) => known[r * GRID_SIZE + c])
    if (isLineDead(colHints[c], column)) count++
  }
  return count
}
