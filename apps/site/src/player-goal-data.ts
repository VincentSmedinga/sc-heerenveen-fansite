import { type AllTimeMatch, matchKey, type PlayerRecords } from './all-time-players'
import { reasonOf } from './errors'
import { getPersonBirthDates, getReportSeasons } from './matches'
import { getReportAddresses } from './report-data'

/**
 * What the theme page Doelpunten of Spelers, for a season and for all seasons, and the list
 * pages under it need besides the matches: the birth dates, for the youngest and the oldest
 * scorer, and the addresses of the pages of matches. Both are extras: when they can't be read,
 * the page is shown without them and the error is logged.
 */

/**
 * The addresses of one season as the other cards key them: by season, competition and round
 * (see `matchKey`), from the addresses of `readSeasonReportHrefs`.
 */
export function keyedBySeason(season: string, hrefs: ReadonlyMap<string, string>): ReadonlyMap<string, string> {
  return new Map(
    [...hrefs].map(([key, href]) => {
      const [competition = '', round = ''] = key.split('|')

      return [matchKey(season, competition, round), href]
    }),
  )
}

/**
 * The full birth dates of the people, by person, for the youngest and the oldest scorer. When
 * they can't be read nobody has one, so those two records are left out.
 */
export async function readBirthDates(path: string): Promise<ReadonlyMap<number, string>> {
  try {
    return await getPersonBirthDates()
  } catch (error) {
    console.error(`Could not read the birth dates of the players for ${path}: ${reasonOf(error)}`)

    return new Map()
  }
}

/**
 * The addresses of the pages of the matches in which a record was made, and of the matches in
 * `listed` (those of the hattricks, or of the wins), by season, competition and round (see
 * `matchKey`). Only a season whose line-ups we have has pages for its matches, so no other
 * season is asked. A season that can't be read has no links.
 */
export async function readReportHrefs(
  path: string,
  records: PlayerRecords,
  listed: readonly { match: Pick<AllTimeMatch, 'season'> }[],
): Promise<ReadonlyMap<string, string>> {
  const hrefs = new Map<string, string>()
  const seasons = new Set([
    ...listed.map(({ match }) => match.season),
    ...Object.values(records).flatMap((record) => record.entries.map((entry) => entry.match?.season ?? '')),
  ])

  if (seasons.size === 0) {
    return hrefs
  }

  let withReports: readonly string[]

  try {
    withReports = await getReportSeasons()
  } catch (error) {
    console.error(`Could not read the seasons with line-ups for ${path}: ${reasonOf(error)}`)

    return hrefs
  }

  for (const season of seasons) {
    if (!withReports.includes(season)) {
      continue
    }

    try {
      for (const [key, href] of await getReportAddresses(season)) {
        const [competition = '', round = ''] = key.split('|')

        hrefs.set(matchKey(season, competition, round), href)
      }
    } catch (error) {
      console.error(`Could not read the match reports for ${path}: ${reasonOf(error)}`)
    }
  }

  return hrefs
}

/**
 * The addresses of the pages of the matches of one season, by competition and round (as
 * `competition|round`), for the matches under a row of Doelpuntenmakers or of Invallers die
 * scoorden. Only a season whose line-ups we have has pages for its matches. A season that can't
 * be read has no links: the matches are then shown as plain text and the error is logged.
 */
export async function readSeasonReportHrefs(path: string, season: string): Promise<ReadonlyMap<string, string>> {
  try {
    return (await getReportSeasons()).includes(season) ? await getReportAddresses(season) : new Map()
  } catch (error) {
    console.error(`Could not read the match reports of ${season} for ${path}: ${reasonOf(error)}`)

    return new Map()
  }
}
