import type { AlertOptions } from '@fansite/db/alerts'
import type { Database } from '@fansite/db/client'
import type { Feed, ItemRelevance } from '@fansite/db/schema'
import type { AnyMySqlColumn } from 'drizzle-orm/mysql-core'

import { recordRun } from '@fansite/db/alerts'
import { cleanUpReaderMessages } from '@fansite/db/clean-up-reader-messages'
import { type CleanUpOptions, cleanUpSupporters, describeCleanUp } from '@fansite/db/clean-up-supporters'
import {
  describeDoubtfulMail,
  type DoubtfulMailOptions,
  problemCode,
  sendDoubtfulMail,
} from '@fansite/db/doubtful-mail'
import { cleanUpSubjects, feedSubject, matchesSubject, squadSubject } from '@fansite/db/failing-imports'
import { hideNewVersion, lockHiddenStories } from '@fansite/db/hidden-stories'
import { lockNameFor, withLock } from '@fansite/db/lock'
import { mailConflicts } from '@fansite/db/match-conflict-mail'
import { updatePlayerAddresses } from '@fansite/db/person-slugs'
import { closeRatingWindows, describeClosedWindows } from '@fansite/db/rating-window'
import { discussions, feeds, importRuns, items, leagueResults, matches, sources } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { describeReminders, sendReminders } from '@fansite/db/send-reminders'
import { readYoutubeEnv } from '@fansite/shared/youtube-env'
import { and, asc, eq, gte, inArray, isNull, like, min, ne, notInArray, sql } from 'drizzle-orm'

import type { DailyReportOptions } from './daily-report.ts'
import type { Fetcher, RobotsStore } from './fetcher.ts'
import type { HealthReport } from './import-matches.ts'
import type { FeedItem, SkippedItem, ThreadRule } from './read-feed.ts'
import type { ForumDiscussion } from './read-forum.ts'
import type { MatchDay } from './relevance.ts'

import { alertRunOf } from './alert-runs.ts'
import { cleanUpItems, describeCleanUpItems } from './clean-up-items.ts'
import { connect } from './connect.ts'
import { sendDailyReport } from './daily-report.ts'
import { fetchPlaylist } from './fetch-youtube.ts'
import { createFetcher } from './fetcher.ts'
import { fillStadiums } from './fill-stadiums.ts'
import { describeClubData, readClubData } from './import-club-data.ts'
import { describeClubSearch, searchClubNumbers } from './import-club-search.ts'
import { describeClubSquads, importClubSquads } from './import-club-squads.ts'
import { describeClubStadiums, readClubStadiums } from './import-club-stadiums.ts'
import { importEndedSeason } from './import-ended-season.ts'
import {
  englishWikipediaOrigin,
  formatMatchImportReport,
  importMatches,
  repairKnownClubs,
  wikipediaOrigin,
} from './import-matches.ts'
import { describePersonData, readPersonData, wikidataOrigin } from './import-person-data.ts'
import { formatSquadReport, importSquad } from './import-squad.ts'
import { withOpponentPreviousDay } from './league-results.ts'
import { importOpponentPersons } from './link-opponent-persons.ts'
import { importPlayerList } from './player-list.ts'
import {
  keepsEarliestTimeFor,
  paywallCategoryFor,
  paywallNamespaceFor,
  readFeed,
  threadKeyOf,
  threadRuleFor,
  timeRuleFor,
} from './read-feed.ts'
import { readForum } from './read-forum.ts'
import { youtubeDomain } from './read-youtube.ts'
import { judgeRelevance, opponentsAround } from './relevance.ts'
import { robotsStoreFor } from './robots-store.ts'
import { finishRun, reasonOf, recordLockTaken, recordReport, removeOldRuns, startRun } from './run-log.ts'
import { importOpponentSearch } from './search-opponent-persons.ts'
import { recordSiteStatus, type SiteStatusOptions } from './site-status/index.ts'
import { syncItemClubs } from './store-item-clubs.ts'
import { describeError } from './text.ts'
import { updateHalfTimes } from './update-half-times.ts'

/**
 * What came of one feed. Like `FetchOutcome`, every result is a value, so a failing feed never
 * stops the others.
 */
export type FeedReport =
  | {
      /** Items we saw that are new, that changed, and that were as we had them. */
      added: number
      kind: 'imported'
      /**
       * How many items of the feed the filter judged to be of each kind, hidden ones included.
       * All zero for a forum, which has discussions and no items.
       */
      relevance: RelevanceCounts
      /** The items we left out, with the reason. */
      skipped: SkippedItem[]
      unchanged: number
      updated: number
      url: string
    }
  | {
      /** The import did not ask for the feed: its time to try again has not come yet. */
      failuresInARow: number
      kind: 'postponed'
      retryAt: Date
      url: string
    }
  | {
      kind: 'blocked-by-robots'
      url: string
    }
  | {
      kind: 'error'
      message: string
      /**
       * True when the source is skipped because the importer is not set up for it, such as a
       * missing key: it is no failure of the source, so it doesn't count in its health or in
       * the mail about an import that keeps failing, and the reason stays in the log.
       */
      notConfigured?: true
      url: string
    }
  | {
      kind: 'not-modified'
      url: string
    }
  | {
      kind: 'wait'
      retryAfterSeconds: null | number
      url: string
    }

