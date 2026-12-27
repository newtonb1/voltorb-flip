import { CELL_COUNT, generateBoard, type Board } from './board'

export type GameStatus = 'playing' | 'won' | 'lost' | 'quit'

export interface GameState {
  level: number
  board: Board
  flipped: readonly boolean[]
  roundCoins: number
  totalCoins: number
  status: GameStatus
}

export function createGame(level: number, totalCoins = 0, rng: () => number = Math.random): GameState {
  return {
    level,
    board: generateBoard(level, rng),
    flipped: Array(CELL_COUNT).fill(false),
    roundCoins: 0,
    totalCoins,
    status: 'playing',
  }
}

export function flipCell(state: GameState, index: number): GameState {
  if (state.status !== 'playing') throw new Error('cannot flip: round is over')
  if (state.flipped[index]) throw new Error('cannot flip: tile already flipped')

  const flipped = state.flipped.slice()
  flipped[index] = true

  const value = state.board.cells[index]

  if (value === 0) {
    return { ...state, flipped, status: 'lost' }
  }

  const priorMultiplierFlips = state.flipped.filter((f, i) => f && state.board.cells[i] !== 0).length
  const roundCoins = priorMultiplierFlips === 0 ? value : state.roundCoins * value

  const totalTwosThrees = state.board.cells.filter((c) => c === 2 || c === 3).length
  const flippedTwosThrees = countFlippedMultipliers({ ...state, flipped })

  if (flippedTwosThrees === totalTwosThrees) {
    return { ...state, flipped, roundCoins, totalCoins: state.totalCoins + roundCoins, status: 'won' }
  }

  return { ...state, flipped, roundCoins, status: 'playing' }
}

export function quitGame(state: GameState): GameState {
  if (state.status !== 'playing') throw new Error('cannot quit: round is over')
  return { ...state, totalCoins: state.totalCoins + state.roundCoins, status: 'quit' }
}

export function countFlippedMultipliers(state: GameState): number {
  return state.flipped.filter((f, i) => f && (state.board.cells[i] === 2 || state.board.cells[i] === 3)).length
}

export function levelAfterWin(level: number): number {
  return Math.min(level + 1, 8)
}

export function levelAfterLoss(level: number, flippedMultipliers: number): number {
  return Math.max(1, Math.min(flippedMultipliers, level))
}

export function nextLevel(state: GameState): number {
  if (state.status === 'won') return levelAfterWin(state.level)
  if (state.status === 'lost') return levelAfterLoss(state.level, countFlippedMultipliers(state))
  if (state.status === 'quit') return state.level
  throw new Error('cannot compute next level: round is still in progress')
}
