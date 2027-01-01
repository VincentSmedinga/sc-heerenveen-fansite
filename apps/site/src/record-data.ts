import {
  listRecordedMatches,
  listResultGoals,
  listScheduledMatches,
  listUnrecordedMatches,
  phaseOf,
  type ScheduledMatch,
} from '@fansite/db/match-records'
import { seasonOf } from '@fansite/db/season'

import { cacheForKey } from './cache'
import { getDatabase } from './database'
import { reasonOf } from './errors'
import { isCompleteRecord } from './half-time'
import { type MatchPage, type MatchPageKey, matchPageKey } from './match-pages'
import { getMatchSeasons } from './matches'
import { logFailedPart } from './part-failure'
import { seasonSlug } from './seasons'

// The page of a match exists for every played match with a record, whatever its status. A
// record that is `klaar` and that the rules of `@fansite/shared/match-record` find no error in
// is complete; any other record (`bezig`, or one that no longer follows the rules) has a page
// with a notice that it is still being filled in, which search engines do not index and the
// sitemap does not list. A played match without a record has a small page with what we know,
// which search engines may index and the sitemap lists (see _Elke gespeelde wedstrijd zonder
// verslag heeft een pagina_ in docs/beslissingen/site/). A match that is still being
// played (`scheduled`) has a page too once it has a record, and it is "Live" from its kick-off
// (see `phaseOf`). A match that is still `scheduled` and has no record has a page too, the
// Voorbeschouwing, until there is result data: a record, or another status (see
// `getPreviewMatches`).

// The score at half-time and the check for a complete record moved to `half-time.ts`; they stay
// importable from here.
export { isCompleteRecord } from './half-time'

/** The base address of the matches page, which the address of a match builds on. */
const matchesPath = '/wedstrijden'

/** The address of the page of a match: the season, the day and the slug of the opponent. */
export const recordAddress = (season: string, matchDate: string, clubSlug: string) =>
  `${matchesPath}/${seasonSlug(season)}/${matchDate}-${clubSlug}`

/**
 * The day and the slug of the opponent in the last part of the address, or undefined for a part
 * that is not one: `2026-11-01-fc-twente` is the day 1 November 2026 and the club `fc-twente`.
 */
export function parseRecordSlug(slug: string): undefined | { clubSlug: string; matchDate: string } {
  const found = /^(\d{4}-\d{2}-\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)$/u.exec(slug)
  const matchDate = found?.[1]
  const clubSlug = found?.[2]

  if (matchDate === undefined || clubSlug === undefined) {
    return undefined
  }

  const day = new Date(`${matchDate}T00:00:00Z`)

  return Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== matchDate
    ? undefined
    : { clubSlug, matchDate }
}

/** How long the current season is kept: five minutes, and see `liveSeasonPeriod`. */
const currentSeasonPeriod = 5 * 60 * 1000

/** A season that is over doesn't change, so it is kept for an hour. */
const pastSeasonPeriod = 60 * 60 * 1000

async function loadSeasonRecords(season: string) {
  return listRecordedMatches(getDatabase().db, season)
}

/** A match that is live is kept for 15 seconds: a goal shows within half a minute. */
export const liveSeasonPeriod = 15 * 1000

const currentRecords = cacheForKey(currentSeasonPeriod, loadSeasonRecords)
const liveRecords = cacheForKey(liveSeasonPeriod, loadSeasonRecords)
const pastRecords = cacheForKey(pastSeasonPeriod, loadSeasonRecords)

/** The addresses of the pages of the matches of a season, by `<competition>|<round>`. */
export type RecordAddresses = ReadonlyMap<string, string>

/**
 * The addresses of the pages of matches for the sitemap: those with a complete record, and
 * those of the played matches without a record. A page that is not complete is not indexed, so
 * it is not listed, and neither is the page of a match without a known result.
 */
export async function getAllRecordAddresses() {
  const recorded: string[] = []
  const unrecorded: string[] = []

  for (const season of await getMatchSeasons()) {
    for (const record of await getPublicRecords(season)) {
      if (isCompleteRecord(record)) {
        recorded.push(recordAddress(season, record.match.matchDate, record.clubSlug))
      }
    }

    for (const { clubSlug, match } of await getUnrecordedMatches(season)) {
      if (match.status === 'played') {
        unrecorded.push(recordAddress(season, match.matchDate, clubSlug))
      }
    }
  }

  // The records first: they are the pages with the most to read.
  return [...recorded, ...unrecorded]
}

/**
 * The matches of a season that are live at `now`, by `<competition>|<round>` as
 * `getRecordAddresses` has them: still `scheduled`, with a record, and past their kick-off. The
 * lines of a list of matches say "Live" for them.
 */
export async function getLiveRecords(season: string, now = new Date()): Promise<ReadonlySet<string>> {
  return new Set(
    (await getPublicRecords(season))
      .filter((recorded) => phaseOf(recorded.match, now) === 'live')
      .map((recorded) => `${recorded.match.competition}|${recorded.match.round}`),
  )
}

/**
 * The match of the address `/wedstrijden/<seizoen>/<datum>-<club>` when it has a page, or
 * undefined. Only a season that has matches is asked for, and the day and the club must be
 * written the way the address has them.
 */
export async function getPublicRecord(season: string, slug: string) {
  const address = parseRecordSlug(slug)

  if (address === undefined || !(await getMatchSeasons()).includes(season)) {
    return undefined
  }

  return (await getPublicRecords(season)).find(
    (recorded) => recorded.match.matchDate === address.matchDate && recorded.clubSlug === address.clubSlug,
  )
}

/**
 * The matches of a season that have a page (a match with a record that was played or is being
 * played, complete or not), the first first. The caller asks for a season of
 * `getMatchSeasons` only: the cache keeps an entry for every season it is asked for.
 */