export type ImportOptions = {
  /**
   * How the run mails the owner about an import that keeps failing (see `recordRun`): a test
   * gives a fake mailer and its own environment, so it sends nothing real. The clock and the
   * output are those of the run.
   */
  alerts?: Pick<AlertOptions, 'env' | 'send'>
  /** Gives the time. A test gives its own, to run the import at a moment it chooses. */
  clock?: () => Date
  /** The environment, mailer and GoatCounter of the daily report (#3029). A test gives them. */
  dailyReport?: DailyReportOptions
  /** The environment and mailer of the mail about doubtful items (#2091). A test gives both. */
  doubtfulMail?: DoubtfulMailOptions
  /**
   * The address of the English Wikipedia, for the Europa League matches of 2012/13 (only a
   * read of a season that is over asks it). A test gives its own web server.
   */
  englishOrigin?: string
  /**
   * Makes the fetcher of the run, with the store for robots.txt. A test gives one that may
   * reach its own web servers.
   */
  makeFetcher?: (robots: RobotsStore) => Fetcher
  /** The wait between two requests of the persons step in milliseconds. A test gives 0. */
  personDataPause?: number
  /** The environment, host and readers of the figures about the site (#3063). For a test. */
  siteStatus?: SiteStatusOptions
  /** The environment and the mailer of the supporter clean-up (#1460). A test gives its own. */
  supporters?: CleanUpOptions
  /**
   * The address of Wikidata, where the run reads the persons (#898). Without it, a run reads
   * Wikidata only when it reads the real Wikipedia, so a test with its own Wikipedia reaches
   * nothing real. A test that is about the persons gives its own web server, or null.
   */
  wikidataOrigin?: null | string
  /**
   * The address of the Wikipedia the matches come from. A test gives the address of its own web
   * server, or null when it is about something else and must not reach Wikipedia.
   */
  wikipediaOrigin?: null | string
  /** Writes a line of output. */
  write?: (line: string) => void
  /**
   * The environment the key of the YouTube Data API is read from (`YOUTUBE_API_KEY`),
   * process.env by default. A test gives its own.
   */
  youtubeEnv?: Record<string, string | undefined>
}

/** How many items fell in each value of `items.relevance`. */
export type RelevanceCounts = Record<ItemRelevance, number>

export type StoredFeed = Pick<
  Feed,
  'etag' | 'failuresInARow' | 'filter' | 'id' | 'lastModified' | 'retryAt' | 'sourceId' | 'url'
>

/**
 * The queries below also run inside a transaction, which has these methods but is not a
 * `Database`.
 */
type Executor = Pick<Database, 'delete' | 'insert' | 'select' | 'update'>

/**
 * How many items one query handles, so a very large feed stays under the limit on the number of
 * parameters.
 */
const batchSize = 500

/** The key of the YouTube Data API, or why there is none. See `youtubeKeyOf`. */
type YoutubeKey = { apiKey?: string; problem?: string }

/**
 * Writes a report as lines of text: one for the feed, and one for each item we left out.
 * Whatever came from the source is cleaned of control characters and cut off, so a feed can't
 * mess up the terminal or the log.
 */
export function formatReport(report: FeedReport): string {
  switch (report.kind) {
    case 'blocked-by-robots':
      return `${report.url}: not read, robots.txt does not allow it`
    case 'error':
      return `${report.url}: failed, ${reasonOf(report)}`
    case 'imported':
      return [
        `${report.url}: ${report.added} new, ${report.updated} updated, ${report.unchanged} unchanged, ${report.skipped.length} skipped${formatRelevance(report.relevance)}`,
        ...report.skipped.map((item) => `  item ${item.position} skipped: ${item.reason}`),
      ].join('\n')
    case 'not-modified':
      return `${report.url}: not modified since the last time`
    case 'postponed':
    case 'wait':
      return `${report.url}: not read, ${reasonOf(report)}`
  }
}

/**
 * Reads one feed and stores its items. The feed goes through the fetcher with the `ETag` and
 * `Last-Modified` of the last time, and nothing happens when the source says it hasn't changed.
 * A feed we can't read leaves what we have alone.
 *
 * The new `ETag` and `Last-Modified` are saved in the same transaction as the items. If the
 * items fail, the next run asks for the whole feed again instead of being told that nothing
 * changed.
 *
 * The feed of a forum is the list of discussions of its API. It is read as a guest and always
 * in full, without an `ETag`: a database that is empty must get its discussions back, and a
 * forum that changed would only say so by asking again.
 *
 * `seasonMatches` are the matches of the current season, for the relevance of an item about the
 * opponent (see `storeItems`); without them the filter looks at the headline alone.
 *
 * It throws when the database fails; `importFeeds` turns that into a report.
 */
export async function importFeed(
  db: Database,
  fetcher: Fetcher,
  feed: StoredFeed,
  now: Date = new Date(),
  seasonMatches: readonly MatchDay[] = [],
  youtube: YoutubeKey = {},
): Promise<FeedReport> {
  const [source] = await db
    .select({ domain: sources.domain, kind: sources.kind })
    .from(sources)
    .where(eq(sources.id, feed.sourceId))
  const isForum = source?.kind === 'forum'

  if (source?.domain === youtubeDomain) {
    return importYoutube(db, fetcher, feed, now, youtube)
  }

  const threadRule = isForum ? undefined : threadRuleFor(source?.domain ?? '')

  // Before the feed is asked for, so also a source that answers `not modified` gives the items
  // it already has a key.
  if (threadRule !== undefined) {
    await backfillThreadKeys(db, feed.sourceId, threadRule, now)
  }

  const outcome = await fetcher.fetch(feed.url, isForum ? {} : { etag: feed.etag, lastModified: feed.lastModified })
  const { url } = feed

  switch (outcome.kind) {
    case 'blocked-by-robots':
      return { kind: 'blocked-by-robots', url }
    case 'error':
      return { kind: 'error', message: outcome.message, url }
    case 'fetched':
      break
    case 'not-modified':
      return { kind: 'not-modified', url }
    case 'wait':
      return { kind: 'wait', retryAfterSeconds: outcome.retryAfterSeconds, url }
  }

  if (isForum) {
    return importForum(db, feed, readForum(outcome.body, new URL(feed.url).origin))
  }

  const domain = source?.domain ?? ''
  const read = readFeed(outcome.body, {
    contentType: outcome.contentType,
    now,
    paywallCategory: paywallCategoryFor(domain),
    paywallNamespace: paywallNamespaceFor(domain),
    threadRule,
    timeRule: timeRuleFor(domain),
  })

  if (read.kind === 'error') {
    return { kind: 'error', message: read.message, url }
  }

  const counts = await db.transaction(async (transaction) => {
    const stored = await storeItems(transaction, feed, read.items, now, seasonMatches, {
      keepsEarliestTime: keepsEarliestTimeFor(domain),
      threadRule,
    })

    await transaction
      .update(feeds)
      .set({ etag: outcome.etag, lastModified: outcome.lastModified })
      .where(eq(feeds.id, feed.id))

    return stored
  })

  return { ...counts, kind: 'imported', skipped: read.skipped, url }
}

