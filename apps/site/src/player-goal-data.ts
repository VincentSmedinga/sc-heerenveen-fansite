import { type AllTimeMatch, matchKey, type PlayerRecords } from './all-time-players'
import { reasonOf } from './errors'
import { getMatchSeasons, getPersonBirthDates } from './matches'
import { logFailedPart } from './part-failure'
import { getRecordAddresses } from './record-data'

/**
 * What the theme page Doelpunten of Spelers, for a season and for all seasons, and the list
 * pages under it need besides the matches: the birth dates, for the youngest and the oldest
 * scorer, and the addresses of the pages of matches. Both are extras: when they can't be read,
 * the page is shown without them and the error is logged.
 */

/**
 * The addresses of one season as the other cards key them: by season, competition and round
 * (see `matchKey`), from the addresses of `readSeasonRecordHrefs`.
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
    logFailedPart(`Could not read the birth dates of the players for ${path}: ${reasonOf(error)}`)

    return new Map()
  }
}

/**
 * The addresses of the pages of the matches in which a record was made, and of the matches in
 * `listed` (those of the hattricks, or of the wins), by season, competition and round (see
 * `matchKey`). Every played match has a page (#2744), so every season of the matches is asked.
 * A season that can't be read has no links.
 */
export async function readRecordHrefs(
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

  let withMatches: readonly string[]

  try {
    withMatches = await getMatchSeasons()
  } catch (error) {
    logFailedPart(`Could not read the seasons of the matches for ${path}: ${reasonOf(error)}`)

    return hrefs
  }

  for (const season of seasons) {
    if (!withMatches.includes(season)) {
      continue
    }

    try {
      for (const [key, href] of await getRecordAddresses(season)) {
        const [competition = '', round = ''] = key.split('|')

        hrefs.set(matchKey(season, competition, round), href)
      }
    } catch (error) {
      logFailedPart(`Could not read the match records for ${path}: ${reasonOf(error)}`)
    }
  }

  return hrefs
}

/**
 * The addresses of the pages of the matches of one season, by competition and round (as
 * `competition|round`), for the matches under a row of Doelpuntenmakers or of Invallers die
 * scoorden. A season that can't be read has no links: the matches are then shown as plain text
 * and the error is logged.
 */
export async function readSeasonRecordHrefs(path: string, season: string): Promise<ReadonlyMap<string, string>> {
  try {
    return (await getMatchSeasons()).includes(season) ? await getRecordAddresses(season) : new Map()
  } catch (error) {
    logFailedPart(`Could not read the match records of ${season} for ${path}: ${reasonOf(error)}`)

    return new Map()
  }
}