export async function getPublicRecords(season: string) {
  const now = new Date()

  if (season !== seasonOf(now)) {
    return pastRecords(season)
  }

  const records = await currentRecords(season)

  // While a match is live, the season is read again every 15 seconds, and only then.
  return records.some((recorded) => phaseOf(recorded.match, now) === 'live') ? liveRecords(season) : records
}

/**
 * The addresses of the pages of the matches of a season, by `<competition>|<round>`, the key
 * that is one match in a season. The lines of a list of matches use it to link to a page that
 * exists.
 */
export async function getRecordAddresses(season: string): Promise<RecordAddresses> {
  const [records, unrecorded] = await Promise.all([getPublicRecords(season), getUnrecordedMatches(season)])
  const addresses = new Map<string, string>()

  // A match without a record has a page too (#2744). A record that came since the matches
  // without one were read wins.
  for (const { clubSlug, match } of unrecorded) {
    const key = `${match.competition}|${match.round}`

    addresses.set(key, recordAddress(season, match.matchDate, clubSlug))
  }

  for (const recorded of records) {
    const key = `${recorded.match.competition}|${recorded.match.round}`

    addresses.set(key, recordAddress(season, recorded.match.matchDate, recorded.clubSlug))
  }

  return addresses
}

const currentUnrecorded = cacheForKey(currentSeasonPeriod, (season) => listUnrecordedMatches(getDatabase().db, season))
const pastUnrecorded = cacheForKey(pastSeasonPeriod, (season) => listUnrecordedMatches(getDatabase().db, season))

/** The match of the address `/wedstrijden/<seizoen>/<datum>-<club>` without a record. */
export async function getUnrecordedMatch(season: string, slug: string) {
  const address = parseRecordSlug(slug)

  if (address === undefined || !(await getMatchSeasons()).includes(season)) {
    return undefined
  }

  return (await getUnrecordedMatches(season)).find(
    ({ clubSlug, match }) => match.matchDate === address.matchDate && clubSlug === address.clubSlug,
  )
}

/**
 * The matches of a season that have no record and have a page of their own: every played match
 * without one (#2744), and those without a known result (#1622), which say "Uitslag onbekend".
 * The caller asks for a season of `getMatchSeasons` only.
 */
export async function getUnrecordedMatches(season: string): Promise<ScheduledMatch[]> {
  return season === seasonOf(new Date()) ? currentUnrecorded(season) : pastUnrecorded(season)
}

const currentPreviews = cacheForKey(currentSeasonPeriod, (season) => listScheduledMatches(getDatabase().db, season))
const pastPreviews = cacheForKey(pastSeasonPeriod, (season) => listScheduledMatches(getDatabase().db, season))

/**
 * The pages of the matches in a list that runs over seasons, by `matchPageKey`: the page of a
 * record (also of a match that is live) or, for a match that is still scheduled, its
 * Voorbeschouwing, as the lists of one season have them. It reads each season once, from the
 * readings the pages of a season share. A season that can't be read is logged and has no
 * links: a page is more than a link, so the list is shown without them.
 */
export async function getMatchPages(matches: readonly MatchPageKey[], now = new Date()) {
  const pages = new Map<string, MatchPage>()

  for (const season of new Set(matches.map((match) => match.season))) {
    try {
      const [records, previews, live] = await Promise.all([
        getRecordAddresses(season),
        getPreviewAddresses(season),
        getLiveRecords(season, now),
      ])

      for (const match of matches.filter((candidate) => candidate.season === season)) {
        const key = `${match.competition}|${match.round}`
        const href = records.get(key)
        const preview = href === undefined ? previews.get(key) : undefined

        if (href !== undefined || preview !== undefined) {
          pages.set(matchPageKey(match), {
            href: href ?? preview ?? '',
            live: live.has(key),
            preview: preview !== undefined,
          })
        }
      }
    } catch (error) {
      logFailedPart(`Could not read the pages of the matches of ${season}: ${reasonOf(error)}`)
    }
  }

  return pages
}

/**
 * The addresses of the pages of the Voorbeschouwing of a season, by `<competition>|<round>`
 * like `getRecordAddresses`: the lines of a list of matches end with the link
 * "Voorbeschouwing".
 */
export async function getPreviewAddresses(season: string) {
  return new Map(
    (await getPreviewMatches(season)).map(({ clubSlug, match }): [string, string] => [
      `${match.competition}|${match.round}`,
      recordAddress(season, match.matchDate, clubSlug),
    ]),
  )
}

/**
 * The match of the address `/wedstrijden/<seizoen>/<datum>-<club>` when it has the page of the
 * Voorbeschouwing, or undefined (see `getPreviewMatches`).
 */
export async function getPreviewMatch(season: string, slug: string) {
  const address = parseRecordSlug(slug)

  if (address === undefined || !(await getMatchSeasons()).includes(season)) {
    return undefined
  }

  return (await getPreviewMatches(season)).find(
    ({ clubSlug, match }) => match.matchDate === address.matchDate && clubSlug === address.clubSlug,
  )
}

/**
 * The matches of a season that have the page of the Voorbeschouwing: still `scheduled`, without
 * a record and with a club. That is the one rule for the page, its links in the lists and the
 * sitemap, which leaves it out: there is no result data until there is a record or the import
 * gives the match another status, so the page stays after the kick-off. The caller asks for a
 * season of `getMatchSeasons` only.
 */
export async function getPreviewMatches(season: string): Promise<ScheduledMatch[]> {
  return season === seasonOf(new Date()) ? currentPreviews(season) : pastPreviews(season)
}

/** The goals of a match without a record, such as one of the list of results (#2725). */
export const getResultGoals = (matchId: number) => listResultGoals(getDatabase().db, matchId)
