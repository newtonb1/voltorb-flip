import type { SolverResult } from '../core/solver'

export interface ExplainerRefs {
  root: HTMLDivElement
  emptyMessage: HTMLParagraphElement
  stats: HTMLDivElement
  consistentCount: HTMLSpanElement
  safeCount: HTMLSpanElement
  deadCount: HTMLSpanElement
}

export interface ExplainerData {
  result: SolverResult | null
  deadLines: number
}

export function buildExplainer(): ExplainerRefs {
  const root = el('div', 'explainer')

  const playIntro = buildPlayIntro()
  const solverIntro = buildSolverIntro()

  const emptyMessage = document.createElement('p')
  emptyMessage.className = 'explainer-empty'
  emptyMessage.textContent = 'Enter clues that match at least one possible board to see live stats.'

  const stats = el('div', 'explainer-stats')
  const consistentStat = buildStat('Consistent boards')
  const safeStat = buildStat('Guaranteed-safe tiles')
  const deadStat = buildStat('Dead lines')
  stats.append(consistentStat.root, safeStat.root, deadStat.root)

  root.append(playIntro, solverIntro, emptyMessage, stats)

  return {
    root,
    emptyMessage,
    stats,
    consistentCount: consistentStat.value,
    safeCount: safeStat.value,
    deadCount: deadStat.value,
  }
}

export function renderExplainer(refs: ExplainerRefs, data: ExplainerData): void {
  const hasResult = data.result !== null
  refs.stats.classList.toggle('visible', hasResult)
  refs.emptyMessage.classList.toggle('visible', !hasResult)

  if (data.result) {
    refs.consistentCount.textContent = data.result.consistentGrids.toLocaleString()
    refs.safeCount.textContent = String(data.result.estimates.filter((e) => e.pVoltorb === 0).length)
    refs.deadCount.textContent = String(data.deadLines)
  }
}

// ---------- Play panel copy ----------

function buildPlayIntro(): HTMLDivElement {
  const root = el('div', 'explainer-intro explainer-intro-play')
  root.append(
    heading('How to Play'),

    subheading('Goal'),
    paragraph(
      'The goal is to flip every ×2 and ×3 tile on the board. The ×1 tiles and the Voltorbs do not need to be flipped and may remain hidden. Flipping a Voltorb ends the round immediately, and all coins collected during that round are lost.',
    ),

    subheading('Coins'),
    paragraph('Coins multiply together as tiles are flipped. Flipping tiles worth m₁, m₂, m₃, and so on produces a running total of:'),
    formula('coins = m₁ · m₂ · m₃ · …'),
    paragraph(
      'Flipping a ×1 tile does not change the total, since multiplying by 1 leaves a number unchanged. Flipping a Voltorb resets the round’s coins back to 0. The maximum a board can pay out, when every ×2 and ×3 tile is flipped and no Voltorb is hit, is:',
    ),
    formula('2^(N₂) · 3^(N₃)'),
    paragraph('Here N₂ is how many ×2 tiles are on the board, and N₃ is how many ×3 tiles are on the board.'),

    subheading('The hints'),
    paragraph('Each row and each column on the board has its own hint, shown as two numbers next to that row or column:'),
    formula('P = points, the sum of every tile’s value in that line', 'V = Voltorbs, how many Voltorbs are hidden somewhere in that line'),

    subheading('Reading a line'),
    paragraph('For any single line of 5 tiles, whether a row or a column, two more numbers can be defined from P and V:'),
    formula('S = P + V, called the characteristic sum', 'N = 5 − V, how many tiles in the line are numbers rather than Voltorbs'),
    paragraph('Two situations can be recognized immediately:'),
    formula(
      'V = 0  →  a safe line. It contains no Voltorbs at all, so every tile in it can be flipped.',
      'S = 5  →  a dead line. Everything remaining in it is ×1 tiles and Voltorbs, so nothing in it is worth flipping.',
    ),
    paragraph('Beyond those two cases, the amount of value still hidden in a line is:'),
    formula('E = S − 5'),
    paragraph(
      'If E equals 0, the line is dead: there is nothing valuable left to find in it. If E is 1 or more, the line still has at least one ×2 or ×3 tile hidden in it somewhere. Each hidden ×2 tile adds 1 to E, and each hidden ×3 tile adds 2 to E.',
    ),

    subheading('After a flip'),
    paragraph(
      'Once some tiles in a line have been flipped, that line can be re-read using its updated numbers. Subtract the value of each flipped tile from P, and subtract 1 from N for each flipped tile. Applying the same rules again with these updated P and N values reveals more information. Most boards are solved by repeating this process, re-checking each line every time a new tile is flipped anywhere on the board.',
    ),
  )
  return root
}

// ---------- Solver tool copy ----------

