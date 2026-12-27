import { CELL_COUNT } from '../core/board'
import type { SolverResult } from '../core/solver'
import { estimatesByIndex, recommendedHighlightSet } from './solverView'
import { trySolve, type PartialHint, type SolverToolState } from './solverToolState'
import type { SolverToolRefs } from './solverToolDom'

export function renderSolverTool(refs: SolverToolRefs, tool: SolverToolState): SolverResult | null {
  for (let r = 0; r < refs.rowInputs.length; r++) {
    syncHintInputs(refs.rowInputs[r], tool.rowHints[r])
  }
  for (let c = 0; c < refs.colInputs.length; c++) {
    syncHintInputs(refs.colInputs[c], tool.colHints[c])
  }

  const result = trySolve(tool)
  const estimates = result ? estimatesByIndex(result) : null
  const recommended = estimates ? recommendedHighlightSet(estimates) : null

  for (let i = 0; i < CELL_COUNT; i++) {
    const cell = refs.cells[i]
    const value = tool.known[i]
    const known = value !== null

    cell.root.classList.toggle('known', known)

    if (known) {
      cell.valueNumber.textContent = value === 0 ? '' : String(value)
      cell.root.classList.toggle('is-voltorb', value === 0)
    }

    const estimate = !known ? estimates?.get(i) : undefined
    cell.solverPercent.textContent = estimate ? `${Math.round(estimate.pVoltorb * 100)}%` : ''
    cell.root.classList.toggle('recommended', !known && (recommended?.has(i) ?? false))
  }

  return result
}

function syncHintInputs(refs: { sumInput: HTMLInputElement; voltorbsInput: HTMLInputElement }, hint: PartialHint): void {
  // Don't stomp on whatever the user is actively typing in the field they're focused on.
  if (document.activeElement !== refs.sumInput) refs.sumInput.value = hint.sum === null ? '' : String(hint.sum)
  if (document.activeElement !== refs.voltorbsInput) {
    refs.voltorbsInput.value = hint.voltorbs === null ? '' : String(hint.voltorbs)
  }
}
