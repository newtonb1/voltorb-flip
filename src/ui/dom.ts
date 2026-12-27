import { CELL_COUNT, GRID_SIZE } from '../core/board'
import { button, buildBanner, buildCheckerboard, buildLegend, el, iconButton, voltorbIcon } from './domHelpers'

export interface TileRefs {
  root: HTMLButtonElement
  valueNumber: HTMLSpanElement
  valueVoltorb: HTMLImageElement
  solverPercent: HTMLSpanElement
  memoMarks: readonly [HTMLSpanElement, HTMLSpanElement, HTMLSpanElement, HTMLSpanElement] // indexed by CellValue
}

export interface HintRefs {
  root: HTMLDivElement
  sum: HTMLSpanElement
  voltorbs: HTMLSpanElement
}

export interface BoardRefs {
  view: HTMLDivElement
  tilesContainer: HTMLDivElement
  tiles: readonly TileRefs[] // length CELL_COUNT
  rowHints: readonly HintRefs[] // length GRID_SIZE
  colHints: readonly HintRefs[] // length GRID_SIZE
  levelLabel: HTMLSpanElement
  totalCoinsLabel: HTMLSpanElement
  roundCoinsLabel: HTMLSpanElement
  memoButton: HTMLButtonElement
  solverButton: HTMLButtonElement
  quitButton: HTMLButtonElement
  overlay: HTMLDivElement
  overlayTitle: HTMLHeadingElement
  overlayDetail: HTMLParagraphElement
  continueButton: HTMLButtonElement
}

export function buildPlayView(root: HTMLElement): BoardRefs {
  const view = el('div', 'view view-play')

  const hud = el('header', 'hud')

  const { root: banner, badge: levelLabel } = buildBanner('VOLTORB Flip', '', 'Flip the cards and collect coins')

  const legend = buildLegend()

  const coins = el('div', 'hud-coins')
  const totalBox = buildCoinBox('Collected Coins', 'coins-total')
  const roundBox = buildCoinBox('Coins Collected in Current Game', 'coins-round')
  coins.append(totalBox.root, roundBox.root)
  const totalCoinsLabel = totalBox.digits
  const roundCoinsLabel = roundBox.digits

  const actions = el('div', 'hud-actions')
  const memoButton = iconButton('Memo', 'btn btn-memo')
  const solverButton = button('Solver', 'btn btn-solver')
  const quitButton = button('Quit', 'btn btn-quit')
  actions.append(memoButton, solverButton, quitButton)

  hud.append(banner, legend, coins, actions)

  const boardWrap = el('div', 'board-wrap')
  const tilesContainer = el('div', 'tiles')
  const tiles = Array.from({ length: CELL_COUNT }, (_, i) => buildTile(i))
  tilesContainer.append(...tiles.map((t) => t.root))

  const rowHintsContainer = el('div', 'row-hints')
  const rowHints = Array.from({ length: GRID_SIZE }, (_, i) => buildHint('row', i))
  rowHintsContainer.append(...rowHints.map((h) => h.root))

  const colHintsContainer = el('div', 'col-hints')
  const colHints = Array.from({ length: GRID_SIZE }, (_, i) => buildHint('col', i))
  colHintsContainer.append(...colHints.map((h) => h.root))

  const corner = el('div', 'corner')

  boardWrap.append(tilesContainer, rowHintsContainer, colHintsContainer, corner)

  const overlay = el('div', 'overlay')
  const overlayPanel = el('div', 'overlay-panel')
  const overlayTitle = document.createElement('h2')
  overlayTitle.className = 'overlay-title'
  const overlayDetail = document.createElement('p')
  overlayDetail.className = 'overlay-detail'
  const continueButton = button('Continue', 'btn btn-continue')
  overlayPanel.append(overlayTitle, overlayDetail, continueButton)
  overlay.append(overlayPanel)
  boardWrap.append(overlay)

  view.append(hud, boardWrap)
  root.append(view)

  return {
    view,
    tilesContainer,
    tiles,
    rowHints,
    colHints,
    levelLabel,
    totalCoinsLabel,
    roundCoinsLabel,
    memoButton,
    solverButton,
    quitButton,
    overlay,
    overlayTitle,
    overlayDetail,
    continueButton,
  }
}

function buildTile(index: number): TileRefs {
  const root = document.createElement('button')
  root.type = 'button'
  root.className = 'tile'
  root.dataset.index = String(index)
  root.dataset.row = String(Math.floor(index / GRID_SIZE))
  root.dataset.col = String(index % GRID_SIZE)

  const inner = el('div', 'tile-inner')

  const front = el('div', 'tile-face tile-front')
  const checkerboard = buildCheckerboard()
  const memoGrid = el('div', 'memo-marks')
  const memoMarks = ([0, 1, 2, 3] as const).map((value) => {
    const mark = document.createElement('span')
    mark.className = value === 0 ? 'memo-mark memo-mark-voltorb' : 'memo-mark'
    mark.dataset.value = String(value)
    if (value !== 0) mark.textContent = String(value)
    return mark
  }) as [HTMLSpanElement, HTMLSpanElement, HTMLSpanElement, HTMLSpanElement]
  memoGrid.append(...memoMarks)
  const solverPercent = el('span', 'solver-percent')
  front.append(checkerboard, memoGrid, solverPercent)

  const back = el('div', 'tile-face tile-back')
  const valueNumber = el('span', 'value-number')
  const valueVoltorb = voltorbIcon('value-voltorb voltorb-real', 'Voltorb')
  back.append(valueNumber, valueVoltorb)

  inner.append(front, back)
  root.append(inner)

  return { root, valueNumber, valueVoltorb, solverPercent, memoMarks }
}

function buildHint(orientation: 'row' | 'col', index: number): HintRefs {
  const root = el('div', 'hint')
  if (orientation === 'row') root.dataset.row = String(index)
  else root.dataset.col = String(index)

  const sum = el('span', 'hint-sum')
  const bombs = el('div', 'hint-bombs')
  const icon = voltorbIcon('hint-voltorb-icon')
  const voltorbs = el('span', 'hint-voltorbs')
  bombs.append(icon, voltorbs)
  root.append(sum, bombs)
  return { root, sum, voltorbs }
}

function buildCoinBox(label: string, digitsClass: string): { root: HTMLDivElement; digits: HTMLSpanElement } {
  const root = el('div', 'coin-box')
  const caption = el('span', 'coin-label')
  caption.textContent = label
  const digits = el('span', `coin-digits ${digitsClass}`)
  root.append(caption, digits)
  return { root, digits }
}

