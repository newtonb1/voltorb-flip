import { describe, expect, it } from 'vitest'
import {
  cycleKnownValue,
  emptySolverTool,
  parseHintField,
  trySolve,
  type SolverToolState,
} from '../../src/ui/solverToolState'

describe('cycleKnownValue', () => {
  it('cycles null -> 1 -> 2 -> 3 -> Voltorb -> null', () => {
    let value: 0 | 1 | 2 | 3 | null = null
    const sequence = [1, 2, 3, 0, null]
    for (const expected of sequence) {
      value = cycleKnownValue(value)
      expect(value).toBe(expected)
    }
  })
})

describe('parseHintField', () => {
  it('reads an empty or whitespace-only field as unset', () => {
    expect(parseHintField('')).toBeNull()
    expect(parseHintField('   ')).toBeNull()
  })

  it('parses a valid number', () => {
    expect(parseHintField('7')).toBe(7)
    expect(parseHintField('0')).toBe(0)
  })

  it('reads invalid input as unset rather than throwing', () => {
    expect(parseHintField('abc')).toBeNull()
  })
})

describe('trySolve', () => {
  it('returns null before any clues are entered (all-zero hints are self-contradictory)', () => {
    expect(trySolve(emptySolverTool())).toBeNull()
  })

  it('solves a fully-determined all-ones board entered by hand', () => {
    const allOnes = { sum: 5, voltorbs: 0 }
    const tool: SolverToolState = {
      rowHints: Array(5).fill(allOnes),
      colHints: Array(5).fill(allOnes),
      known: Array(25).fill(null),
    }

    const result = trySolve(tool)
    expect(result).not.toBeNull()
    expect(result!.consistentGrids).toBe(1)
    for (const estimate of result!.estimates) {
      expect(estimate.distribution).toEqual([0, 1, 0, 0])
    }
  })

  it('respects known cells already marked by the user', () => {
    // Same swap-ambiguity fixture used in the core solver tests: two grids remain
    // consistent, and the two unknown cells split 50/50 between values 1 and 2.
    const tool: SolverToolState = {
      rowHints: [
        { sum: 8, voltorbs: 0 },
        { sum: 5, voltorbs: 0 },
        { sum: 7, voltorbs: 0 },
        { sum: 5, voltorbs: 0 },
        { sum: 5, voltorbs: 0 },
      ],
      colHints: [
        { sum: 6, voltorbs: 0 },
        { sum: 6, voltorbs: 0 },
        { sum: 6, voltorbs: 0 },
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

    const result = trySolve(tool)
    expect(result).not.toBeNull()
    expect(result!.consistentGrids).toBe(2)
    for (const index of [1, 2, 11, 12]) {
      const estimate = result!.estimates.find((e) => e.index === index)!
      expect(estimate.distribution).toEqual([0, 0.5, 0.5, 0])
    }
  })
})
