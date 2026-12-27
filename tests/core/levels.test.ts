import { describe, expect, it } from 'vitest'
import { LEVELS, onesCount, payout } from '../../src/core/levels'

describe('levels', () => {
  it('has 8 levels of 5 configs each', () => {
    expect(LEVELS).toHaveLength(8)
    for (const configs of LEVELS) {
      expect(configs).toHaveLength(5)
    }
  })

  it('derives ones count so the grid totals 25 cells', () => {
    for (const configs of LEVELS) {
      for (const config of configs) {
        const ones = onesCount(config)
        expect(ones + config.twos + config.threes + config.voltorbs).toBe(25)
      }
    }
  })

  it('derives payout as 2^twos * 3^threes', () => {
    expect(payout({ twos: 3, threes: 1, voltorbs: 6 })).toBe(2 ** 3 * 3 ** 1)
    expect(payout({ twos: 0, threes: 7, voltorbs: 10 })).toBe(2187) // level 8, 0/7/10
    expect(payout({ twos: 9, threes: 0, voltorbs: 10 })).toBe(512) // level 5, 9/0/10
  })
})
