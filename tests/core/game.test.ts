import { describe, expect, it } from 'vitest'
import { computeHints, type Board, type CellValue } from '../../src/core/board'
import {
  countFlippedMultipliers,
  createGame,
  flipCell,
  levelAfterLoss,
  levelAfterWin,
  nextLevel,
  quitGame,
  type GameState,
} from '../../src/core/game'

function boardOf(cells: CellValue[]): Board {
  const { rowHints, colHints } = computeHints(cells)
  return { cells, rowHints, colHints }
}

function stateWith(cells: CellValue[], level = 1): GameState {
  return {
    level,
    board: boardOf(cells),
    flipped: Array(25).fill(false),
    roundCoins: 0,
    totalCoins: 0,
    status: 'playing',
  }
}

// index 0 = x2, index 1 = x3, rest are x1
const NO_VOLTORB_CELLS: CellValue[] = [2, 3, ...Array<CellValue>(23).fill(1)]

describe('flipCell', () => {
  it('sets the running total from the first multiplier, then multiplies', () => {
    let state = stateWith(NO_VOLTORB_CELLS)
    state = flipCell(state, 2) // x1
    expect(state.roundCoins).toBe(1)
    state = flipCell(state, 0) // x2
    expect(state.roundCoins).toBe(2)
    state = flipCell(state, 1) // x3
    expect(state.roundCoins).toBe(6)
  })

  it('wins only once every x2/x3 has been flipped, not before', () => {
    let state = stateWith(NO_VOLTORB_CELLS)
    state = flipCell(state, 2) // x1, unrelated to win condition
    expect(state.status).toBe('playing')
    state = flipCell(state, 0) // one of two multipliers flipped
    expect(state.status).toBe('playing')
    state = flipCell(state, 1) // both multipliers now flipped
    expect(state.status).toBe('won')
    expect(state.totalCoins).toBe(state.roundCoins)
  })

  it('ends the round and forfeits coins when a voltorb is flipped', () => {
    const cells: CellValue[] = [0, 2, 3, ...Array<CellValue>(22).fill(1)]
    let state = stateWith(cells)
    state = flipCell(state, 1) // x2, roundCoins = 2
    expect(state.roundCoins).toBe(2)
    state = flipCell(state, 0) // voltorb
    expect(state.status).toBe('lost')
    expect(state.totalCoins).toBe(0)
  })

  it('throws when flipping an already-flipped tile', () => {
    let state = stateWith(NO_VOLTORB_CELLS)
    state = flipCell(state, 2)
    expect(() => flipCell(state, 2)).toThrow()
  })

  it('throws when flipping after the round has ended', () => {
    const cells: CellValue[] = [0, ...Array<CellValue>(24).fill(1)]
    const state = flipCell(stateWith(cells), 0) // voltorb ends the round
    expect(() => flipCell(state, 1)).toThrow()
  })
})

describe('quitGame', () => {
  it('banks the current round coins and ends the round', () => {
    let state = stateWith(NO_VOLTORB_CELLS)
    state = flipCell(state, 0) // x2, roundCoins = 2
    state = quitGame(state)
    expect(state.status).toBe('quit')
    expect(state.totalCoins).toBe(2)
  })

  it('throws when quitting a round that already ended', () => {
    let state = stateWith(NO_VOLTORB_CELLS)
    state = quitGame(state)
    expect(() => quitGame(state)).toThrow()
  })
})

describe('level progression', () => {
  it('advances one level on a win, capped at level 8', () => {
    expect(levelAfterWin(1)).toBe(2)
    expect(levelAfterWin(7)).toBe(8)
    expect(levelAfterWin(8)).toBe(8)
  })

  it('drops to the number of x2/x3 flipped on a loss, capped at the current level, min 1', () => {
    expect(levelAfterLoss(5, 3)).toBe(3)
    expect(levelAfterLoss(5, 0)).toBe(1)
    expect(levelAfterLoss(3, 10)).toBe(3) // can't exceed current level
  })

  it('nextLevel dispatches on the game outcome', () => {
    let won = stateWith(NO_VOLTORB_CELLS, 4)
    won = flipCell(won, 0)
    won = flipCell(won, 1)
    expect(nextLevel(won)).toBe(levelAfterWin(4))

    const cells: CellValue[] = [0, 2, 3, ...Array<CellValue>(22).fill(1)]
    let lost = stateWith(cells, 4)
    lost = flipCell(lost, 1) // one x2 flipped before hitting the voltorb
    lost = flipCell(lost, 0)
    expect(countFlippedMultipliers(lost)).toBe(1)
    expect(nextLevel(lost)).toBe(levelAfterLoss(4, 1))

    let quit = stateWith(NO_VOLTORB_CELLS, 4)
    quit = quitGame(quit)
    expect(nextLevel(quit)).toBe(4)

    const playing = stateWith(NO_VOLTORB_CELLS, 4)
    expect(() => nextLevel(playing)).toThrow()
  })
})

describe('createGame', () => {
  it('starts in a fresh, playable state', () => {
    const state = createGame(3, 100)
    expect(state.status).toBe('playing')
    expect(state.roundCoins).toBe(0)
    expect(state.totalCoins).toBe(100)
    expect(state.flipped.every((f) => f === false)).toBe(true)
    expect(state.board.cells).toHaveLength(25)
  })
})
