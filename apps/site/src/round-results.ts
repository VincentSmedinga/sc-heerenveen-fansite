import type { PublicLeagueResult, PublicMatch, PublicStandingsRow } from '@fansite/db/queries'

/** The name of our own club in the table and in the results. */
const ourClub = 'sc Heerenveen'

/** The round of a match of the league, such as `Speelronde 13`. The cup has other rounds. */
const leagueRound = /^Speelronde (\d+)$/u

/** The other results of the round of one of our league matches, for the card Speelronde. */
export type RoundResultsData = {
  /** The results, by day, then by the home club from A to Z. */
  matches: PublicLeagueResult[]
  /**
   * The line under the list while the round is not finished, such as `Nog 4 wedstrijden te
   * spelen.`
   */
  note: string | undefined
  /** The number of the round. */
  round: number
}

/**
 * The other matches of the round of `match` that were played (`league_results` holds only
 * those), without ours, by day and on one day by the home club from A to Z. A postponed match
 * keeps the round it was postponed from, as the import stores it. Undefined when the match is
 * not one of the Eredivisie, or when no other match of its round was played, as in a season
 * whose pages have no results of other clubs: the page then has no card.
 *
 * In the current season (`current`) a round that is not finished says how many matches are
 * still to come: half the clubs of the table, less ours, less the ones played. Without a table
 * it says nothing, and a season that is over never gets its missing matches, so it says nothing
 * either.
 */
export function roundResultsOf(
  match: Pick<PublicMatch, 'competition' | 'round'>,
  results: readonly PublicLeagueResult[],
  standings: readonly Pick<PublicStandingsRow, 'club'>[],
  current: boolean,
): RoundResultsData | undefined {
  const found = leagueRound.exec(match.round)

  if (match.competition !== 'Eredivisie' || found === null) {
    return undefined
  }

  const round = Number(found[1])
  const matches = results
    .filter((result) => result.round === round && result.homeClub !== ourClub && result.awayClub !== ourClub)
    .toSorted(
      (a, b) =>
        a.playedOn.localeCompare(b.playedOn) || a.homeClub.localeCompare(b.homeClub, 'nl', { sensitivity: 'base' }),
    )

  if (matches.length === 0) {
    return undefined
  }

  const toCome = current ? Math.floor(standings.length / 2) - 1 - matches.length : 0

  return {
    matches,
    note: toCome > 0 ? `Nog ${toCome} ${toCome === 1 ? 'wedstrijd' : 'wedstrijden'} te spelen.` : undefined,
    round,
  }
}