/**
 * Reads every feed of every source that is switched on, one after the other, and reports on
 * each. A feed that fails, because the source is down or the database refuses something, stops
 * no other feed. A feed whose time to try again has not come yet is not asked for. What came of
 * each feed goes in the log of the run, and into its health.
 *
 * The matches of the current season are read from the database once, before the first feed, for
 * the relevance of the items that are about the opponent of a match. A match that the
 * Wikipedia import stores during this run counts from the next run.
 */
export async function importFeeds(
  db: Database,
  fetcher: Fetcher,
  {
    alerts = {},
    clock = () => new Date(),
    runId,
    write = console.log,
    youtubeEnv = process.env,
  }: Pick<ImportOptions, 'alerts' | 'clock' | 'write' | 'youtubeEnv'> & { runId: number },
): Promise<FeedReport[]> {
  const reports: FeedReport[] = []
  const seasonMatches = await listSeasonMatches(db, seasonOf(clock()))
  const youtube = youtubeKeyOf(youtubeEnv)

  for (const feed of await listFeedsToImport(db)) {
    const report = await importDueFeed(db, fetcher, feed, clock(), seasonMatches, youtube)

    // The time after the request, so a wait counts from the moment the source answered.
    await recordReport(db, runId, feed, report, clock())

    const alertRun = alertRunOf(feedSubject(feed), report)

    if (alertRun !== undefined) {
      await recordRun(db, alertRun, { ...alerts, clock, write })
    }
    reports.push(report)
  }

  return reports
}

/** The feeds of the sources that are switched on, in the order we added them. */
export function listFeedsToImport(db: Database) {
  return db
    .select({
      etag: feeds.etag,
      failuresInARow: feeds.failuresInARow,
      filter: feeds.filter,
      id: feeds.id,
      lastModified: feeds.lastModified,
      retryAt: feeds.retryAt,
      sourceId: feeds.sourceId,
      sourceName: sources.name,
      url: feeds.url,
    })
    .from(feeds)
    .innerJoin(sources, eq(sources.id, feeds.sourceId))
    .where(eq(sources.enabled, true))
    .orderBy(asc(feeds.id))
}

/**
 * Reads every feed of every source that is switched on and writes a line for each. One
 * fetcher serves all feeds, so a host's robots.txt is read once, and the database keeps
 * it for a day. In the same run it reads the matches, the table and the squad of the season
 * from Wikipedia, at most once an hour each (see `importMatches` and `importSquad`), and in
 * July and August those of the season that has just ended, once a week. The feeds
 * and Wikipedia start together and do not depend on each other: a failure of one stops neither
 * the other nor its report. The pages of Wikipedia are read one after the other: the matches
 * first, then the squad, and the squad is read also when the matches fail.
 * Returns the exit code: 1 when a feed failed, so a scheduler can tell. A match import
 * that finds a check failing or a page changed is a warning in the output and in the
 * health (`pnpm run import:status`), and no failure of the run.
 *
 * A run takes a lock in the database first. When another run holds it, this run writes
 * that in the log and stops, with exit code 0: nothing is broken, and the next run comes
 * a quarter of an hour later. A run also removes the runs older than 30 days from the
 * log.
 */
