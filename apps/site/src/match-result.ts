import type { FormResult } from '@fansite/design-system'

/** How a played match went for sc Heerenveen, whichever side it played on. */
export type MatchResult = 'draw' | 'loss' | 'win'

/**
 * What the result of a match needs: our goals and the goals of the opponent, and the result of
 * the shoot-out when there was one. The shoot-out is `null` (or left out) for a match without.
 */
export type Scored = {
  goalsAgainst: number
  goalsFor: number
  penaltiesAgainst?: null | number | undefined
  penaltiesFor?: null | number | undefined
}

/**
 * The order of two results from the best for sc Heerenveen to the worst, for every place that
 * ranks results: the biggest win and the biggest defeat, and the lists from good to bad. The
 * goal difference decides first. With an equal difference the number of goals does: a win or a
 * draw with more goals is the better one, and a defeat with more goals the worse one, so 8–3 is
 * a bigger defeat than 5–0 (#2965). A level score that a shoot-out lost is a defeat, after the
 * level scores that were not lost. It is zero for two equal results, so the caller decides
 * what comes then, such as the date. A count of a score has no shoot-out, so it gives its
 * `outcome`.
 */
export function compareResults(a: Scored & { outcome?: MatchResult }, b: Scored & { outcome?: MatchResult }): number {
  const margin = a.goalsFor - a.goalsAgainst
  const difference = b.goalsFor - b.goalsAgainst - margin

  if (difference !== 0) {
    return difference
  }

  const lost = (result: typeof a) => margin < 0 || (margin === 0 && (result.outcome ?? resultOf(result)) === 'loss')
  const totalA = a.goalsFor + a.goalsAgainst
  const totalB = b.goalsFor + b.goalsAgainst

  return Number(lost(a)) - Number(lost(b)) || (lost(a) ? totalA - totalB : totalB - totalA)
}

/**
 * How a played match went for sc Heerenveen. It is the one rule for winning, drawing and
 * losing: every place that counts wins, draws and losses (the letters W, G and V, the streaks,
 * the records, the results per head coach) asks it, so they can't disagree. A shoot-out decides
 * the match when there was one, because a cup tie knows no draw. Otherwise the goals decide.
 * The goals and the goal difference keep counting the score after extra time, shoot-out left
 * out, so a match won on penalties is a win with level goals.
 */
export function resultOf({ goalsAgainst, goalsFor, penaltiesAgainst, penaltiesFor }: Scored): MatchResult {
  const [ours, theirs] =
    penaltiesFor !== null && penaltiesFor !== undefined && penaltiesAgainst !== null && penaltiesAgainst !== undefined
      ? [penaltiesFor, penaltiesAgainst]
      : [goalsFor, goalsAgainst]

  return ours > theirs ? 'win' : ours < theirs ? 'loss' : 'draw'
}

const letters = { draw: 'G', loss: 'V', win: 'W' } as const satisfies Record<MatchResult, FormResult>

/** The letter of the form for a match: `W` won, `G` drawn and `V` lost. */
export const letterOf = (match: Scored): FormResult => letters[resultOf(match)]

/**
 * The shoot-out of a match as the props of `Match`: both scores when it had one, and
 * nothing when it had none, so a list passes it on with a spread.
 */
export const shootOutOf = ({
  penaltiesAgainst,
  penaltiesFor,
}: Pick<Scored, 'penaltiesAgainst' | 'penaltiesFor'>):
  { penaltiesAgainst: number; penaltiesFor: number } | { penaltiesAgainst?: never; penaltiesFor?: never } =>
  penaltiesFor !== null && penaltiesFor !== undefined && penaltiesAgainst !== null && penaltiesAgainst !== undefined
    ? { penaltiesAgainst, penaltiesFor }
    : {}
