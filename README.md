# Voltorb Flip

A web build of the Pokémon HGSS *Voltorb Flip* minigame, plus a solver that computes
per-tile Voltorb probability and the best move given a board state.

See `CLAUDE.md` for architecture and code style, and `docs/DESIGN.md` for game rules,
level data, and the solver spec.

## Stack

TypeScript (strict), vanilla — no UI framework. Vite for dev/build, Vitest for tests.

## Setup

```bash
npm install
```

## Development

```bash
npm run dev       # start the dev server
npm run build     # type-check and build for production
npm run preview   # preview the production build
npm run test      # run tests with Vitest
```

## Deployment

Every push to `main` runs the tests, builds, and publishes `dist/` to GitHub Pages via
`.github/workflows/deploy.yml`. One-time setup: in the repo's Settings > Pages, set
Source to "GitHub Actions".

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
