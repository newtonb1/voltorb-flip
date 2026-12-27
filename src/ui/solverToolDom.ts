import { CELL_COUNT, GRID_SIZE } from '../core/board'
import { button, buildBanner, buildCheckerboard, buildLegend, el, voltorbIcon } from './domHelpers'

export interface ToolCellRefs {
  root: HTMLButtonElement
  valueNumber: HTMLSpanElement
  valueVoltorb: HTMLImageElement
  solverPercent: HTMLSpanElement
}

export interface ToolHintRefs {
  root: HTMLDivElement
  sumInput: HTMLInputElement
  voltorbsInput: HTMLInputElement
}

export interface SolverToolRefs {
  view: HTMLDivElement
  grid: HTMLDivElement
  cells: readonly ToolCellRefs[] // length CELL_COUNT
  rowInputs: readonly ToolHintRefs[] // length GRID_SIZE
  colInputs: readonly ToolHintRefs[] // length GRID_SIZE
  clearButton: HTMLButtonElement
}

export function buildSolverTool(root: HTMLElement): SolverToolRefs {
  const view = el('div', 'view view-solver')

  const hud = el('header', 'hud')
  const { root: banner } = buildBanner('VOLTORB Flip', 'Solver Tool', 'Enter clues to see live odds for every tile')
  const legend = buildLegend()
  hud.append(banner, legend)

  const boardWrap = el('div', 'board-wrap')
  const grid = el('div', 'tiles')
  const cells = Array.from({ length: CELL_COUNT }, (_, i) => buildToolCell(i))
  grid.append(...cells.map((c) => c.root))

  const rowHintsContainer = el('div', 'row-hints')
  const rowInputs = Array.from({ length: GRID_SIZE }, (_, i) => buildToolHint('row', i))
  rowHintsContainer.append(...rowInputs.map((h) => h.root))

  const colHintsContainer = el('div', 'col-hints')
  const colInputs = Array.from({ length: GRID_SIZE }, (_, i) => buildToolHint('col', i))
  colHintsContainer.append(...colInputs.map((h) => h.root))

  const corner = el('div', 'corner')
  boardWrap.append(grid, rowHintsContainer, colHintsContainer, corner)

  const clearButton = button('Clear', 'btn btn-clear')
  const actions = el('div', 'solver-tool-actions')
  actions.append(clearButton)

  view.append(hud, boardWrap, actions)
  root.append(view)

  return { view, grid, cells, rowInputs, colInputs, clearButton }
}

function buildToolCell(index: number): ToolCellRefs {
  const root = document.createElement('button')
  root.type = 'button'
  root.className = 'tool-cell'
  root.dataset.index = String(index)
  root.dataset.row = String(Math.floor(index / GRID_SIZE))
  root.dataset.col = String(index % GRID_SIZE)

  const checkerboard = buildCheckerboard()
  const solverPercent = el('span', 'solver-percent')
  const valueNumber = el('span', 'value-number')
  const valueVoltorb = voltorbIcon('value-voltorb voltorb-real', 'Voltorb')

  root.append(checkerboard, solverPercent, valueNumber, valueVoltorb)

  return { root, valueNumber, valueVoltorb, solverPercent }
}

function buildToolHint(orientation: 'row' | 'col', index: number): ToolHintRefs {
  const root = el('div', 'hint tool-hint')
  if (orientation === 'row') root.dataset.row = String(index)
  else root.dataset.col = String(index)

  const sumInput = numberInput('tool-hint-sum', 0, 15, 'Sum')

  const bombs = el('div', 'hint-bombs')
  const icon = voltorbIcon('hint-voltorb-icon')
  const voltorbsInput = numberInput('tool-hint-voltorbs', 0, 5, '0')
  bombs.append(icon, voltorbsInput)

  root.append(sumInput, bombs)
  return { root, sumInput, voltorbsInput }
}

function numberInput(className: string, min: number, max: number, placeholder: string): HTMLInputElement {
  const input = document.createElement('input')
  input.type = 'number'
  input.className = className
  input.min = String(min)
  input.max = String(max)
  input.inputMode = 'numeric'
  input.placeholder = placeholder
  return input
}
