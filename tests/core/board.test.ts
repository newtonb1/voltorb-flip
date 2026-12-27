import { describe, expect, it } from 'vitest'
import { computeHints, countDeadLines, generateBoard, isLineDead, type CellValue } from '../../src/core/board'
import { LEVELS, onesCount } from '../../src/core/levels'

describe('computeHints', () => {
  it('sums multipliers and counts voltorbs per row and column', () => {
    // 5x5 grid, row-major. Row 0: 0,1,2,3,0 -> sum 6, voltorbs 2
    const cells: CellValue[] = [
      0, 1, 2, 3, 0,
      1, 1, 1, 1, 1,
      2, 2, 2, 2, 2,
      3, 0, 3, 0, 3,
      1, 2, 3, 0, 1,
    ]
    const { rowHints, colHints } = computeHints(cells)

    expect(rowHints).toEqual([
      { sum: 6, voltorbs: 2 },
      { sum: 5, voltorbs: 0 },
      { sum: 10, voltorbs: 0 },
      { sum: 9, voltorbs: 2 },
      { sum: 7, voltorbs: 1 },
    ])

    // Column 0: 0,1,2,3,1 -> sum 7, voltorbs 1
    expect(colHints[0]).toEqual({ sum: 7, voltorbs: 1 })
    // Column 3: 3,1,2,0,0 -> sum 6, voltorbs 2
    expect(colHints[3]).toEqual({ sum: 6, voltorbs: 2 })
  })
})

describe('generateBoard', () => {
  it('produces hints consistent with its own cells', () => {
    for (let level = 1; level <= 8; level++) {
      const board = generateBoard(level)
      const expected = computeHints(board.cells)
      expect(board.rowHints).toEqual(expected.rowHints)
      expect(board.colHints).toEqual(expected.colHints)
    }
  })

  it('lays out exactly one of the level configs worth of tiles', () => {
    for (let level = 1; level <= 8; level++) {
      const board = generateBoard(level)
      const voltorbs = board.cells.filter((c) => c === 0).length
      const twos = board.cells.filter((c) => c === 2).length
      const threes = board.cells.filter((c) => c === 3).length

      const matches = LEVELS[level - 1].some(
        (config) => config.voltorbs === voltorbs && config.twos === twos && config.threes === threes,
      )
      expect(matches).toBe(true)

      const config = LEVELS[level - 1].find(
        (c) => c.voltorbs === voltorbs && c.twos === twos && c.threes === threes,
      )!
      expect(board.cells.filter((c) => c === 1).length).toBe(onesCount(config))
      expect(board.cells).toHaveLength(25)
    }
  })

  it('picks a config using the provided rng', () => {
    const board = generateBoard(1, () => 0) // rng() = 0 always picks configs[0]
    const voltorbs = board.cells.filter((c) => c === 0).length
    expect(voltorbs).toBe(LEVELS[0][0].voltorbs)
  })
})

describe('isLineDead', () => {
  it('is dead from the hint alone when the sum equals the minimum possible (elimination rule)', () => {
    // 5 non-voltorb cells summing to exactly 5 (the minimum, all must be 1s) — nothing flipped yet
    expect(isLineDead({ sum: 5, voltorbs: 0 }, [null, null, null, null, null])).toBe(true)
    // 4 non-voltorb cells (1 voltorb) summing to exactly 4 — same reasoning
    expect(isLineDead({ sum: 4, voltorbs: 1 }, [null, null, null, null, null])).toBe(true)
  })

  it('is not dead when the sum leaves room for a ×2/×3', () => {
    // 5 non-voltorb cells summing to 6 — at least one must be >1
    expect(isLineDead({ sum: 6, voltorbs: 0 }, [null, null, null, null, null])).toBe(false)
  })

  it('becomes dead mid-game once every ×2/×3 in the line has been flipped', () => {
    // true line is [Voltorb, Voltorb, 1, 3, 3] -> hint {sum: 7, voltorbs: 2}
    const hint = { sum: 7, voltorbs: 2 }

    // only the "1" found so far: two ×3s are still out there
    expect(isLineDead(hint, [null, null, 1, null, null])).toBe(false)

    // both ×3s found: nothing but the ×1 and the voltorbs remain — dead
    expect(isLineDead(hint, [null, null, null, 3, 3])).toBe(true)
  })

  it('is unaffected by finding a Voltorb (that alone never changes dead/alive status)', () => {
    const hint = { sum: 7, voltorbs: 2 }
    // same "not dead" line as above, but with one of the two Voltorbs also found
    expect(isLineDead(hint, [0, null, 1, null, null])).toBe(false)
  })
})

describe('countDeadLines', () => {
  it('counts all 10 lines as dead on a fully-known all-ones board', () => {
    const cells: CellValue[] = Array(25).fill(1)
    const { rowHints, colHints } = computeHints(cells)
    expect(countDeadLines(rowHints, colHints, cells)).toBe(10)
  })

  it('counts zero dead lines when every line still has room for a ×2/×3', () => {
    // an all-×2 board: every row and column sums to 10 over 5 cells, well above the
    // minimum-possible 5 — none of them can be dead, known or not
    const cells: CellValue[] = Array(25).fill(2)
    const { rowHints, colHints } = computeHints(cells)
    expect(countDeadLines(rowHints, colHints, Array(25).fill(null))).toBe(0)
  })
})