function buildSolverIntro(): HTMLDivElement {
  const root = el('div', 'explainer-intro explainer-intro-solver')
  root.append(
    heading('How the Solver Works'),

    subheading('Notation'),
    paragraph(
      'This panel reuses P, V, S, N, and E from the play screen’s help panel, and introduces a few additional symbols for describing probabilities and coins:',
    ),
    formula(
      'P, V = a line’s points and Voltorbs',
      'S = P + V     N = 5 − V     E = S − 5',
      'p₁, p₂, p₃, p_V = the chance a tile is a ×1, ×2, ×3, or Voltorb',
      'C = the coins collected so far this round',
    ),

    subheading('What the solver actually does'),
    paragraph(
      'The solver starts by working out every possible board that could produce the given hints and known tiles. It looks at the ten row and column hints, together with any tiles already flipped, and searches for every combination of ×1s, ×2s, ×3s, and Voltorbs across all 25 tiles that satisfies every single hint at the same time. This list of matching boards is called 𝓑.',
    ),
    paragraph(
      'To build 𝓑, the solver works through the grid one row at a time. For each row, it lists every arrangement of five tiles that matches that row’s own (P, V) hint. As it adds each row, it checks whether the columns filled in so far could still possibly match their own column hints, and it throws away any row choice that makes a column hint impossible to satisfy later. By the time it reaches the last row, only boards that satisfy all ten hints together are left in 𝓑.',
    ),
    paragraph(
      'This matters because it means the solver checks all ten hints as one connected puzzle, rather than ten separate ones. Each tile belongs to exactly one row and one column at the same time, so a row and a column always overlap and constrain each other. A method that worked out each line’s odds on its own, without checking how the lines overlap, would miss those connections and end up with the wrong numbers. Because this solver only keeps boards that satisfy every hint everywhere at once, its numbers correctly account for how each line limits what the others can be.',
    ),
    paragraph(
      'Once 𝓑 is built, the solver treats every board left in it as equally likely to be the real board. For a single unflipped tile, it counts how many boards in 𝓑 have that tile as a ×1, how many have it as a ×2, how many have it as a ×3, and how many have it as a Voltorb. Dividing each of those four counts by the total number of boards in 𝓑 gives the probability of each value for that tile:',
    ),
    formula('p_v = (boards in 𝓑 where the tile is v) / (total boards in 𝓑)'),
    paragraph(
      'The solver repeats this for every unflipped tile on the board. The four probabilities this produces for each tile, one each for ×1, ×2, ×3, and Voltorb, are the numbers that everything else in this panel is built from.',
    ),

    subheading('Moves the solver knows are safe'),
    paragraph(
      'Before recommending any guesses, the solver first reports which tiles it can prove one way or another, with no guessing involved. For each tile, its probability of being a Voltorb, written p_V, is either exactly 0, exactly 1, or somewhere in between:',
    ),
    formula('p_V = 0  →  the tile is guaranteed to be safe', 'p_V = 1  →  the tile is guaranteed to be a Voltorb', 'anything else  →  the tile’s value is not yet certain'),
    paragraph(
      'Every rule a player might use to solve a board by hand, such as recognizing a safe line, a dead line, a line where the numbers are too high for the remaining tiles to all be ×1s, or counting how many Voltorbs must be packed into a line, turns out to be a special case of this. Each of those rules is really just a way of noticing that a tile’s p_V has landed on exactly 0 or exactly 1.',
    ),
    paragraph(
      'Knowing the exact value of every tile is not necessary to be sure of a win. Only the ×2 and ×3 tiles need to be found. Because of this, a board can still have hidden tiles that the solver cannot yet name, while the solver is still able to guarantee a win, since every one of those remaining hidden tiles is provably safe.',
    ),

    subheading('Picking a tile when nothing is certain'),
    paragraph('When no tile is guaranteed safe, the solver has to recommend a guess. It can choose which tile to guess in a few different ways, depending on the objective:'),
    paragraph(
      'MinRisk picks whichever tile is least likely to be a Voltorb. Its only goal is surviving the next flip, even if the tile it picks is unlikely to be a ×2 or ×3.',
    ),
    paragraph(
      'Greedy picks whichever tile is most likely to be a ×2 or a ×3. Its only goal is making progress toward clearing the board, even if that tile also has a high chance of being a Voltorb.',
    ),
    paragraph(
      'Greedy-with-Penalty picks the tile with the best balance of the two: a good chance of being a ×2 or ×3, and a low chance of being a Voltorb. It does this by dividing how likely a tile is to help, its chance of being a ×2 or ×3, by how likely it is to end the round, its chance of being a Voltorb (plus a very small extra number, written ε, so the calculation never divides by zero).',
    ),
    formula(
      'MinRisk              : pick the tile with the lowest p_V',
      'Greedy               : pick the tile with the highest p₂ + p₃',
      'Greedy-with-Penalty  : pick the tile with the highest (p₂ + p₃) / (ε + p_V)',
    ),
    paragraph(
      'This solver uses Greedy-with-Penalty by default. In testing published by other Voltorb Flip solver projects, Greedy-with-Penalty performed about as well as a reinforcement-learning agent trained specifically to play this game, using a much simpler rule. MinRisk is offered as a safer alternative that can be switched to. It survives longer on average, but it will sometimes spend a flip on a tile that is guaranteed to be a ×1, which makes no progress toward clearing the board.',
    ),

    subheading('Thinking about coins across more than one round'),
    paragraph(
      'Clearing a board reliably and ending a play session with as many coins as possible are different goals. A cautious playing style can clear boards very consistently, and still end a session with fewer coins overall than a style that takes a few more risks. Because these two goals can pull in different directions, quitting a round on purpose while ahead can sometimes be the better choice, even though it means giving up the chance to clear that particular board.',
    ),
    paragraph('Here is the basic tradeoff for a single flip. Starting from C coins, flipping one more tile changes the total to:'),
    formula('E[coins after flip] = (1 − p_V) · C · E[m | not Voltorb]'),
    paragraph(
      'and if the tile turns out to be a Voltorb, everything from this round is lost, leaving 0 coins instead. Comparing these two outcomes, flipping is worth it on average when:',
    ),
    formula('(1 − p_V) · E[m | not Voltorb] > 1'),
    paragraph('Two things complicate this simple comparison in real play.'),
    paragraph(
      'The first is that stopping partway through a board does not collect the clearing bonus. Winning a round requires flipping every single ×2 and ×3 tile, not just some of them. So the real decision at any point is not only about the next flip. It is a choice between quitting immediately and keeping the C coins already collected, or continuing all the way through the rest of the board and accepting the Voltorb risk of every remaining flip along the way.',
    ),
    paragraph(
      'The second is that losing a round does not just cost the coins from that round. Busting also lowers the current level, which lowers the maximum number of coins any future round can pay out. A lower level does mean fewer Voltorbs on the board, which makes future rounds a bit easier to clear. Level 8 pays far more than level 1, up to 3,456 coins per round compared with 24 coins per round at level 1, but reaching level 8 and staying there requires winning five rounds in a row, each of which needs at least 8 correct flips.',
    ),
    paragraph(
      'Put together, this makes the full decision sequential: at every point in the game, a choice is made between multiple options, and each choice changes what options and risks come next. The kind of tool built for problems like this is called a Markov decision process, a mathematical way of finding the best sequence of decisions when each decision affects future options and coin totals. The information such a process would need to track is roughly the current level, how many of the five rounds required to win at level 8 have already been won, and the state of the current board.',
    ),
    paragraph(
      'In practice, continuing is usually the right call. A successful clear typically multiplies the round’s coins by at least four, and even a late-game guess, made after most of a board is already revealed, is rarely worse than a coin flip. Quitting tends to be worth it mainly in a few specific situations: when the current coin total is already large compared to what is left to gain, when protecting a level or a win streak that would be costly to lose, or when approaching the 50,000 coin cap.',
    ),
    note(
      'This tool does not calculate any of the above. The live recommendation shown in the Solver tool only ever indicates which tile is safest or most valuable to flip next. It does not indicate when to quit, and it does not track level, win streak, or coins collected across a session. Working out the exact coin thresholds where quitting becomes better than continuing, for every level and every board state, is a harder problem that has not been built into this tool yet.',
    ),
  )
  return root
}

