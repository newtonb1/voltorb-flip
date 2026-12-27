// @vitest-environment happy-dom
import { beforeAll, describe, expect, it } from 'vitest'

function completeFlipAnimation(tile: Element): void {
  const inner = tile.querySelector('.tile-inner')!
  const event = new Event('transitionend') as Event & { propertyName: string }
  Object.defineProperty(event, 'propertyName', { value: 'transform' })
  inner.dispatchEvent(event)
}

function click(el: Element | null): void {
  el!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
}

function setValue(input: Element | null, value: string): void {
  const el = input as HTMLInputElement
  el.value = value
  el.dispatchEvent(new Event('input', { bubbles: true }))
}

function playRoot(): Element {
  return document.querySelector('.view-play')!
}

function toolRoot(): Element {
  return document.querySelector('.view-solver')!
}

// The explainer is a single panel shared by both modes (in the app's side column),
// not nested inside either view.
function explainerRoot(): Element {
  return document.querySelector('.explainer')!
}

describe('main (full app wiring, driven through real DOM events)', () => {
  beforeAll(async () => {
    document.body.innerHTML = '<div id="app"></div>'
    await import('../../src/main.ts')
  })

  it('builds both views once on load, starting in Play mode', () => {
    expect(playRoot().querySelectorAll('.tile')).toHaveLength(25)
    expect(playRoot().querySelectorAll('.hint')).toHaveLength(10)
    expect(toolRoot().querySelectorAll('.tool-cell')).toHaveLength(25)
    expect(toolRoot().querySelectorAll('.hint')).toHaveLength(10)
    expect(document.querySelector('.hud-level')?.textContent).toBe('Lv. 1')
    expect(document.querySelector('.coins-total')?.textContent).toBe('00000')
    expect(document.querySelector('.app')?.classList.contains('mode-play')).toBe(true)
  })

  it('switches modes via the tabs without rebuilding either view', () => {
    const playTile = playRoot().querySelector('[data-index="0"]')

    click(document.querySelector('.mode-tab-solver'))
    expect(document.querySelector('.app')?.classList.contains('mode-solver-tool')).toBe(true)
    expect(document.querySelector('.mode-tab-solver')?.classList.contains('active')).toBe(true)

    click(document.querySelector('.mode-tab-play'))
    expect(document.querySelector('.app')?.classList.contains('mode-play')).toBe(true)
    // same element instance survives the round trip — no DOM rebuild
    expect(playRoot().querySelector('[data-index="0"]')).toBe(playTile)
  })

  it('quitting immediately banks 0 coins and shows the round-end overlay', () => {
    click(playRoot().querySelector('.btn-quit'))
    expect(playRoot().querySelector('.overlay')?.classList.contains('visible')).toBe(true)
    expect(playRoot().querySelector('.overlay-title')?.textContent).toBe('Round ended')
    expect(playRoot().querySelector('.overlay-detail')?.textContent).toBe('+0 coins banked')
  })

  it('continuing starts a fresh, playable round and hides the overlay', () => {
    click(playRoot().querySelector('.btn-continue'))
    expect(playRoot().querySelector('.overlay')?.classList.contains('visible')).toBe(false)
    expect(playRoot().querySelectorAll('.tile.flipped')).toHaveLength(0)
  })

  it('marks a memo on an unflipped tile only while in memo mode', () => {
    const tile = playRoot().querySelector('[data-index="1"]')!
    const mark = tile.querySelector('.memo-mark[data-value="2"]')!

    click(mark) // not in memo mode yet: should have no effect
    expect(mark.classList.contains('marked')).toBe(false)

    click(playRoot().querySelector('.btn-memo'))
    expect(playRoot().querySelector('.tiles')?.classList.contains('mode-memo')).toBe(true)

    click(mark)
    expect(mark.classList.contains('marked')).toBe(true)
    click(mark) // toggling again clears it
    expect(mark.classList.contains('marked')).toBe(false)

    click(playRoot().querySelector('.btn-memo')) // back to flip mode
  })

  it('shows solver percentages, a recommended tile, and explainer stats once toggled on', () => {
    click(playRoot().querySelector('.btn-solver'))
    expect(playRoot().querySelector('.btn-solver')?.classList.contains('active')).toBe(true)

    const percent = playRoot().querySelector('[data-index="3"] .solver-percent')
    expect(percent?.textContent).toMatch(/^\d+%$/)
    expect(playRoot().querySelectorAll('.tile.recommended').length).toBeGreaterThan(0)

    const explainer = explainerRoot()
    expect(explainer.querySelector('.explainer-stats')?.classList.contains('visible')).toBe(true)
    expect(explainer.querySelector('.explainer-stat-value')?.textContent).toMatch(/^[\d,]+$/)

    click(playRoot().querySelector('.btn-solver')) // back off
  })

  it('flips a tile through the delegated click listener and reveals it post-animation', () => {
    const tile = playRoot().querySelector('[data-index="0"]')!
    click(tile)
    expect(tile.classList.contains('flipped')).toBe(true)

    completeFlipAnimation(tile)

    const valueText = tile.querySelector('.value-number')?.textContent
    const revealed = tile.classList.contains('is-voltorb') || /^[123]$/.test(valueText ?? '')
    expect(revealed).toBe(true)

    // clicking an already-flipped tile is a no-op, not a thrown error
    click(tile)
    expect(playRoot().querySelectorAll('.tile.flipped').length).toBeGreaterThanOrEqual(1)
  })

  it('does not gate a second flip on the first one still animating', () => {
    // if a prior test left the round over, start fresh; continuing mid-round is a no-op
    if (playRoot().querySelector('.overlay')?.classList.contains('visible')) {
      click(playRoot().querySelector('.btn-continue'))
    }

    const tileA = playRoot().querySelector('[data-index="10"]')!
    const tileB = playRoot().querySelector('[data-index="11"]')!

    click(tileA)
    expect(tileA.classList.contains('flipped')).toBe(true)

    // quit-button disabled state reflects game.status synchronously, independent of
    // whether tileA's flip animation has finished — unlike overlay visibility, which
    // is also suppressed while any tile is still mid-animation
    const stillPlaying = !(playRoot().querySelector('.btn-quit') as HTMLButtonElement).disabled
    click(tileB) // tileA's flip animation hasn't completed yet — this must not be blocked

    if (stillPlaying) {
      // the round didn't end on tileA: tileB's click must go through immediately
      expect(tileB.classList.contains('flipped')).toBe(true)
    } else {
      // tileA ended the round: all input stops, and the overlay waits for tileA's
      // animation to finish before it appears
      expect(tileB.classList.contains('flipped')).toBe(false)
      expect(playRoot().querySelector('.overlay')?.classList.contains('visible')).toBe(false)
      completeFlipAnimation(tileA)
      expect(playRoot().querySelector('.overlay')?.classList.contains('visible')).toBe(true)
    }
  })

  describe('solver tool', () => {
    beforeAll(() => {
      click(document.querySelector('.mode-tab-solver'))
    })

    it('shows no result until the entered clues match a possible board', () => {
      const explainer = explainerRoot()
      expect(explainer.querySelector('.explainer-empty')?.classList.contains('visible')).toBe(true)
      expect(explainer.querySelector('.explainer-stats')?.classList.contains('visible')).toBe(false)
    })

    it('cycles a tapped cell through 1 -> 2 -> 3 -> Voltorb -> unknown', () => {
      const cell = toolRoot().querySelector('[data-index="0"]')!

      click(cell)
      expect(cell.classList.contains('known')).toBe(true)
      expect(cell.querySelector('.value-number')?.textContent).toBe('1')

      click(cell)
      expect(cell.querySelector('.value-number')?.textContent).toBe('2')
      click(cell)
      expect(cell.querySelector('.value-number')?.textContent).toBe('3')

      click(cell) // -> Voltorb
      expect(cell.classList.contains('is-voltorb')).toBe(true)

      click(cell) // -> back to unknown
      expect(cell.classList.contains('known')).toBe(false)
    })

    it('solves a fully-determined all-ones board entered by hand and shows live stats', () => {
      // 5x5 board of all x1s: every row/col hint is sum=5, voltorbs=0
      for (let i = 0; i < 5; i++) {
        setValue(toolRoot().querySelector(`.hint[data-row="${i}"] .tool-hint-sum`), '5')
        setValue(toolRoot().querySelector(`.hint[data-row="${i}"] .tool-hint-voltorbs`), '0')
        setValue(toolRoot().querySelector(`.hint[data-col="${i}"] .tool-hint-sum`), '5')
        setValue(toolRoot().querySelector(`.hint[data-col="${i}"] .tool-hint-voltorbs`), '0')
      }

      const explainer = explainerRoot()
      expect(explainer.querySelector('.explainer-empty')?.classList.contains('visible')).toBe(false)
      expect(explainer.querySelector('.explainer-stats')?.classList.contains('visible')).toBe(true)
      const statValues = explainer.querySelectorAll('.explainer-stat-value')
      expect(statValues[0].textContent).toBe('1') // consistent boards
      // every row and column sums to exactly its minimum (5, all ×1s) — all 10 are dead
      expect(statValues[2].textContent).toBe('10')

      // every unflipped cell must be recommended (all guaranteed safe, all value 1)
      const unknownCells = toolRoot().querySelectorAll('.tool-cell:not(.known)')
      expect(unknownCells.length).toBeGreaterThan(0)
      for (const cell of unknownCells) {
        expect(cell.querySelector('.solver-percent')?.textContent).toBe('0%')
      }
    })

    it('clears all clues and known cells back to empty', () => {
      click(toolRoot().querySelector('.btn-clear'))

      expect(toolRoot().querySelector('.hint[data-row="0"] .tool-hint-sum')).toHaveProperty('value', '')
      expect(toolRoot().querySelectorAll('.tool-cell.known')).toHaveLength(0)
      expect(explainerRoot().querySelector('.explainer-empty')?.classList.contains('visible')).toBe(true)
    })
  })
})
