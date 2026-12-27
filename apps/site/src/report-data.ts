import {
  listReportedMatches,
  listResultGoals,
  listScheduledMatches,
  listUnreportedMatches,
  phaseOf,
  type ScheduledMatch,
} from '@fansite/db/match-reports'
import { seasonOf } from '@fansite/db/season'

import { cacheForKey } from './cache'
import { getDatabase } from './database'
import { reasonOf } from './errors'
import { isCompleteReport } from './half-time'
import { type MatchPage, type MatchPageKey, matchPageKey } from './match-pages'
import { getMatchSeasons } from './matches'
import { seasonSlug } from './seasons'

// The page of a match exists for every played match with a report, whatever its status. A
// report that is `klaar` and that the rules of `@fansite/shared/match-report` find no error in
// is complete; any other report (`bezig`, or one that no longer follows the rules) has a page
// with a notice that it is still being filled in, which search engines do not index and the
// sitemap does not list. A played match without a report has a small page with what we know,
// which search engines may index and the sitemap lists (see _Elke gespeelde wedstrijd zonder
// verslag heeft een pagina_ in docs/beslissingen/site/). A match that is still being
// played (`scheduled`) has a page too once it has a report, and it is "Live" from its kick-off
// (see `phaseOf`). A match that is still `scheduled` and has no report has a page too, the
// Voorbeschouwing, until there is result data: a report, or another status (see
// `getPreviewMatches`).

// The score at half-time and the check for a complete report moved to `half-time.ts`; they stay
// importable from here.
export { isCompleteReport } from './half-time'

/** The base address of the matches page, which the address of a match builds on. */
const matchesPath = '/wedstrijden'

/** The address of the page of a match: the season, the day and the slug of the opponent. */
export const reportAddress = (season: string, matchDate: string, clubSlug: string) =>
  `${matchesPath}/${seasonSlug(season)}/${matchDate}-${clubSlug}`

/**
 * The day and the slug of the opponent in the last part of the address, or undefined for a part
 * that is not one: `2026-11-01-fc-twente` is the day 1 November 2026 and the club `fc-twente`.
 */
