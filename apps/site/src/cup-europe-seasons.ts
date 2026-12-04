import type { AllMatch } from './matches'

import { countsFor } from './competition'
import { cupOutcomeOf, cupRunningOf } from './cup-outcome'

export type CupSeason<Match extends SeasonMatch = AllMatch> = {
  /** The last cup match of the season that has been played, if there is one. */
  last: Match | undefined
  progress: SeasonProgress
  season: string
}

/**
 * What the cards De beker per seizoen and Europa per seizoen of the theme pages Beker and
 * Europa say about each season (#1819). A cancelled match counts for nothing.
 */

export type EuropeSeason = {
  progress: SeasonProgress
  season: string
  /** The European competitions of the season, in the order we played them. */
  tournaments: string[]
}

/**
 * What the cards need to know of a match of a season: the season, and what `cup-outcome.ts`
 * reads. The matches of one season (`PublicMatch`) with their `season` are enough, so Seizoen
 * says the same words (see `season-cup-europe.ts`).
 */
export type SeasonMatch = Pick<
  AllMatch,
  | 'competition'
  | 'goalsAgainst'
  | 'goalsFor'
  | 'matchDate'
  | 'penaltiesAgainst'
  | 'penaltiesFor'
  | 'round'
  | 'season'
  | 'status'
>

/**
 * How far we got in a season: in words, or not known. `unnamed` is not known because the round
 * has no name, as in the old European matches (the old cup matches have their names since
 * #1866), and `unknown` for any other reason, such as a result we miss.
 */
export type SeasonProgress = { kind: 'text'; text: string } | { kind: 'unknown' } | { kind: 'unnamed' }

/** What De beker per seizoen says of the cup of the current season while it is still going. */
export const cupRunning = 'Nog bezig'

/** The name of a round of the old matches, `Wedstrijd 6`, which is only a number. */
const numberedRound = /^Wedstrijd \d+$/u

function cupProgressOf(matches: readonly SeasonMatch[], current: boolean): SeasonProgress {
  const outcome = cupOutcomeOf(matches)

  if (outcome !== undefined) {
    return { kind: 'text', text: outcome.kind === 'won' ? 'Gewonnen' : outcome.line }
  }
  if (current && cupRunningOf(matches)) {
    return { kind: 'text', text: cupRunning }
  }

  return { kind: 'unknown' }
}

/**
 * The matches of each season that has one of those `counts` picks, the newest season first, the
 * matches of a season from the first to the last.
 */
function perSeason<Match extends SeasonMatch>(matches: readonly Match[], counts: (match: Match) => boolean) {
  const seasons = new Map<string, Match[]>()

  for (const match of matches.filter((candidate) => candidate.status !== 'cancelled' && counts(candidate))) {
    seasons.set(match.season, [...(seasons.get(match.season) ?? []), match])
  }

  return [...seasons]
    .toSorted(([a], [b]) => b.localeCompare(a))
    .map(([season, own]) => ({ matches: own.toSorted((a, b) => a.matchDate.localeCompare(b.matchDate)), season }))
}

/**
 * How the KNVB Beker went in each season with a cup match: how it ended (see `cupOutcomeOf`),
 * or "Nog bezig" while the cup of the current season is still going.
 */
export const cupSeasonsOf = <Match extends SeasonMatch>(
  matches: readonly Match[],
  current: string,
): CupSeason<Match>[] =>
  perSeason(matches, (match) => match.competition === 'KNVB Beker').map(({ matches: own, season }) => ({
    last: own.findLast((match) => match.status === 'played' || match.status === 'result_unknown'),
    progress: cupProgressOf(own, season === current),
    season,
  }))

/**
 * Our European seasons: the European cups of the switch of competitions, without the play-offs
 * for a European place. How far we got is the round of the last European match of the season,
 * without the part after the comma: "Groepsfase" of "Groepsfase, wedstrijd 3/4".
 */
export const europeSeasonsOf = (matches: readonly SeasonMatch[]): EuropeSeason[] =>
  perSeason(matches, (match) => countsFor(match.competition, 'europe')).map(({ matches: own, season }) => {
    const round = own.at(-1)?.round ?? ''

    return {
      progress: numberedRound.test(round) ? { kind: 'unnamed' } : { kind: 'text', text: round.split(',')[0] ?? round },
      season,
      tournaments: [...new Set(own.map((match) => match.competition))],
    }
  })

/**
 * The seasons we have matches of but no cup match, the oldest first. The current season is not
 * one of them: its cup may still have to begin.
 */
export function seasonsWithoutCup(seasons: readonly string[], cup: readonly CupSeason[], current: string) {
  const withCup = new Set(cup.map(({ season }) => season))

  return seasons.filter((season) => season !== current && !withCup.has(season)).toSorted((a, b) => a.localeCompare(b))
}
