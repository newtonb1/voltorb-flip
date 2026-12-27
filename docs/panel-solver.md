# panel-solver.md

Explanatory content for the **Solver** tool panel. This can be longer and more technical
than the play panel — someone opening the solver wants to understand what it's computing
and why. (Full derivations and citations live in `MATH.md` and `ANALYSIS.md`.)

Notation: `P, V` = a line's points and Voltorbs; `S = P + V`; `N = 5 − V`; `E = S − 5`.
For an unflipped cell, `p₁, p₂, p₃, p_V` are the probabilities it is a ×1, ×2, ×3, or
Voltorb (they sum to 1). `C` = coins accumulated in the current round.

## What the solver computes

Every answer comes from one set: 𝓑, the boards consistent with all ten hints and every
tile you've revealed. The solver builds 𝓑 by generating, for each line, the tile
arrangements matching its `(P, V)`, then combining lines and discarding any board that
violates a crossing line. Treating each board in 𝓑 as equally likely, the probability a
cell holds value `v` is

    p_v = (boards in 𝓑 where the cell is v) / (total boards in 𝓑)

That single distribution `(p₁, p₂, p₃, p_V)` per cell drives everything below.

**One correctness note:** 𝓑 is conditioned on the level's five possible configurations
(pick one, then shuffle), not on an independent per-cell prior. The multiset constraint
couples the cells, so this conditioning changes `p_V`. A solver that assumes independent
cells will show subtly wrong percentages.

## Layer 1 — Certainty

First the solver reports what is *provable*, no risk involved:

    p_V = 0   →  cell is guaranteed SAFE
    p_V = 1   →  cell is guaranteed a Voltorb
    else      →  undetermined

Every classic deduction rule (safe line, dead line, "too high for 1s", forced counts,
etc.) is just this: they all surface here as a `p_V` of exactly 0 or 1. Note the win only
needs all ×2/×3 located, so a board can be "unsolved" (you can't name every tile) while
the win is still guaranteed — every remaining valuable cell is provably safe.

## Layer 2 — Best guess (objective: clear this board)

When no safe cell remains, the solver must recommend a gamble. Different objectives give
different picks:

    MinRisk           : minimize p_V                     — survive the next flip
    Greedy            : maximize p₂ + p₃                  — chase progress
    Greedy-with-Penalty: maximize (p₂ + p₃) / (ε + p_V)  — progress per unit of risk

The default is **Greedy-with-Penalty**, with a small `ε` (≈ 0.001–0.02) to avoid dividing
by zero. Its numerator rewards progress (only ×2/×3 win the board) and its denominator
punishes ruin (a Voltorb forfeits everything). In published testing it was the only simple
policy statistically indistinguishable from a reinforcement-learning agent, so it is the
best guessing rule currently known. `MinRisk` is offered as a "play safe" mode, but it is
measurably weaker — it will waste a flip on a guaranteed-safe ×1 that makes no progress.

## Layer 3 — Optimizing across rounds (objective: coins per session)

Clearing the board maximizes the chance of *a* payout, but the thing you probably care
about is **expected coins over a whole session**. That is a different, harder objective,
and it is where **quitting** becomes a real strategic lever rather than a giving-up button.

**The one-flip trade-off.** With current coins `C`, flipping a cell turns them into

    E[coins after flip] = (1 − p_V) · C · E[m | not Voltorb]

(and 0 if you hit the Voltorb). Compared to banking `C` by quitting now, a myopic flip is
worth it when

    (1 − p_V) · E[m | not Voltorb] > 1

But this one-step test is not the whole story, for two reasons:

1. **You are forced to flip the valuable tiles to win.** You can't collect the clear bonus
   without revealing every ×2/×3, so the real choice at each state is "quit with `C` now"
   vs. "continue along the whole remaining path, accepting its *cumulative* Voltorb risk."
   That's an expectation over the decision tree of 𝓑, not a single inequality.

2. **A loss is not neutral across rounds.** Busting forfeits `C` *and* can drop your level,
   which lowers the payout ceiling of future rounds — though it also thins out Voltorbs,
   making them easier to clear. Meanwhile level 8 pays vastly more (up to 3,456 vs. 24 at
   level 1) but demands five straight wins with ≥ 8 flips each.

So the full problem is sequential: a Markov decision process whose state is roughly

    (current level, progress toward the level-8 win-streak, current board state)

with actions *flip a specific cell* or *quit*, and whose value under a policy is the
expected coins per session. Solving it means weighing bank-now vs. risk-a-drop vs.
push-for-level-8.

**Where quitting actually pays.** Continuing is usually correct — a successful clear
typically at least quadruples the pot, and late-game guesses are seldom worse than 50/50.
Quitting earns its place mainly when `C` is already large relative to the remaining reward,
when you're protecting a level or a win-streak you don't want to lose, or when you're near
the 50,000 coin cap.

**Honest status.** Within-round clear-rate is a solved problem, and Greedy-with-Penalty is
~optimal for it. Session coin-EV — the quit thresholds and the level-ladder MDP — is *not*
solved in the literature; those results all bracket the quit decision. Until we compute it,
this panel explains the trade-off but the live recommendation stays a tile suggestion
(Layer 2); it won't tell you when to quit. That analysis is the natural next step for this
project.
