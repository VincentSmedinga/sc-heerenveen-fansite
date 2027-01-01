import { reasonOf } from './errors'
import { getRecordSeasons } from './matches'
import { logFailedPart } from './part-failure'
import { getSeasonRecordFigures } from './season-record-figures'

/**
 * What the theme pages Doelpunten and Speeltijd of Spelers read from the match records. Both
 * show cards with the figures of the records of a season, so they share the reading. Every
 * function logs the error with the `path` of the page that asked, and returns undefined: the
 * page decides what it does without.
 */

export type SeasonRecordFigures = Awaited<ReturnType<typeof getSeasonRecordFigures>>
type Choice = Parameters<typeof getSeasonRecordFigures>[1]

/**
 * The figures from the match records of the season, or undefined when they could not be read
 * (the error is logged).
 */
export async function loadRecordFigures(
  path: string,
  season: string,
  competition: Choice,
): Promise<SeasonRecordFigures | undefined> {
  try {
    return await getSeasonRecordFigures(season, competition)
  } catch (error) {
    logFailedPart(`Could not read the match records for ${path}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * The seasons that have a match record, the oldest first, or undefined when they could not be
 * read (the error is logged). The link to the latest season with line-ups is an extra.
 */
export async function loadRecordSeasons(path: string) {
  try {
    return await getRecordSeasons()
  } catch (error) {
    logFailedPart(`Could not read the seasons with records for ${path}: ${reasonOf(error)}`)

    return undefined
  }
}