export async function runImport(
  databaseUrl: string,
  {
    alerts = {},
    clock = () => new Date(),
    dailyReport = {},
    doubtfulMail = {},
    englishOrigin,
    makeFetcher = (robots) => createFetcher({ robots }),
    personDataPause,
    siteStatus = {},
    supporters: supporterOptions = {},
    wikidataOrigin: wikidata,
    wikipediaOrigin: origin = wikipediaOrigin,
    write = console.log,
    youtubeEnv,
  }: ImportOptions = {},
): Promise<number> {
  const { close, db, pool } = connect(databaseUrl)

  try {
    const run = await withLock(pool, lockNameFor(databaseUrl, 'import'), 0, async () => {
      const runId = await startRun(db, clock())

      await removeOldRuns(db, clock())

      // Once a day: the messages of visitors and the accounts of supporters here, and the
      // irrelevant stories below.
      const firstOfDay = await isFirstRunOfDay(db, runId, clock())

      // A clean-up of personal data that fails day after day mails the owner (#2863), so it
      // counts once a day. The mail gets an error code only, never a message of the database.
      const keepTrackOfCleanUp = async (subject: { label: string; subject: string }, failure?: unknown) => {
        if (firstOfDay) {
          const outcome =
            failure === undefined ? { ok: true as const } : { error: problemCode(failure), ok: false as const }

          await recordRun(db, { ...subject, ...outcome }, { ...alerts, clock, write })
        }
      }
      const keepTrackOfSupporters = (failure?: unknown) => keepTrackOfCleanUp(cleanUpSubjects.supporters, failure)
      const keepTrackOfMessages = (failure?: unknown) => keepTrackOfCleanUp(cleanUpSubjects.readerMessages, failure)

      // Accounts of supporters that were not used for two years, and sign-ups nobody confirmed
      // (#1460). Before the dump of the night, so the address of a sign-up is gone from it. A
      // failure is a warning, not a failed import.
      const supporterLines = await cleanUpSupporters(db, clock(), {
        ...supporterOptions,
        accounts: firstOfDay,
      }).then(
        async (report) => {
          await keepTrackOfSupporters()

          return describeCleanUp(report)
        },
        async (error: unknown) => {
          await keepTrackOfSupporters(error)

          return [`Supporter accounts: warning, not cleaned up: ${describeError(error)}`]
        },
      )

      // The messages of visitors that are a year old (#2579). Before the dump of the night, as
      // the other clean-ups. A failure is a warning, not a failed import, and its line has an
      // error code only: a message of the database can quote what a visitor wrote.
      const messageLines = firstOfDay
        ? await cleanUpReaderMessages(db, clock()).then(
            async (removed) => {
              await keepTrackOfMessages()

              return removed === 0 ? [] : [`Reader messages: ${removed} removed`]
            },
            async (error: unknown) => {
              await keepTrackOfMessages(error)

              return [`Reader messages: warning, not cleaned up (${problemCode(error)})`]
            },
          )
        : []

      // The reminders for the game Prognose (#1461), every run: a kick-off is a moment, so the
      // day before it can be any run. Nothing goes twice (see sendReminders). A failure is a
      // warning, not a failed import.
      const reminderLines = await sendReminders(db, clock(), supporterOptions).then(
        describeReminders,
        (error: unknown) => [`Reminders: warning, not sent: ${describeError(error)}`],
      )

      // The window of the game Uitblinker (#1470): when it is over, the averages of the ratings
      // go to the table the pages read. Every run, since the window closes at a kick-off. A
      // failure is a warning, not a failed import.
      const ratingLines = await closeRatingWindows(db, clock()).then(describeClosedWindows, (error: unknown) => [
        `Uitblinker: warning, windows not closed: ${describeError(error)}`,
      ])

      // Before any season is read: the clubs are right whether or not a season can be read. A
      // failure is a warning and no reason to stop.
      const fetcher = makeFetcher(robotsStoreFor(db, clock))
      // The list of players is a check of names, read once a day and after the clubs.
      const clubLines = [
        ...(await repairKnownClubs(db, fetcher, origin, clock)),
        ...(origin === null ? [] : await importPlayerList(db, fetcher, origin, clock)),
      ]
      const [reports, wikipedia] = await Promise.allSettled([
        importFeeds(db, fetcher, { alerts, clock, runId, write, ...(youtubeEnv === undefined ? {} : { youtubeEnv }) }),
        origin === null
          ? []
          : importWikipedia(db, fetcher, clock, { english: englishOrigin, nl: origin }, { ...alerts, clock, write }),
      ])

      // After the feeds, so what they list now is not old: the stories that are irrelevant and
      // that no feed listed for two weeks go (#2429). A failure is a warning, not a failed
      // import.
      const itemLines = firstOfDay ? describeCleanUpItems(await cleanUpItems(db, clock())) : []

      // After the feeds, so what they brought is in it: the mail about doubtful items at 07:00,
      // 15:00 and 23:00 (#2091). A failure is a warning, not a failed import, and its line has
      // counts and an error code only: a message of the database quotes headlines.
      const mailLines = await sendDoubtfulMail(db, clock(), doubtfulMail).then(
        describeDoubtfulMail,
        (error: unknown) => [`Doubtful mail: warning, not sent (${problemCode(error)})`],
      )

      // After the matches, so the clubs of this season are known, and before the persons are
      // read from Wikidata: the squads of the clubs we meet (#1541). A failure is a warning.
      const clubSquadLines =
        origin === null
          ? []
          : await importClubSquads(db, fetcher, { clock, origin }).then(describeClubSquads, (error: unknown) => [
              `Club squads: warning, not read: ${describeError(error)}`,
            ])

      const wikidataAddress = wikidata === undefined ? (origin === wikipediaOrigin ? wikidataOrigin : null) : wikidata

      // After the Wikipedia pages: the persons they made are read from Wikidata in the same
      // run.
      const personLines = await importPersonData(db, fetcher, {
        clock,
        // The English Wikipedia is asked only when the Dutch one is the real one, or when a
        // test gives its own address (#1341).
        englishOrigin: englishOrigin ?? (origin === wikipediaOrigin ? englishWikipediaOrigin : null),
        origin,
        pause: personDataPause,
        wikidata: wikidataAddress,
      })

      // After the clubs got their Q-number, and before the players are linked: persons for the
      // players of opponents that no rule can link (#1678). The next run reads their data.
      const searchLines =
        origin === null || wikidataAddress === null
          ? []
          : await importOpponentSearch(db, fetcher, {
              clock,
              origin,
              pause: personDataPause,
              wikidata: wikidataAddress,
            })

      // After the steps that make persons: the players of the opponent get the person their
      // goal or their name points to (#1544).
      const opponentLines = await importOpponentPersons(db)

      // After every step that makes or renames a person: the addresses of the players' pages
      // follow (#1079). A failure is a warning, not a failed import.
      const addresses = await updatePlayerAddresses(db).then(
        (count) => (count === 0 ? [] : [`Player addresses: ${count} new`]),
        (error: unknown) => [`Player addresses: warning, not updated: ${describeError(error)}`],
      )

      // After the other steps: a match that came without a stadium gets the home ground of its
      // home club (#1293). A failure is a warning, not a failed import.
      const stadiumLines = await fillStadiums(db).catch((error: unknown) => [
        `Stadiums of matches: warning, not filled: ${describeError(error)}`,
      ])

      // Last of all: the score at half-time of a played match follows from its goals (#2360),
      // so the goals of every step above are in. A failure is a warning, not a failed import.
      const halfTimeLines = await updateHalfTimes(db).catch((error: unknown) => [
        `Scores at half-time from the goals: warning, not updated: ${describeError(error)}`,
      ])

      // At the end, so the run that sends it has done its work: the daily report to the owner,
      // by the first run from 07:00 (#3029). It never fails the run; its line holds no data.
      const reportLines = await sendDailyReport(db, clock(), dailyReport)

      // After the daily report: how the site runs now, for Site › Stand (#3063). It never
      // fails the run.
      const statusLines = await recordSiteStatus(db, clock(), siteStatus)

      await finishRun(db, runId, clock())

      return {
        clubLines: [...messageLines, ...supporterLines, ...reminderLines, ...ratingLines, ...clubLines],
        itemLines,
        mailLines,
        personLines: [
          ...clubSquadLines,
          ...personLines,
          ...searchLines,
          ...opponentLines,
          ...addresses,
          ...stadiumLines,
          ...halfTimeLines,
          ...reportLines,
          ...statusLines,
        ],
        reports,
        wikipedia,
      }
    })

    if (!run.ran) {
      await recordLockTaken(db, clock())
      write('Another import is still running on this database, so this run does nothing.')

      return 0
    }

    const { clubLines, itemLines, mailLines, personLines, reports, wikipedia } = run.result

    for (const line of clubLines) {
      write(line)
    }

    if (reports.status === 'fulfilled' && reports.value.length === 0) {
      write('There are no feeds to read: no source that is switched on has a feed. See `pnpm db:seed`.')
    }
    for (const report of reports.status === 'fulfilled' ? reports.value : []) {
      write(formatReport(report))
    }
    // A run that finds the hour not over yet is the usual case, three in four, and says
    // nothing.
    for (const line of wikipedia.status === 'fulfilled' ? wikipedia.value : []) {
      write(line)
    }
    for (const line of [...itemLines, ...mailLines, ...personLines]) {
      write(line)
    }
    if (reports.status === 'rejected') {
      throw reports.reason
    }

    return reports.value.some((report) => report.kind === 'error') ? 1 : 0
  } finally {
    await close()
  }
}

