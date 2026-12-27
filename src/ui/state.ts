import { CELL_COUNT, type CellValue } from '../core/board'
import type { GameState } from '../core/game'

export type InputMode = 'flip' | 'memo'

export interface UiState {
  game: GameState
  memos: readonly ReadonlySet<CellValue>[] // length CELL_COUNT, marks per unflipped tile
  mode: InputMode
  solverVisible: boolean
  animatingIndices: ReadonlySet<number> // tiles mid-flip; purely visual, doesn't gate input
}

export function emptyMemos(): ReadonlySet<CellValue>[] {
  return Array.from({ length: CELL_COUNT }, () => new Set<CellValue>())
}
