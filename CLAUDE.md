# CLAUDE.md

Web build of the Pokémon HGSS *Voltorb Flip* minigame plus a solver.

## Goals
1. A playable Voltorb Flip game that feels smooth — never clunky.
2. A solver: given a board state, compute per-tile Voltorb probability and the best move(s).

## Stack
- **TypeScript** (strict mode), **vanilla** — no UI framework.
- **Vite** for dev server and static build; **Vitest** for tests.
- Visuals are recreated in **CSS/SVG**. The only image asset is `public/voltorb.png`;
  everything else (tiles, number cards, hint panels, coin/level displays, memo marks)
  is built with CSS.

## Architecture
- `src/core/` — pure logic (engine, solver, level data). **No DOM, no browser APIs.**
- `src/ui/` — DOM rendering and input. Imports from `core`, never the reverse.
- `src/main.ts` — entry point; wires `core` state to the `ui` render layer.

## Feel — non-negotiable
- **Unidirectional:** one source-of-truth game state; the UI is a function of that state.
- **Never rebuild the DOM.** Create the 25 tiles once; on state change, update existing
  elements by toggling classes/attributes. No `innerHTML` reflows during play.
- **Animate with CSS transforms** (e.g. `rotateY` flip, `backface-visibility: hidden`),
  not JS layout changes. Trigger by adding/removing a class.
- **One delegated click listener** on the board (via `data-index`), not per-tile listeners.
- **Don't gate input on animation.** A flip resolves against state the instant it's
  clicked; the flip animation is purely visual and per-tile. A tile stops accepting
  clicks only once it's flipped (enforced by state), and all input stops at game over —
  so tiles can be clicked in quick succession without waiting for animations to finish.
- **Preload `voltorb.png`** so the first Voltorb flip doesn't pop.
- Fixed grid via CSS Grid with `aspect-ratio`; no layout shift on resize.

## Code style
Clean, simple, direct code is the goal. No speculative fallbacks, no broad `try/catch`
that swallows errors, no defensive handling of states that can't occur. Let invalid
states fail loudly. Tests cover real correctness, not paranoia.

## Layout
```
index.html
public/voltorb.png
src/core/    # engine, solver, level data — no DOM
src/ui/      # rendering + input
src/styles/  # CSS
src/main.ts
tests/  docs/
```

## Rules & data
See `docs/DESIGN.md` for game rules, the level configuration table, and the solver
spec. That file is the source of truth. (Unchanged by the stack switch.)

## Running
- Dev: `npm run dev`
- Build: `npm run build`  ·  Preview: `npm run preview`
- Tests: `npm run test`
- Deploy: push to `main` (GitHub Actions publishes to GitHub Pages). The site lives under a
  subpath, so reference `public/` files in TS via `import.meta.env.BASE_URL`, never `/file`.
