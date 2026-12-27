import { GRID_SIZE } from '../core/board'
import type { SolverResult } from '../core/solver'
import type { BoardRefs } from './dom'
import { computeSolverResult, estimatesByIndex, recommendedHighlightSet } from './solverView'
import type { UiState } from './state'

export function render(refs: BoardRefs, ui: UiState): SolverResult | null {
  const { game } = ui

  refs.levelLabel.textContent = `Lv. ${game.level}`
  refs.totalCoinsLabel.textContent = String(game.totalCoins).padStart(5, '0')
  refs.roundCoinsLabel.textContent = String(game.status === 'lost' ? 0 : game.roundCoins).padStart(5, '0')

  refs.quitButton.disabled = game.status !== 'playing'
  refs.memoButton.classList.toggle('active', ui.mode === 'memo')
  refs.solverButton.classList.toggle('active', ui.solverVisible)
  refs.tilesContainer.classList.toggle('mode-memo', ui.mode === 'memo')
  refs.tilesContainer.classList.toggle('solver-visible', ui.solverVisible)

  for (let r = 0; r < GRID_SIZE; r++) {
    refs.rowHints[r].sum.textContent = String(game.board.rowHints[r].sum)
    refs.rowHints[r].voltorbs.textContent = String(game.board.rowHints[r].voltorbs)
  }
  for (let c = 0; c < GRID_SIZE; c++) {
    refs.colHints[c].sum.textContent = String(game.board.colHints[c].sum)
    refs.colHints[c].voltorbs.textContent = String(game.board.colHints[c].voltorbs)
  }

  const result = computeSolverResult(ui)
  const estimates = result && ui.solverVisible ? estimatesByIndex(result) : null
  const recommended = estimates ? recommendedHighlightSet(estimates) : null

  for (let i = 0; i < refs.tiles.length; i++) {
    const tile = refs.tiles[i]
    const flipped = game.flipped[i]

    tile.root.classList.toggle('flipped', flipped)
    tile.root.disabled = flipped || game.status !== 'playing'

    if (flipped) {
      const value = game.board.cells[i]
      tile.valueNumber.textContent = value === 0 ? '' : String(value)
      tile.root.classList.toggle('is-voltorb', value === 0)
    }

    for (const value of [0, 1, 2, 3] as const) {
      tile.memoMarks[value].classList.toggle('marked', !flipped && ui.memos[i].has(value))
    }

    const estimate = !flipped ? estimates?.get(i) : undefined
    tile.solverPercent.textContent = estimate ? `${Math.round(estimate.pVoltorb * 100)}%` : ''
    tile.root.classList.toggle('recommended', !flipped && (recommended?.has(i) ?? false))
  }

  if (ui.animatingIndices.size === 0 && game.status !== 'playing') {
    refs.overlay.classList.add('visible')
    renderOverlay(refs, game.status, game.roundCoins)
  } else {
    refs.overlay.classList.remove('visible')
  }

  return result
}

function renderOverlay(refs: BoardRefs, status: 'won' | 'lost' | 'quit', roundCoins: number): void {
  if (status === 'won') {
    refs.overlayTitle.textContent = 'Level clear!'
    refs.overlayDetail.textContent = `+${roundCoins} coins banked`
    refs.continueButton.textContent = 'Next level'
  } else if (status === 'lost') {
    refs.overlayTitle.textContent = 'Voltorb!'
    refs.overlayDetail.textContent = 'Round lost, no coins banked'
    refs.continueButton.textContent = 'Try again'
  } else {
    refs.overlayTitle.textContent = 'Round ended'
    refs.overlayDetail.textContent = `+${roundCoins} coins banked`
    refs.continueButton.textContent = 'Continue'
  }
}