// ---------- shared copy helpers ----------

function buildStat(label: string): { root: HTMLDivElement; value: HTMLSpanElement } {
  const root = el('div', 'explainer-stat')
  const value = el('span', 'explainer-stat-value')
  const caption = el('span', 'explainer-stat-label')
  caption.textContent = label
  root.append(value, caption)
  return { root, value }
}

function heading(text: string): HTMLHeadingElement {
  const node = document.createElement('h3')
  node.className = 'explainer-heading'
  node.textContent = text
  return node
}

function subheading(text: string): HTMLHeadingElement {
  const node = document.createElement('h4')
  node.className = 'explainer-subheading'
  node.textContent = text
  return node
}

function paragraph(text: string): HTMLParagraphElement {
  const p = document.createElement('p')
  p.textContent = text
  return p
}

function note(text: string): HTMLParagraphElement {
  const p = document.createElement('p')
  p.className = 'explainer-note'
  p.textContent = text
  return p
}

function formula(...lines: string[]): HTMLDivElement {
  const div = el('div', 'explainer-formula')
  lines.forEach((line, i) => {
    if (i > 0) div.append(document.createElement('br'))
    div.append(document.createTextNode(line))
  })
  return div
}

function el<K extends keyof HTMLElementTagNameMap = 'div'>(tag: K, className: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  node.className = className
  return node
}
