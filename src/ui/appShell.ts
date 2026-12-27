import { buildPlayView, type BoardRefs } from './dom'
import { button, el } from './domHelpers'
import { buildExplainer, type ExplainerRefs } from './explainer'
import { buildSolverTool, type SolverToolRefs } from './solverToolDom'

export type AppMode = 'play' | 'solver-tool'

export interface AppRefs {
  app: HTMLDivElement
  mainEl: HTMLDivElement
  playTab: HTMLButtonElement
  solverTab: HTMLButtonElement
  playView: BoardRefs
  solverTool: SolverToolRefs
  explainer: ExplainerRefs
}

export function buildApp(root: HTMLElement): AppRefs {
  const app = el('div', 'app')
  const layout = el('div', 'app-layout')

  const main = el('div', 'app-main')
  const playView = buildPlayView(main)
  const solverTool = buildSolverTool(main)

  const side = el('div', 'app-side')
  const tabs = el('nav', 'mode-tabs')
  const playTab = button('Play', 'btn mode-tab mode-tab-play')
  const solverTab = button('Solver Tool', 'btn mode-tab mode-tab-solver')
  tabs.append(playTab, solverTab)

  const explainer = buildExplainer()

  side.append(tabs, explainer.root)

  layout.append(main, side)
  app.append(layout)
  root.append(app)

  return { app, mainEl: main, playTab, solverTab, playView, solverTool, explainer }
}

// The board column's height is intrinsic (aspect-ratio tiles, variable HUD content) and
// changes with viewport width or mode switches. Keep the info panel from ever growing the
// page past that height: clamp it to whatever height the board column currently has and
// let it scroll internally instead.
export function observeSidePanelHeight(refs: AppRefs): void {
  const sync = (): void => {
    refs.explainer.root.style.maxHeight = `${refs.mainEl.getBoundingClientRect().height}px`
  }
  sync()
  new ResizeObserver(sync).observe(refs.mainEl)
}