/**
 * Gives the items of a source that were stored before it had a rule for the keys of its stories
 * the key of their story, from what is stored: the link, or the headline and the time. An item
 * that the rule gives no key stays as it is, and so does a hidden item, which the importer
 * leaves alone. Items the feed no longer lists are covered too. It does nothing once every item
 * that can have a key has one. An item that gets the key of a story that an editor hid is
 * hidden in the same transaction.
 */
async function backfillThreadKeys(db: Database, sourceId: number, rule: ThreadRule, now: Date) {
  const keyless = await db
    .select({ id: items.id, publishedAt: items.publishedAt, title: items.title, url: items.url })
    .from(items)
    .where(
      and(
        eq(items.sourceId, sourceId),
        isNull(items.threadKey),
        isNull(items.hiddenAt),
        // Only a link with a tilde can hold a code, so the others need not come along.
        rule.kind === 'link-code' ? like(items.url, '%~%') : undefined,
      ),
    )

  const found = keyless.flatMap(({ id, ...item }) => {
    const threadKey = threadKeyOf(item, rule)

    return threadKey === null ? [] : [{ id, threadKey }]
  })

  if (found.length === 0) {
    return
  }

  await db.transaction(async (transaction) => {
    // The stories first, then the items, as everywhere.
    const hides = await lockHiddenStories(
      transaction,
      sourceId,
      found.map((item) => item.threadKey),
    )

    for (const { id, threadKey } of found) {
      await transaction
        .update(items)
        .set({ threadKey })
        .where(and(eq(items.id, id), isNull(items.hiddenAt)))

      const hide = hides.get(threadKey)

      if (hide !== undefined) {
        await hideNewVersion(transaction, id, hide, now)
      }
    }
  })
}

/** Cuts an array into pieces of at most `size`. */
function chunks<T>(list: T[], size: number): T[][] {
  const pieces: T[][] = []

  for (let start = 0; start < list.length; start += size) {
    pieces.push(list.slice(start, start + size))
  }

  return pieces
}

/**
 * The address of a forum discussion without the slug and the number of the last post, which
 * change: `/d/2859`.
 */
function discussionKey(url: string): string {
  return new URL(url).pathname.replace(/^(\/d\/\d+).*$/u, '$1')
}

/**
 * The part of a report line about the relevance, or nothing for a feed without items. A feed
 * without a filter has `relevant` only.
 */
function formatRelevance({ doubtful, irrelevant, relevant }: RelevanceCounts): string {
  return relevant + doubtful + irrelevant === 0
    ? ''
    : `; ${relevant} relevant, ${doubtful} doubtful, ${irrelevant} irrelevant`
}

/** Gives the clubs with an article a country from Wikidata (#1264). A failure is a warning. */
async function importClubData(
  db: Database,
  fetcher: Fetcher,
  options: { clock: () => Date; origin: string; pause: number | undefined; wikidata: string },
): Promise<string[]> {
  try {
    const { pause, ...rest } = options
    const report = await readClubData(db, fetcher, { ...rest, ...(pause === undefined ? {} : { pause }) })

    return [...report.warnings, ...describeClubData(report)]
  } catch (error) {
    return [`Clubs: warning, not read from Wikidata: ${describeError(error)}`]
  }
}

/** Gives the clubs without a Q-number one by the name of the club (#1341). Failure warns. */
async function importClubSearch(
  db: Database,
  fetcher: Fetcher,
  options: {
    clock: () => Date
    englishOrigin: null | string
    origin: string
    pause: number | undefined
    wikidata: string
  },
): Promise<string[]> {
  try {
    const { pause, ...rest } = options
    const report = await searchClubNumbers(db, fetcher, { ...rest, ...(pause === undefined ? {} : { pause }) })

    return [...report.warnings, ...describeClubSearch(report)]
  } catch (error) {
    return [`Clubs: warning, no numbers searched on Wikipedia: ${describeError(error)}`]
  }
}

/** Gives the clubs with a Q-number their stadiums from Wikidata (#1298); failure warns. */
async function importClubStadiums(
  db: Database,
  fetcher: Fetcher,
  options: { clock: () => Date; pause: number | undefined; wikidata: string },
): Promise<string[]> {
  try {
    const { pause, ...rest } = options
    const report = await readClubStadiums(db, fetcher, { ...rest, ...(pause === undefined ? {} : { pause }) })

    return [...report.warnings, ...describeClubStadiums(report)]
  } catch (error) {
    return [`Stadiums: warning, not read from Wikidata: ${describeError(error)}`]
  }
}

/**
 * Reads a feed whose time has come, or reports that it waits. A failure of the database becomes
 * an error report.
 */
async function importDueFeed(
  db: Database,
  fetcher: Fetcher,
  feed: StoredFeed,
  now: Date,
  seasonMatches: readonly MatchDay[],
  youtube: YoutubeKey,
): Promise<FeedReport> {
  if (feed.retryAt !== null && feed.retryAt > now) {
    return { failuresInARow: feed.failuresInARow, kind: 'postponed', retryAt: feed.retryAt, url: feed.url }
  }

  try {
    return await importFeed(db, fetcher, feed, now, seasonMatches, youtube)
  } catch (error) {
    return { kind: 'error', message: describeError(error), url: feed.url }
  }
}

/**
 * Reads `YOUTUBE_API_KEY` once for a run. No key is no failure of the run and no failure of the
 * source: the source is skipped with a line in the log (see `importYoutube`). A key that isn't
 * one is reported with the name of the variable and never with its value.
 */
