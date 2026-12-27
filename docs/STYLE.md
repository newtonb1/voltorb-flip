# STYLE.md

Visual target: the HGSS *Voltorb Flip* look, matched as closely as possible to the NDS
screen. Faithful recreation in CSS. The one image asset is `public/voltorb.png`;
everything else is CSS.

## Pixel fidelity (applies everywhere)

- **White borders belong to the board tiles and flipped cards only.** The colored
  connector lines and the colored info squares are NOT white-bordered — they are solid
  color.
- Hard, pixel-crisp edges. Minimal/stepped corners rather than smooth radii; no
  anti-aliased gradients where a hard edge is expected.
- The Voltorb sprite uses `image-rendering: pixelated`, integer scaling only, true aspect
  ratio — never stretched, and never tiny. It must be legible in EVERY use: the reveal,
  the info squares, the legend, and the Memo button. Structure this so real ripped
  sprites can drop in later without layout changes.

## Color tokens

```css
:root {
  --vf-field:      #249255;  /* screen background + LIGHT checkerboard square (36,146,85) */
  --vf-banner:     #186F4D;  /* title banner + DARK checkerboard square (24,111,77) */
  --vf-card:       #A9746D;  /* flipped card face, behind numbers and Voltorb (169,116,109) */
  --vf-card-num:   #2a1c18;  /* digit on a flipped card (dark) */
  --vf-border:     #ffffff;  /* borders on tiles and flipped cards ONLY */

  /* row/column line colors — positions 1..5 for BOTH rows and columns */
  --vf-line-1:     #D75A3F;  /* col 1 / row 1  — red    (215,90,63) */
  --vf-line-2:     #369C31;  /* col 2 / row 2  — green  (54,156,49) */
  --vf-line-3:     #E08F2B;  /* col 3 / row 3  — yellow (224,143,43) */
  --vf-line-4:     #2879F5;  /* col 4 / row 4  — blue   (40,121,245) */
  --vf-line-5:     #B142D8;  /* col 5 / row 5  — purple (177,66,216) */

  /* readouts */
  --vf-info-num:   #ffffff;  /* points + voltorb-count digits inside info squares */
  --vf-coin-bg:    #17140f;  /* black LCD coin box */
  --vf-coin-digit: #c4d98a;  /* light segmented digits */
  --vf-gold:       #e8c14a;  /* level / title highlight */
  --vf-cream-text: #fdf6e3;  /* text on the banner */
}
```

## Screen background

The whole screen is the flat green field (`--vf-field`).

## Header — banner, instructions, legend

Top to bottom, above the board:

1. **Title banner:** a `--vf-banner` rounded bar across the top. "VOLTORB Flip Lv. N"
   (level updates with difficulty — more Voltorbs, higher payouts) in `--vf-cream-text` /
   `--vf-gold`, with the line "Flip the cards and collect coins" beneath.
2. **Scoring legend:** a row that teaches the rules inline —
   - a small `1`, `2`, `3` card (salmon face, white border, dark digit) each followed by
     "×1!", "×2!", "×3!";
   - a **real-size Voltorb sprite** followed by "Game Over! 0!".
3. **Coin counters (two, stacked):** each a wide rounded panel with a label on the left
   and a black inset LCD readout on the right (`--vf-coin-bg` body, `--vf-coin-digit`
   five-digit segmented number):
   - **Collected Coins** — banked total, persists across rounds/levels.
   - **Coins Collected in Current Game** — resets each round.

## Card backs (unflipped) — checkerboard

A 3×3 checkerboard on each unflipped tile: `--vf-banner` (dark) on the four corners and
the center (5 squares), `--vf-field` (light) on the four edge-midpoints (4 squares).
Simplest exact build: a 3×3 grid of nine cells created once inside the tile's back face.
White border around the tile. No numbers on the back — memo marks render only when the
player adds them in Memo mode.

## Flipped cards

Salmon face (`--vf-card`), white border. Number cards show a large dark digit
(`--vf-card-num`); all values share one style. A Voltorb tile shows a real-size
`voltorb.png` centered on the same salmon face.

## Colored lines and bridges

Each of the five rows and columns has a color (`--vf-line-1..5` by position). Give each
tile a `--row-color` and `--col-color` (from `data-row`/`data-col`) and draw solid
colored connector lines in the gaps with pseudo-elements:

- `::before` = bar bridging to the tile on the right (same row) → `--row-color`; omitted
  on the rightmost column.
- `::after` = bar bridging to the tile below (same column) → `--col-color`; omitted on
  the bottom row.

These lines are **solid color with no white outline** (unlike the tiles). They read as
thin connectors sitting in the gaps and continue out to the info square at the end of
each line.

## Info squares (signature — match the screenshot)

One per row (to the right of the grid) and per column (below it), aligned to its line and
just outside the grid. Each is a rounded square about the size of a board tile:

- **Fully filled with its line color** (`--vf-line-1..5`). The colored fill is the whole
  square; the border is the line color, not white.
- Split into two stacked halves by a divider:
  - **Top:** the points total for that line (sum of the ×1/×2/×3 card values), a large
    bold `--vf-info-num` number.
  - **Bottom:** a **real-size Voltorb sprite** (about the height of the number) next to
    the Voltorb count for that line, in `--vf-info-num`.

## Constraints

- Pure CSS skin. No new runtime deps beyond self-hosted fonts.
- Keep the state→render flow, the flip animation, and the non-blocking input handling
  from CLAUDE.md. Only styles and a few added display elements change.
