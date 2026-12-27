import { describe, expect, it } from 'vitest'
import type { CellValue, Hint } from '../../src/core/board'
import { generateBoard } from '../../src/core/board'
import { createGame, flipCell } from '../../src/core/game'
import { solve, solverInputFromState, type SolverInput } from '../../src/core/solver'

const ALL_ONES_HINT: Hint = { sum: 5, voltorbs: 0 }

// Two rows each have two unknown cells whose true values are {1,2} in some order.
// Swapping which row gets which value leaves every row and column sum unchanged,
// so exactly 2 grids are consistent — a hand-checkable case with a genuine 50/50 split.
function swapAmbiguityInput(unknownValues: readonly [CellValue, CellValue]): SolverInput {
  const [v0, v1] = unknownValues
  const pairSum = v0 + v1
  const pairVoltorbs = (v0 === 0 ? 1 : 0) + (v1 === 0 ? 1 : 0)

  return {
    rowHints: [
      { sum: 5 + pairSum, voltorbs: pairVoltorbs }, // row 0: 1, ?, ?, 3, 1
      ALL_ONES_HINT, // row 1: fixed
      { sum: 4 + pairSum, voltorbs: pairVoltorbs }, // row 2: 2, ?, ?, 1, 1
      ALL_ONES_HINT, // row 3: fixed
      ALL_ONES_HINT, // row 4: fixed
    ],
    colHints: [
      { sum: 6, voltorbs: 0 },
      { sum: 3 + pairSum, voltorbs: pairVoltorbs },
      { sum: 3 + pairSum, voltorbs: pairVoltorbs },
      { sum: 7, voltorbs: 0 },
      { sum: 5, voltorbs: 0 },
    ],
    known: [
      1, null, null, 3, 1, //
      1, 1, 1, 1, 1, //
      2, null, null, 1, 1, //
      1, 1, 1, 1, 1, //
      1, 1, 1, 1, 1,
    ],
  }
}

describe('solve', () => {
  it('marks every tile in a 0-voltorb row as safe', () => {
    const result = solve(swapAmbiguityInput([1, 2]))
    const rowZeroAndTwoIndices = [1, 2, 11, 12]
    for (const index of rowZeroAndTwoIndices) {
      const estimate = result.estimates.find((e) => e.index === index)!
      expect(estimate.pVoltorb).toBe(0)
    }
  })

  it('gives exact probabilities for a fully-determined board', () => {
    const result = solve({
      rowHints: Array(5).fill(ALL_ONES_HINT),
      colHints: Array(5).fill(ALL_ONES_HINT),
      known: Array(25).fill(null),
    })

    expect(result.consistentGrids).toBe(1)
    expect(result.estimates).toHaveLength(25)
    for (const estimate of result.estimates) {
      expect(estimate.pVoltorb).toBe(0)
      expect(estimate.distribution).toEqual([0, 1, 0, 0])
    }
  })

  it('matches a hand-checked swap-ambiguity case: exactly 2 grids, 50/50 split', () => {
    const result = solve(swapAmbiguityInput([1, 2]))

    expect(result.consistentGrids).toBe(2)
    for (const index of [1, 2, 11, 12]) {
      const estimate = result.estimates.find((e) => e.index === index)!
      expect(estimate.distribution).toEqual([0, 0.5, 0.5, 0])
    }
    // all four safe tiles are equally likely to be x2/x3, so all are recommended
    expect(new Set(result.recommendation)).toEqual(new Set([1, 2, 11, 12]))
  })

  it('recommends by lowest P(Voltorb) when no tile is safe', () => {
    // Same swap structure, but the ambiguous values are {0 (voltorb), 2} instead of {1, 2}:
    // every unknown cell is a voltorb in exactly one of the 2 consistent grids.
    const result = solve(swapAmbiguityInput([0, 2]))

    expect(result.consistentGrids).toBe(2)
    const unknownIndices = [1, 2, 11, 12]
    for (const index of unknownIndices) {
      const estimate = result.estimates.find((e) => e.index === index)!
      expect(estimate.pVoltorb).toBe(0.5)
    }
    expect(result.estimates.some((e) => e.pVoltorb === 0)).toBe(false)
    expect(new Set(result.recommendation)).toEqual(new Set(unknownIndices))
  })

  it('produces a valid probability distribution for a full, freshly-dealt board', () => {
    // Worst case for the DFS: nothing is known yet, so every row's full candidate
    // set is live and column pruning is the only thing keeping this tractable.
    const board = generateBoard(1)
    const result = solve({
      rowHints: board.rowHints,
      colHints: board.colHints,
      known: Array(25).fill(null),
    })

    expect(result.consistentGrids).toBeGreaterThan(0)
    expect(result.estimates).toHaveLength(25)
    for (const estimate of result.estimates) {
      const total = estimate.distribution.reduce((a, b) => a + b, 0)
      expect(total).toBeCloseTo(1)
      expect(estimate.pVoltorb).toBeCloseTo(estimate.distribution[0])
    }
    expect(result.recommendation.length).toBeGreaterThan(0)
  })
})

describe('solverInputFromState', () => {
  it('reveals only flipped cells and carries the board hints through', () => {
    let state = createGame(1, 0, () => 0)
    state = flipCell(state, 0)

    const input = solverInputFromState(state)

    expect(input.rowHints).toBe(state.board.rowHints)
    expect(input.colHints).toBe(state.board.colHints)
    expect(input.known[0]).toBe(state.board.cells[0])
    expect(input.known.filter((v) => v !== null)).toHaveLength(1)
  })
})
