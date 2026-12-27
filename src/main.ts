import '@fontsource/rubik/latin-600.css'
import '@fontsource/rubik/latin-700.css'
import './styles/main.css'
import { countDeadLines, type CellValue } from './core/board'
import { createGame, flipCell, nextLevel, quitGame } from './core/game'
import { solverInputFromState } from './core/solver'
import {
  animateFlip,
  buildApp,
  cycleKnownValue,
  emptyMemos,
  emptySolverTool,
  observeSidePanelHeight,
  parseHintField,
  render,
  renderExplainer,
  renderSolverTool,
  toSolverInput,
  type AppMode,
  type SolverToolState,
  type UiState,
} from './ui'

const app = document.querySelector<HTMLDivElement>('#app')!
const refs = buildApp(app)

let mode: AppMode = 'play'

let ui: UiState = {
  game: createGame(1),
  memos: emptyMemos(),
  mode: 'flip',
  solverVisible: false,
  animatingIndices: new Set(),
}

let tool: SolverToolState = emptySolverTool()

renderMode()
renderPlay()
renderTool()
observeSidePanelHeight(refs)

refs.playTab.addEventListener('click', () => setMode('play'))
refs.solverTab.addEventListener('click', () => setMode('solver-tool'))

function setMode(next: AppMode): void {
  mode = next
  renderMode()
  // Neither ui nor tool changed, but the explainer must now reflect the newly-active
  // mode — re-running that mode's render is the simplest way to refresh it.
  if (mode === 'play') renderPlay()
  else renderTool()
}

function renderMode(): void {
  refs.app.classList.toggle('mode-play', mode === 'play')
  refs.app.classList.toggle('mode-solver-tool', mode === 'solver-tool')
  refs.playTab.classList.toggle('active', mode === 'play')
  refs.solverTab.classList.toggle('active', mode === 'solver-tool')
}

// The explainer is a single, persistent panel shared by both modes — it always shows
// whichever mode is currently active, regardless of the in-board Solver overlay toggle.
function renderPlay(): void {
  const result = render(refs.playView, ui)
  if (mode === 'play') {
    const { rowHints, colHints, known } = solverInputFromState(ui.game)
    renderExplainer(refs.explainer, { result, deadLines: countDeadLines(rowHints, colHints, known) })
  }
}

function renderTool(): void {
  const result = renderSolverTool(refs.solverTool, tool)
  if (mode === 'solver-tool') {
    const { rowHints, colHints, known } = toSolverInput(tool)
    renderExplainer(refs.explainer, { result, deadLines: countDeadLines(rowHints, colHints, known) })
  }
}

// ---------- Play mode ----------

refs.playView.tilesContainer.addEventListener('click', (event) => {
  const target = event.target as HTMLElement
  const mark = target.closest<HTMLElement>('.memo-mark')
  if (mark) {
    const tileEl = mark.closest<HTMLElement>('[data-index]')!
    toggleMemo(Number(tileEl.dataset.index), Number(mark.dataset.value) as CellValue)
    return
  }

  if (ui.mode === 'memo') return
  const tileEl = target.closest<HTMLElement>('[data-index]')
  if (!tileEl) return
  handleFlip(Number(tileEl.dataset.index))
})

refs.playView.memoButton.addEventListener('click', () => {
  ui = { ...ui, mode: ui.mode === 'memo' ? 'flip' : 'memo' }
  renderPlay()
})

refs.playView.solverButton.addEventListener('click', () => {
  ui = { ...ui, solverVisible: !ui.solverVisible }
  renderPlay()
})

refs.playView.quitButton.addEventListener('click', () => {
  if (ui.game.status !== 'playing') return
  ui = { ...ui, game: quitGame(ui.game) }
  renderPlay()
})

refs.playView.continueButton.addEventListener('click', () => {
  if (ui.game.status === 'playing') return
  ui = {
    game: createGame(nextLevel(ui.game), ui.game.totalCoins),
    memos: emptyMemos(),
    mode: 'flip',
    solverVisible: ui.solverVisible,
    animatingIndices: new Set(),
  }
  renderPlay()
})

function toggleMemo(index: number, value: CellValue): void {
  if (ui.mode !== 'memo' || ui.game.status !== 'playing' || ui.game.flipped[index]) return

  const marks = new Set(ui.memos[index])
  if (marks.has(value)) marks.delete(value)
  else marks.add(value)

  const memos = ui.memos.slice()
  memos[index] = marks
  ui = { ...ui, memos }
  renderPlay()
}

function handleFlip(index: number): void {
  if (ui.game.status !== 'playing' || ui.game.flipped[index]) return

  const animatingIndices = new Set(ui.animatingIndices)
  animatingIndices.add(index)
  ui = { ...ui, game: flipCell(ui.game, index), animatingIndices }
  renderPlay()

  animateFlip(refs.playView.tiles[index].root, () => {
    const stillAnimating = new Set(ui.animatingIndices)
    stillAnimating.delete(index)
    ui = { ...ui, animatingIndices: stillAnimating }
    renderPlay()
  })
}

// ---------- Solver tool ----------

refs.solverTool.grid.addEventListener('click', (event) => {
  const cellEl = (event.target as HTMLElement).closest<HTMLElement>('[data-index]')
  if (!cellEl) return

  const index = Number(cellEl.dataset.index)
  const known = tool.known.slice()
  known[index] = cycleKnownValue(known[index])
  tool = { ...tool, known }
  renderTool()
})

refs.solverTool.rowInputs.forEach((hintRefs, row) => bindHintInputs(hintRefs, 'row', row))
refs.solverTool.colInputs.forEach((hintRefs, col) => bindHintInputs(hintRefs, 'col', col))

function bindHintInputs(hintRefs: { sumInput: HTMLInputElement; voltorbsInput: HTMLInputElement }, orientation: 'row' | 'col', index: number): void {
  hintRefs.sumInput.addEventListener('input', () => {
    updateHint(orientation, index, { sum: parseHintField(hintRefs.sumInput.value) })
  })
  hintRefs.voltorbsInput.addEventListener('input', () => {
    updateHint(orientation, index, { voltorbs: parseHintField(hintRefs.voltorbsInput.value) })
  })
}

function updateHint(orientation: 'row' | 'col', index: number, patch: { sum?: number | null; voltorbs?: number | null }): void {
  const key = orientation === 'row' ? 'rowHints' : 'colHints'
  const hints = tool[key].slice()
  hints[index] = { ...hints[index], ...patch }
  tool = { ...tool, [key]: hints }
  renderTool()
}

refs.solverTool.clearButton.addEventListener('click', () => {
  tool = emptySolverTool()
  renderTool()
})