export function parseReportSlug(slug: string): undefined | { clubSlug: string; matchDate: string } {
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

async function loadSeasonReports(season: string) {
  return listReportedMatches(getDatabase().db, season)
}

/** A match that is live is kept for 15 seconds: a goal shows within half a minute. */
export const liveSeasonPeriod = 15 * 1000

const currentReports = cacheForKey(currentSeasonPeriod, loadSeasonReports)
const liveReports = cacheForKey(liveSeasonPeriod, loadSeasonReports)
const pastReports = cacheForKey(pastSeasonPeriod, loadSeasonReports)

/**
 * The addresses of the pages of the matches of a season, by `<competition>|<round>`, and which
 * of them are of a played match without a report: the name of a link to such a page says
 * "wedstrijd" and not "verslag".
 */
export type ReportAddresses = ReadonlyMap<string, string> & { readonly withoutReport?: ReadonlySet<string> }

/**
 * The addresses of the pages of matches for the sitemap: those with a complete report, and
 * those of the played matches without a report. A page that is not complete is not indexed, so
 * it is not listed, and neither is the page of a match without a known result.
 */
export async function getAllReportAddresses() {
  const reported: string[] = []
  const unreported: string[] = []

  for (const season of await getMatchSeasons()) {
    for (const report of await getPublicReports(season)) {
      if (isCompleteReport(report)) {
        reported.push(reportAddress(season, report.match.matchDate, report.clubSlug))
      }
    }

    for (const { clubSlug, match } of await getUnreportedMatches(season)) {
      if (match.status === 'played') {
        unreported.push(reportAddress(season, match.matchDate, clubSlug))
      }
    }
  }

  // The reports first: they are the pages with the most to read.
  return [...reported, ...unreported]
}

/**
 * The matches of a season that are live at `now`, by `<competition>|<round>` as
 * `getReportAddresses` has them: still `scheduled`, with a report, and past their kick-off. The
 * lines of a list of matches say "Live" for them.
 */
export async function getLiveReports(season: string, now = new Date()): Promise<ReadonlySet<string>> {
  return new Set(
    (await getPublicReports(season))
      .filter((reported) => phaseOf(reported.match, now) === 'live')
      .map((reported) => `${reported.match.competition}|${reported.match.round}`),
  )
}

/**
 * The match of the address `/wedstrijden/<seizoen>/<datum>-<club>` when it has a page, or
 * undefined. Only a season that has matches is asked for, and the day and the club must be
 * written the way the address has them.
 */
export async function getPublicReport(season: string, slug: string) {
  const address = parseReportSlug(slug)

  if (address === undefined || !(await getMatchSeasons()).includes(season)) {
    return undefined
  }

  return (await getPublicReports(season)).find(
    (reported) => reported.match.matchDate === address.matchDate && reported.clubSlug === address.clubSlug,
  )
}

/**
 * The matches of a season that have a page (a match with a report that was played or is being
 * played, complete or not), the first first. The caller asks for a season of
 * `getMatchSeasons` only: the cache keeps an entry for every season it is asked for.
 */
export async function getPublicReports(season: string) {
  const now = new Date()

  if (season !== seasonOf(now)) {
    return pastReports(season)
  }

  const reports = await currentReports(season)

  // While a match is live, the season is read again every 15 seconds, and only then.
  return reports.some((reported) => phaseOf(reported.match, now) === 'live') ? liveReports(season) : reports
}

/**
 * The addresses of the pages of the matches of a season, by `<competition>|<round>`, the key
 * that is one match in a season. The lines of a list of matches use it to link to a page that
 * exists.
 */
export async function getReportAddresses(season: string): Promise<ReportAddresses> {
  const [reports, unreported] = await Promise.all([getPublicReports(season), getUnreportedMatches(season)])
  const addresses = new Map<string, string>()
  const withoutReport = new Set<string>()

  // A match without a report has a page too (#2744). A report that came since the matches
  // without one were read wins.
  for (const { clubSlug, match } of unreported) {
    const key = `${match.competition}|${match.round}`

    addresses.set(key, reportAddress(season, match.matchDate, clubSlug))

    if (match.status === 'played') {
      withoutReport.add(key)
    }
  }

  for (const reported of reports) {
    const key = `${reported.match.competition}|${reported.match.round}`

    addresses.set(key, reportAddress(season, reported.match.matchDate, reported.clubSlug))
    withoutReport.delete(key)
  }

  return Object.assign(addresses, { withoutReport })
}

const currentUnreported = cacheForKey(currentSeasonPeriod, (season) => listUnreportedMatches(getDatabase().db, season))
const pastUnreported = cacheForKey(pastSeasonPeriod, (season) => listUnreportedMatches(getDatabase().db, season))

/** The match of the address `/wedstrijden/<seizoen>/<datum>-<club>` without a report. */
export async function getUnreportedMatch(season: string, slug: string) {
  const address = parseReportSlug(slug)

  if (address === undefined || !(await getMatchSeasons()).includes(season)) {
    return undefined
  }

  return (await getUnreportedMatches(season)).find(
    ({ clubSlug, match }) => match.matchDate === address.matchDate && clubSlug === address.clubSlug,
  )
}

/**
 * The matches of a season that have no report and have a page of their own: every played match
 * without one (#2744), and those without a known result (#1622), which say "Uitslag onbekend".
 * The caller asks for a season of `getMatchSeasons` only.
 */
export async function getUnreportedMatches(season: string): Promise<ScheduledMatch[]> {
  return season === seasonOf(new Date()) ? currentUnreported(season) : pastUnreported(season)
}

const currentPreviews = cacheForKey(currentSeasonPeriod, (season) => listScheduledMatches(getDatabase().db, season))
const pastPreviews = cacheForKey(pastSeasonPeriod, (season) => listScheduledMatches(getDatabase().db, season))

/**
 * The pages of the matches in a list that runs over seasons, by `matchPageKey`: the page of a
 * report (also of a match that is live) or, for a match that is still scheduled, its
 * Voorbeschouwing, as the lists of one season have them. It reads each season once, from the
 * readings the pages of a season share. A season that can't be read is logged and has no
 * links: a page is more than a link, so the list is shown without them.
 */
export async function getMatchPages(matches: readonly MatchPageKey[], now = new Date()) {
  const pages = new Map<string, MatchPage>()

  for (const season of new Set(matches.map((match) => match.season))) {
    try {
      const [reports, previews, live] = await Promise.all([
        getReportAddresses(season),
        getPreviewAddresses(season),
        getLiveReports(season, now),
      ])

      for (const match of matches.filter((candidate) => candidate.season === season)) {
        const key = `${match.competition}|${match.round}`
        const href = reports.get(key)
        const preview = href === undefined ? previews.get(key) : undefined

        if (href !== undefined || preview !== undefined) {
          pages.set(matchPageKey(match), {
            href: href ?? preview ?? '',
            live: live.has(key),
            preview: preview !== undefined,
            ...(reports.withoutReport?.has(key) === true ? { withoutReport: true } : {}),
          })
        }
      }
    } catch (error) {
      console.error(`Could not read the pages of the matches of ${season}: ${reasonOf(error)}`)
    }
  }

  return pages
}

/**
 * The addresses of the pages of the Voorbeschouwing of a season, by `<competition>|<round>`
 * like `getReportAddresses`: the lines of a list of matches end with the link
 * "Voorbeschouwing".
 */
export async function getPreviewAddresses(season: string) {
  return new Map(
    (await getPreviewMatches(season)).map(({ clubSlug, match }): [string, string] => [
      `${match.competition}|${match.round}`,
      reportAddress(season, match.matchDate, clubSlug),
    ]),
  )
}

/**
 * The match of the address `/wedstrijden/<seizoen>/<datum>-<club>` when it has the page of the
 * Voorbeschouwing, or undefined (see `getPreviewMatches`).
 */
export async function getPreviewMatch(season: string, slug: string) {
  const address = parseReportSlug(slug)

  if (address === undefined || !(await getMatchSeasons()).includes(season)) {
    return undefined
  }

  return (await getPreviewMatches(season)).find(
    ({ clubSlug, match }) => match.matchDate === address.matchDate && clubSlug === address.clubSlug,
  )
}

/**
 * The matches of a season that have the page of the Voorbeschouwing: still `scheduled`, without
 * a report and with a club. That is the one rule for the page, its links in the lists and the
 * sitemap, which leaves it out: there is no result data until there is a report or the import
 * gives the match another status, so the page stays after the kick-off. The caller asks for a
 * season of `getMatchSeasons` only.
 */
export async function getPreviewMatches(season: string): Promise<ScheduledMatch[]> {
  return season === seasonOf(new Date()) ? currentPreviews(season) : pastPreviews(season)
}

/** The goals of a match without a report, such as one of the list of results (#2725). */
export const getResultGoals = (matchId: number) => listResultGoals(getDatabase().db, matchId)
