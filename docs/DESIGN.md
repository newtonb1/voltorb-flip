# DESIGN.md

Source of truth for game rules, level data, and the solver. No build instructions here.

## Rules (mechanics)

- 5×5 grid of face-down tiles; each is a Voltorb or a ×1 / ×2 / ×3 multiplier.
- Coin total starts at 0, is set by the first multiplier flipped, then multiplied by
  each subsequent multiplier flipped.
- Flipping a Voltorb ends the round and forfeits that round's coins.
- **Win** a level when every ×2 and ×3 has been flipped. ×1s and Voltorbs may stay hidden.
- Every row and column shows two hints: the **sum of its multipliers** and its
  **Voltorb count**.
- Quitting a round early banks the coins and ends the round.
- Levels 1–8: winning advances one level; losing sets the next level to the number of
  ×2/×3 cards flipped this round, capped at the current level, minimum 1 (you never rise
  by losing, and drop if you flipped fewer than your level).
  *Confirm exact thresholds against the Bulbapedia article before finalizing.*
- Memo mode: mark unflipped tiles with guessed values without flipping them.

## Level data

Each level randomly picks one of five configs, then places tiles randomly.
Config = (number of ×2 / number of ×3 / number of Voltorb).

| Lvl | Config (×2 / ×3 / Voltorb) |
|-----|-----------|
| 1 | 3/1/6 · 0/3/6 · 5/0/6 · 2/2/6 · 4/1/6 |
| 2 | 1/3/7 · 6/0/7 · 3/2/7 · 0/4/7 · 5/1/7 |
| 3 | 2/3/8 · 7/0/8 · 4/2/8 · 1/4/8 · 6/1/8 |
| 4 | 3/3/8 · 0/5/8 · 8/0/10 · 5/2/10 · 2/4/10 |
| 5 | 7/1/10 · 4/3/10 · 1/5/10 · 9/0/10 · 6/2/10 |
| 6 | 3/4/10 · 0/6/10 · 8/1/10 · 5/3/10 · 2/5/10 |
| 7 | 7/2/10 · 4/4/10 · 1/6/13 · 9/1/13 · 6/3/10 |
| 8 | 0/7/10 · 8/2/10 · 5/4/10 · 2/6/10 · 7/3/10 |

Derived (so payouts and ×1 counts aren't stored separately):
- **Payout = 2^(#×2) × 3^(#×3)** — e.g. level 8's `0/7/10` → 3⁷ = 2187 coins.
- **#×1 = 25 − (#×2) − (#×3) − (#Voltorb)** (5×5 grid).

## Solver spec

Input: a board state (each cell known or unflipped) plus the ten row/column hints.

1. Enumerate every grid assignment consistent with the hints and known tiles. Efficient
   method: for each row, generate candidate rows matching that row's multiplier-sum and
   Voltorb-count; DFS across rows, pruning against column constraints.
2. For each unflipped tile, output **P(Voltorb)** and the distribution over {0,1,2,3}.
3. A tile is **safe** when P(Voltorb) = 0.
4. Recommendation: surface all safe tiles, prioritizing those most likely to be ×2/×3
   (progress toward the win). If none are safe, rank remaining tiles by lowest P(Voltorb).
