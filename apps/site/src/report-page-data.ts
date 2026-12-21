import { reasonOf } from './errors'
import { getReportSeasons } from './matches'
import { hasGoalInvolvement } from './report-figures'
import { getSeasonReportFigures } from './season-report-figures'

/**
 * What the theme pages Doelpunten and Speeltijd of Spelers read from the match reports. Both
 * show cards with the figures of the reports of a season, so they share the reading. Every
 * function logs the error with the `path` of the page that asked, and returns undefined: the
 * page decides what it does without.
 */

export type SeasonReportFigures = Awaited<ReturnType<typeof getSeasonReportFigures>>
type Choice = Parameters<typeof getSeasonReportFigures>[1]

/**
 * The figures from the match reports of the season, or undefined when they could not be read
 * (the error is logged).
 */
export async function loadReportFigures(
  path: string,
  season: string,
  competition: Choice,
): Promise<SeasonReportFigures | undefined> {
  try {
    return await getSeasonReportFigures(season, competition)
  } catch (error) {
    console.error(`Could not read the match reports for ${path}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * The seasons that have a match report, the oldest first, or undefined when they could not be
 * read (the error is logged). The link to the latest season with line-ups is an extra.
 */
export async function loadReportSeasons(path: string) {
  try {
    return await getReportSeasons()
  } catch (error) {
    console.error(`Could not read the seasons with reports for ${path}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * Whether the season has the card Betrokken bij doelpunten (`hasGoalInvolvement`), judged on
 * all the matches of the season. With the competition of the reader at `all` those are the
 * figures at hand; otherwise the figures of the whole season are read. A season whose figures
 * can't be read has no card (the error is logged): the card is an extra.
 */
export async function seasonHasGoalInvolvement(
  path: string,
  season: string,
  competition: Choice,
  figures: SeasonReportFigures,
) {
  if (competition === 'all') {
    return hasGoalInvolvement(figures)
  }

  const whole = await loadReportFigures(path, season, 'all')

  return whole !== undefined && hasGoalInvolvement(whole)
}
