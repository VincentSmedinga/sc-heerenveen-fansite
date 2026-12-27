import type { CompetitionChoice } from './competition'
import type { AllMatch, FinalPlace } from './matches'

import { seasonTalliesOf, type SeasonTally } from './seasonTally'

/** The seasons over of which the league table counts more results than we have. */
export type LeagueGaps = {
  /** `1991/92`: a card doesn't count the league matches of these seasons a second time. */
  seasons: readonly string[]
  /** One sentence for each of them (see `missingResultsOf`). */
  sentences: readonly string[]
}

/**
 * What we miss of the seasons of the table that are over: a sentence for each one whose
 * league table counts more matches than we have a result of in the league (`leagueTallies`).
 * The season going on and a season without a table say nothing.
 */
export function missingResultsOf(
  places: readonly FinalPlace[],
  seasons: readonly string[],
  leagueTallies: ReadonlyMap<string, SeasonTally>,
) {
  return places.flatMap(({ now, row, season }) => {
    if (now || row === undefined || !seasons.includes(season)) {
      return []
    }

    const tally = leagueTallies.get(season)
    const unknown = row.played - (tally === undefined ? 0 : tally.won + tally.drawn + tally.lost)

    return unknown > 0 ? [missingResultsSentence(season, unknown, row.played)] : []
  })
}

/** The sentence of a season whose league table counts `unknown` matches we don't have. */
export const missingResultsSentence = (season: string, unknown: number, played: number) =>
  `Van ${unknown} van de ${played} competitiewedstrijden van ${season} kennen we de uitslag niet.`

export const noLeagueGaps: LeagueGaps = { seasons: [], sentences: [] }

/**
 * The gaps of the league that a card with `choice` says, of `season` or of every season. The
 * cup and Europe have no table to count against, so they have none. `matches` are those of
 * every season; without them (they could not be read) a card says nothing.
 */
export function leagueGapsOf(
  places: readonly FinalPlace[],
  matches: readonly AllMatch[],
  choice: CompetitionChoice,
  season?: string,
): LeagueGaps {
  if ((choice !== 'all' && choice !== 'league') || matches.length === 0) {
    return noLeagueGaps
  }

  const tallies = seasonTalliesOf(matches, 'league')
  const seasons = (season === undefined ? places.map((place) => place.season) : [season]).filter(
    (one) => missingResultsOf(places, [one], tallies).length > 0,
  )

  return { seasons, sentences: missingResultsOf(places, seasons, tallies) }
}