function youtubeKeyOf(env: Record<string, string | undefined>): YoutubeKey {
  try {
    const apiKey = readYoutubeEnv(env)

    return apiKey === undefined
      ? { problem: 'YOUTUBE_API_KEY is not set, so the YouTube Data API is not read' }
      : { apiKey }
  } catch {
    return { problem: 'YOUTUBE_API_KEY is not a valid key of the YouTube Data API, so it is not read' }
  }
}

/**
 * How old the oldest item we keep of a YouTube source may be before a run reads the whole
 * playlist again. The terms of the API want data we store refreshed or removed within 30 days;
 * a day keeps us far inside that.
 */
const youtubeRoundMs = 24 * 60 * 60 * 1000

/** Stores what `readForum` found, or reports why it could not. */
async function importForum(db: Database, feed: StoredFeed, read: ReturnType<typeof readForum>): Promise<FeedReport> {
  if (read.kind === 'error') {
    return { kind: 'error', message: read.message, url: feed.url }
  }

  const counts = await db.transaction((transaction) => storeDiscussions(transaction, feed, read.discussions))

  return {
    ...counts,
    kind: 'imported',
    relevance: { doubtful: 0, irrelevant: 0, relevant: 0 },
    skipped: read.skipped,
    url: feed.url,
  }
}

/**
 * Reads the persons that Wikidata was not asked about yet, and returns the lines to write. A
 * failure is a warning and no failed import. It says nothing when it read and asked nothing.
 */
async function importPersonData(
  db: Database,
  fetcher: Fetcher,
  {
    clock,
    englishOrigin,
    origin,
    pause,
    wikidata,
  }: {
    clock: () => Date
    englishOrigin: null | string
    origin: null | string
    pause: number | undefined
    wikidata: null | string
  },
): Promise<string[]> {
  if (origin === null || wikidata === null) {
    return []
  }

  const lines: string[] = []

  try {
    const report = await readPersonData(db, fetcher, {
      clock,
      origin,
      wikidata,
      ...(pause === undefined ? {} : { pause }),
    })

    lines.push(...report.warnings, ...describePersonData(report))
  } catch (error) {
    lines.push(`Persons: warning, not read from Wikidata: ${describeError(error)}`)
  }

  // After the persons, from the same two servers, so the same waits and stops apply (#1264).
  lines.push(...(await importClubData(db, fetcher, { clock, origin, pause, wikidata })))
  // Then a number for the clubs that have none, from an article with the name of the club
  // (#1341), so the stadiums below read them in the same run.
  lines.push(...(await importClubSearch(db, fetcher, { clock, englishOrigin, origin, pause, wikidata })))
  // Then the stadiums of the clubs that have a Q-number now, from the same server (#1298).
  lines.push(...(await importClubStadiums(db, fetcher, { clock, pause, wikidata })))

  return lines
}

/**
 * Reads the matches and then the squad, and returns the lines to write. A failure of one does
 * not stop the other, and an import that finds its hour not over yet says nothing. In July and
 * August it then reads the season that has just ended, once a week (`importEndedSeason`).
 */
async function importWikipedia(
  db: Database,
  fetcher: Fetcher,
  clock: () => Date,
  origins: { english: string | undefined; nl: string },
  alerts: AlertOptions,
): Promise<string[]> {
  const lines: string[] = []
  const origin = origins.nl

  try {
    const report = await importMatches(db, fetcher, { clock, origin })

    if (report.kind !== 'postponed') {
      lines.push(formatMatchImportReport(report))
    }

    await recordWikipediaRun(db, matchesSubject(report.season), report, alerts)
  } catch (error) {
    lines.push(`Matches: warning, not imported: ${describeError(error)}`)
  }
  try {
    const report = await importSquad(db, fetcher, { clock, origin })

    if (report.kind !== 'postponed') {
      lines.push(formatSquadReport(report))
    }

    await recordWikipediaRun(db, squadSubject(report.season), report, alerts)
  } catch (error) {
    lines.push(`Squad: warning, not imported: ${describeError(error)}`)
  }

  // After the current season, so a failure here never stops it: a warning at most.
  lines.push(
    ...(await importEndedSeason(db, fetcher, {
      clock,
      origin,
      ...(origins.english === undefined ? {} : { englishOrigin: origins.english }),
    })),
  )

  // The editors hear of a difference with an entry of the editors, also one that an earlier
  // run could not mail. A mail that fails is a line here, never a failed import.
  await mailConflicts(db, {
    ...alerts,
    clock,
    write: (line) => void lines.push(line),
  })

  return lines
}

/**
 * Reads a playlist of YouTube with the API (issue 18). Every run reads the newest 50 videos.
 * The first run after more than a day, and a run that finds nothing stored, reads the whole
 * playlist, makes the items of the source the videos it found and nothing else, so a video
 * that Omrop Fryslân made private or removed is gone here too. The time of the last whole
 * round is the oldest `last_seen_at` of the items that an editor didn't hide: a whole round
 * touches every item, so no table of its own is needed.
 *
 * Nothing is stored unless every request of the API worked. An empty playlist doesn't remove
 * what we have: that is more likely a mistake of the API than a playlist without videos.
 */
