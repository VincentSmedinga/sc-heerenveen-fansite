import type { PublicMatch, PublicStandingsRow } from '@fansite/db/queries'
import type { FormResult } from '@fansite/design-system'

import { pointsPerWinIn } from '@fansite/db/season'
import { pointsOf } from '@fansite/design-system'

import { ourClub } from './match-page'
import { leagueOf, leagueResultsOf } from './matches'

/** The season before a season: `2025/26` before `2026/27`, `1999/00` before `2000/01`. */
export const seasonBefore = (season: string) => {
  const start = Number(season.slice(0, 4)) - 1

  return `${start}/${String((start + 1) % 100).padStart(2, '0')}`
}

/**
 * The season before the one a card shows, as the dotted line of the chart "Verloop van het
 * seizoen" and the words next to it.
 */
export type SeasonComparison = {
  /**
   * True when the season before counted two points for a win and the season of the card counts
   * three: the card then counts that season with three, and says so.
   */
  includesTwoPointSeasons: boolean
  /** The league of the season before when it is another, such as `Eerste divisie`. */
  league?: string | undefined
  /** The season before, such as `2025/26`. */
  previous: string
  /** The results of the league of the season before, the oldest first. */
  previousResults: FormResult[]
  /** The season of the card, such as `2026/27`. */
  season: string
}

/** What a season gives to be held against another: its matches and its table. */
type SeasonData = { matches: readonly PublicMatch[]; standings: readonly PublicStandingsRow[] }

/**
 * The points after the same number of matches in both seasons, as a sentence: "Na 13
 * wedstrijden: 24 punten. In 2025/26 waren dat er 17." The number of matches is that of the
 * shorter of the two seasons, and both are counted with `perWin` points for a win.
 */
export function comparisonSentence(
  results: readonly FormResult[],
  { previous, previousResults }: Pick<SeasonComparison, 'previous' | 'previousResults'>,
  perWin: 2 | 3,
) {
  const count = Math.min(results.length, previousResults.length)
  const pointsIn = (list: readonly FormResult[]) =>
    list.slice(0, count).reduce((sum, result) => sum + pointsOf(result, perWin), 0)
  const [now, before] = [pointsIn(results), pointsIn(previousResults)]

  return `Na ${count === 1 ? '1 wedstrijd' : `${count} wedstrijden`}: ${now} ${now === 1 ? 'punt' : 'punten'}. In ${previous} ${before === 1 ? 'was' : 'waren'} dat er ${before}.`
}

/**
 * The season before a season to hold the chart against, or nothing when it can't be done
 * honestly: there is no season before, either season has no result of the league, or we don't
 * have every result of a season that is over (`current` is the season going on), so that
 * "after the same number of matches" would be no comparison. A season before in another
 * league, or with another number of matches, is held against all the same.
 */
export function seasonComparisonOf({
  current,
  data,
  previous,
  season,
}: {
  current: boolean
  data: SeasonData
  previous: (SeasonData & { season: string }) | undefined
  season: string
}): SeasonComparison | undefined {
  if (previous === undefined) return undefined

  const previousResults = leagueResultsOf([...previous.matches])

  if (previousResults.length === 0 || leagueResultsOf([...data.matches]).length === 0) return undefined

  if (!knowsEveryResult(previous) || (!current && !knowsEveryResult(data))) return undefined

  const league = leagueOf(previous.matches)

  return {
    includesTwoPointSeasons: pointsPerWinIn(previous.season) === 2 && pointsPerWinIn(season) === 3,
    league: league === leagueOf(data.matches) ? undefined : league,
    previous: previous.season,
    previousResults,
    season,
  }
}

/**
 * Whether we have every result of the league of a season: as many as the table says we played.
 * Without our row in the table we can't tell, so we don't. The season going on is not asked: it
 * has the matches it has played.
 */
function knowsEveryResult({ matches, standings }: SeasonData) {
  const league = leagueOf(matches)
  const ours = standings.find((row) => row.club === ourClub && row.competition === league)

  return ours !== undefined && ours.played === leagueResultsOf([...matches]).length
}
