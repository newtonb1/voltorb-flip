export function el<K extends keyof HTMLElementTagNameMap = 'div'>(tag: K, className: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  node.className = className
  return node
}

export function button(label: string, className: string): HTMLButtonElement {
  const node = document.createElement('button')
  node.type = 'button'
  node.className = className
  node.textContent = label
  return node
}

export function iconButton(label: string, className: string): HTMLButtonElement {
  const node = document.createElement('button')
  node.type = 'button'
  node.className = className
  node.append(voltorbIcon('btn-icon'), el('span', 'btn-label'))
  node.querySelector('.btn-label')!.textContent = label
  return node
}

export function voltorbIcon(className: string, alt = ''): HTMLImageElement {
  const icon = document.createElement('img')
  icon.className = className
  icon.src = `${import.meta.env.BASE_URL}voltorb.png`
  icon.alt = alt
  return icon
}

export function buildCheckerboard(): HTMLDivElement {
  const board = el('div', 'checkerboard')
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const cell = document.createElement('div')
      cell.className = (row + col) % 2 === 0 ? 'checker-cell checker-dark' : 'checker-cell checker-light'
      board.append(cell)
    }
  }
  return board
}

// Shared, static instructions header used above both the play board and the solver
// tool's board: a title + gold badge, an instruction line, and the value legend.
export function buildBanner(title: string, badge: string, instruction: string): { root: HTMLDivElement; badge: HTMLSpanElement } {
  const root = el('div', 'hud-banner')
  const titleRow = el('div', 'hud-title-row')
  const titleEl = el('span', 'hud-title')
  titleEl.textContent = title
  const badgeEl = el('span', 'hud-level')
  badgeEl.textContent = badge
  titleRow.append(titleEl, badgeEl)
  const instructionEl = document.createElement('p')
  instructionEl.className = 'hud-instruction'
  instructionEl.textContent = instruction
  root.append(titleRow, instructionEl)
  return { root, badge: badgeEl }
}

export function buildLegend(): HTMLDivElement {
  const legend = el('div', 'legend')
  for (const value of [1, 2, 3] as const) {
    const item = el('span', 'legend-item')
    const card = el('span', 'legend-card')
    card.textContent = String(value)
    item.append(card, document.createTextNode(`×${value}!`))
    legend.append(item)
  }

  const voltorbItem = el('span', 'legend-item')
  const icon = voltorbIcon('legend-voltorb-icon', 'Voltorb')
  voltorbItem.append(icon, document.createTextNode('Game Over! 0!'))
  legend.append(voltorbItem)

  return legend
}