async function importYoutube(
  db: Database,
  fetcher: Fetcher,
  feed: StoredFeed,
  now: Date,
  youtube: YoutubeKey,
): Promise<FeedReport> {
  const { url } = feed

  if (youtube.apiKey === undefined) {
    return { kind: 'error', message: youtube.problem ?? 'There is no key', notConfigured: true, url }
  }

  const [stored] = await db
    .select({ oldest: min(items.lastSeenAt) })
    .from(items)
    .where(and(eq(items.sourceId, feed.sourceId), isNull(items.hiddenAt)))
  const oldest = stored?.oldest ?? null
  const all = oldest === null || oldest.getTime() < now.getTime() - youtubeRoundMs
  const read = await fetchPlaylist(fetcher, url, youtube.apiKey, all)

  switch (read.kind) {
    case 'error':
      return { kind: 'error', message: read.message, url }
    case 'read':
      break
    case 'stopped':
      switch (read.outcome.kind) {
        case 'blocked-by-robots':
          return { kind: 'blocked-by-robots', url }
        case 'error':
          return { kind: 'error', message: read.outcome.message, url }
        case 'not-modified':
          return { kind: 'not-modified', url }
        case 'wait':
          return { kind: 'wait', retryAfterSeconds: read.outcome.retryAfterSeconds, url }
      }
  }

  if (all && read.items.length === 0 && oldest !== null) {
    return { kind: 'error', message: 'The playlist has no videos we can show; what we have stays', url }
  }

  const counts = await db.transaction(async (transaction) => {
    const result = await storeItems(transaction, feed, read.items, now, [], {
      keepsEarliestTime: false,
      threadRule: undefined,
    })

    if (all && read.items.length > 0) {
      await transaction.delete(items).where(
        and(
          eq(items.sourceId, feed.sourceId),
          notInArray(
            items.key,
            read.items.map((item) => item.key),
          ),
        ),
      )
    }

    return result
  })

  return { ...counts, kind: 'imported', skipped: read.skipped, url }
}

/**
 * Whether no other run that took the lock started yet today (UTC): the accounts of supporters
 * (#1460), the messages of visitors (#2579) and the irrelevant stories (#2429) are handled
 * once a day, by the first run of the day. A run that crashed before it got there leaves
 * them to the next day.
 */
async function isFirstRunOfDay(db: Database, runId: number, now: Date) {
  const startOfDay = new Date(now)

  startOfDay.setUTCHours(0, 0, 0, 0)

  const [row] = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(importRuns)
    .where(and(gte(importRuns.startedAt, startOfDay), eq(importRuns.lockTaken, false), ne(importRuns.id, runId)))

  return Number(row?.count ?? 0) === 0
}

/**
 * The day, the opponent and the status of every match of a season, and for each the day of the
 * previous league match of the opponent (`league_results`, see `withOpponentPreviousDay`). Only
 * the current season: the table holds earlier seasons too (`pnpm import:season`), and a
 * match of last year says nothing about who we play this week.
 */
async function listSeasonMatches(db: Database, season: string): Promise<MatchDay[]> {
  const [rows, results] = await Promise.all([
    db
      .select({ matchDate: matches.matchDate, opponent: matches.opponent, status: matches.status })
      .from(matches)
      .where(eq(matches.season, season)),
    db
      .select({ awayClub: leagueResults.awayClub, homeClub: leagueResults.homeClub, playedOn: leagueResults.playedOn })
      .from(leagueResults)
      .where(eq(leagueResults.season, season)),
  ])

  return withOpponentPreviousDay(rows, results)
}

/** Tells the alerts how the import of a season went, if it asked Wikipedia. */
async function recordWikipediaRun(
  db: Database,
  subject: { label: string; subject: string },
  report: HealthReport,
  alerts: AlertOptions,
) {
  const alertRun = alertRunOf(subject, report)

  if (alertRun !== undefined) {
    await recordRun(db, alertRun, alerts)
  }
}

/**
 * Makes the discussions of a forum in the database the ones we found, and nothing else: no
 * discussion, title or screen name stays that the forum no longer has among the newest. A
 * discussion is new when we had no row with its id, and changed when its row differs. The
 * address ends in the number of the last post, so it changes with every new post.
 */
async function storeDiscussions(db: Executor, feed: StoredFeed, found: ForumDiscussion[]) {
  const counts = { added: 0, unchanged: 0, updated: 0 }
  const known = new Map(
    (await db.select().from(discussions).where(eq(discussions.sourceId, feed.sourceId))).map((row) => [
      discussionKey(row.url),
      row,
    ]),
  )

  for (const discussion of found) {
    const before = known.get(discussionKey(discussion.url))

    if (before === undefined) {
      counts.added++
    } else if (
      before.url === discussion.url &&
      before.title === discussion.title &&
      before.replyCount === discussion.replyCount &&
      before.lastPostedBy === discussion.lastPostedBy &&
      before.lastPostedAt.getTime() === discussion.lastPostedAt.getTime()
    ) {
      counts.unchanged++
    } else {
      counts.updated++
    }
  }

  await db.delete(discussions).where(eq(discussions.sourceId, feed.sourceId))

  if (found.length > 0) {
    await db.insert(discussions).values(found.map((discussion) => ({ ...discussion, sourceId: feed.sourceId })))
  }

  return counts
}

/**
 * Stores the items of a feed and counts which are new, which changed and which were as we had
 * them. An item is new when the source has no item with its key yet. The key is unique per
 * source, so an item that moves to another feed of the same source is the same item.
 *
 * A known item keeps its time of publication when the feed gives none this time. With
 * `keepsEarliestTime` (see `keepsEarliestTimeFor`) it also keeps it when the feed gives a later
 * one, so only an earlier time replaces it; a new headline, link or relevance still comes in.
 * An item without a valid time gets the time we first saw it. An item that an editor hid is
 * never changed, whatever the source offers, and counts as unchanged.
 *
 * An item that is new, or that gets another key of a story, and whose story an editor hid
 * (`hidden_stories`) is hidden before the transaction ends, with the editor's reason, account
 * and time, and a line in the log of the admin. Every story of the feed is locked before the
 * first item is written.
 *
 * Every item gets its relevance: `relevant` for a feed without a filter, and for an item that a
 * feed without a filter of the same source offers (it stays with that feed, whichever runs
 * last), and for a feed with the filter `club` what `judgeRelevance` says about the headline
 * and the opponents of the matches around its publication, each time the item comes by, so an
 * improved rule works on items we already have, and so does a match that becomes known after
 * the item. A different value counts as a change. The items are all stored, whatever the
 * value. The counts of the values hold the decision for every item of the feed, also for a
 * hidden item, whose own value stays as it is.
 *
 * Every item also gets the clubs its headline names in `item_clubs` (`clubsNamed`), whatever
 * the filter of the feed, and a changed title gives changed rows.
 */
