# panel-play.md

Short help content for the info panel on the **play** screen. Keep it equation-first and
simple — this is for a player mid-game, not a reference. (Fuller math lives in `MATH.md`.)

## Goal

Flip every ×2 and ×3 tile. The ×1 tiles and Voltorbs can stay hidden. Flip a Voltorb and
the round ends with nothing.

## Coins

Your coins multiply. Flipping tiles of value m₁, m₂, … gives

    coins = m₁ · m₂ · m₃ · …

A ×1 changes nothing; a Voltorb resets you to 0. The most a board can pay is

    2^(N₂) · 3^(N₃)          (N₂, N₃ = how many ×2 and ×3 are on the board)

## The hints

Each row and column shows two numbers:

    P = points   (sum of that line's multiplier values)
    V = Voltorbs (how many Voltorbs are in that line)

## Reading a line

For any line of 5 tiles, let

    S = P + V          (characteristic sum)
    N = 5 − V          (how many tiles are numbers, not Voltorbs)

Two lines you can read instantly:

    V = 0   →  safe line: no Voltorbs, flip the whole line.
    S = 5   →  dead line: only ×1s and Voltorbs left — nothing to win here, skip it.

The "reward" hiding in a line is

    E = S − 5

If `E = 0` the line is dead. Otherwise `E` is the ×2/×3 value still hidden (each ×2 counts
1, each ×3 counts 2), so `E ≥ 1` means at least one valuable tile is still there.

## After you flip

Re-read a line by subtracting what you've already revealed: take away flipped values from
`P` and flipped tiles from `N`, then check the same rules again. Most boards are solved by
doing this over and over as new tiles appear.