async function storeItems(
  db: Executor,
  feed: StoredFeed,
  found: FeedItem[],
  now: Date,
  seasonMatches: readonly MatchDay[],
  { keepsEarliestTime, threadRule }: { keepsEarliestTime: boolean; threadRule: ThreadRule | undefined },
) {
  const counts = { added: 0, unchanged: 0, updated: 0 }
  const relevance: RelevanceCounts = { doubtful: 0, irrelevant: 0, relevant: 0 }

  // The feeds of this source without a filter: an item one of them offered stays theirs.
  const unfilteredFeedIds =
    feed.filter === 'club'
      ? new Set(
          (
            await db
              .select({ id: feeds.id })
              .from(feeds)
              .where(and(eq(feeds.sourceId, feed.sourceId), eq(feeds.filter, 'none')))
          ).map((row) => row.id),
        )
      : new Set<number>()

  // The items that join a story: new ones, and ones whose key changed. By their own key, with
  // the key of the story they join.
  const joining = new Map<string, string>()
  // Every story of the feed: the one each item is of now, and the one it was of.
  const stories = new Set<string>()
  const batches = []

  // The whole feed is worked out before any of it is written: its stories are locked first.
  for (const batch of chunks(found, batchSize)) {
    const known = new Map(
      (
        await db
          .select()
          .from(items)
          .where(
            and(
              eq(items.sourceId, feed.sourceId),
              inArray(
                items.key,
                batch.map((item) => item.key),
              ),
            ),
          )
      ).map((row) => [row.key, row]),
    )

    const rows = batch.map((item) => {
      const before = known.get(item.key)
      const offered = item.publishedAt ?? before?.publishedAt ?? now
      const publishedAt =
        keepsEarliestTime && before !== undefined && before.publishedAt < offered ? before.publishedAt : offered
      // Worked out again for an item without a time in the feed, because a key can need the
      // time we store.
      const threadKey =
        threadRule === undefined || item.publishedAt !== null
          ? item.threadKey
          : threadKeyOf({ publishedAt, title: item.title, url: item.url }, threadRule)
      // An item that a feed without a filter of the same source offers is `relevant`,
      // whichever feed runs last: it stays with that feed (its `feedId`), so a run of the
      // feed with the filter doesn't take it over.
      const ownedByUnfilteredFeed = before !== undefined && unfilteredFeedIds.has(before.feedId)
      const itemRelevance =
        feed.filter === 'club' && !ownedByUnfilteredFeed
          ? judgeRelevance(item.title, opponentsAround(publishedAt, seasonMatches))
          : 'relevant'

      relevance[itemRelevance]++

      for (const story of [threadKey, before?.threadKey]) {
        if (typeof story === 'string') {
          stories.add(story)
        }
      }

      // Also an item that was hidden when we read it: an editor can show it before the write
      // below. One that is still hidden then stays as it is.
      if (threadKey !== null && before?.threadKey !== threadKey) {
        joining.set(item.key, threadKey)
      }

      if (before === undefined) {
        counts.added++
      } else if (
        before.hiddenAt !== null ||
        (before.title === item.title &&
          before.url === item.url &&
          before.paywalled === item.paywalled &&
          before.threadKey === threadKey &&
          before.relevance === itemRelevance &&
          before.durationSeconds === item.durationSeconds &&
          before.seasonNumber === item.seasonNumber &&
          before.episodeNumber === item.episodeNumber &&
          before.publishedAt.getTime() === publishedAt.getTime())
      ) {
        counts.unchanged++
      } else {
        counts.updated++
      }

      return {
        durationSeconds: item.durationSeconds,
        episodeNumber: item.episodeNumber,
        feedId: ownedByUnfilteredFeed ? before.feedId : feed.id,
        firstSeenAt: now,
        key: item.key,
        lastSeenAt: now,
        paywalled: item.paywalled,
        publishedAt,
        relevance: itemRelevance,
        seasonNumber: item.seasonNumber,
        sourceId: feed.sourceId,
        threadKey,
        title: item.title,
        url: item.url,
      }
    })

    batches.push(rows)
  }

  // All stories of the feed, before the first item is written, so this run and an editor who
  // hides or shows one at this moment lock in the same order: the stories, then the items. Also
  // a story that gets nothing new: its items can be in two batches. In one statement, not in
  // batches, so the rows are locked in the order of the index, as by the page of a mail.
  const hides = await lockHiddenStories(db, feed.sourceId, [...stories])

  for (const rows of batches) {
    // The key is unique, so an item that another run added in the meantime is updated instead
    // of added twice. A hidden item keeps every column: the condition is in the statement, so
    // an item that an editor hides while this run is busy is left alone too, which a check on
    // the row read above would miss.
    await db
      .insert(items)
      .values(rows)
      .onDuplicateKeyUpdate({
        set: {
          durationSeconds: unlessHidden(items.durationSeconds),
          episodeNumber: unlessHidden(items.episodeNumber),
          feedId: unlessHidden(items.feedId),
          lastSeenAt: unlessHidden(items.lastSeenAt),
          paywalled: unlessHidden(items.paywalled),
          publishedAt: unlessHidden(items.publishedAt),
          relevance: unlessHidden(items.relevance),
          seasonNumber: unlessHidden(items.seasonNumber),
          threadKey: unlessHidden(items.threadKey),
          title: unlessHidden(items.title),
          url: unlessHidden(items.url),
        },
      })

    const stored = await db
      .select({ id: items.id, key: items.key, title: items.title })
      .from(items)
      .where(
        and(
          eq(items.sourceId, feed.sourceId),
          inArray(
            items.key,
            rows.map((row) => row.key),
          ),
        ),
      )

    for (const { id, key } of stored) {
      const hide = hides.get(joining.get(key) ?? '')

      if (hide !== undefined) {
        await hideNewVersion(db, id, hide, now)
      }
    }

    // The clubs follow the title as stored now, also for a hidden item, whose title stays.
    await syncItemClubs(db, stored)
  }

  return { ...counts, relevance }
}

/**
 * What an item column becomes when the source offers the item again: the new value, unless an
 * editor hid the item, then it stays as it is.
 */
function unlessHidden(column: AnyMySqlColumn) {
  return sql`if(${items.hiddenAt} is null, values(${column}), ${column})`
}
