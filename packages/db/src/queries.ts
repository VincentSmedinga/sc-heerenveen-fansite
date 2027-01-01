import type { SQL } from 'drizzle-orm'
import type { AnyMySqlColumn } from 'drizzle-orm/mysql-core'

import { and, asc, count, desc, eq, exists, inArray, isNotNull, isNull, lte, ne, notExists, or, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/mysql-core'

import type { Database } from './client.ts'
import type { Competition, MatchPageKind, PlayerPosition, StaffRole } from './schema.ts'

import { listClubNamePeriods, nameOnDay, withSeasonNames } from './club-name-periods.ts'
import { countsForPlayers } from './counted-records.ts'
import { editorEntered, type WithCreditFields, withCreditFields } from './editor-entered.ts'

export type { WithCreditFields }
import { refereeNameColumns, withRefereeName } from './referees.ts'
import {
  articles,
  clubNames,
  clubs,
  discussions,
  everyStory,
  groupStandings,
  itemClubs,
  items,
  leagueResults,
  matchAnnouncements,
  matchAppearances,
  matches,
  matchGoals,
  matchIncidents,
  matchPageKinds,
  matchPenaltyMisses,
  matchRecords,
  matchSubstitutions,
  persons,
  players,
  referees,
  seasonStaff,
  sources,
  squadCompleteMarks,
  squadCompleteness,
  stadiums,
  staff,
  staffFunctions,
  standings,
  wikipediaPages,
} from './schema.ts'
import { nameInFront, shownGoalName, shownPlayerName, shownSearchTerm } from './shown-name.ts'
import { squadSeasonNumber } from './squad-season-number.ts'
import { stadiumOnTheDay } from './stadiums.ts'
import { servedInSeason, type StaffOnDay, staffOnDay } from './staff.ts'
import { publicSlug, tookPart } from './took-part.ts'

export type MatchInSequence = Awaited<ReturnType<typeof listMatchSequence>>[number]

export type PublicArchiveItem = Awaited<ReturnType<typeof listArchivePage>>[number]

export type PublicArchiveSource = Awaited<ReturnType<typeof listArchiveSources>>[number]

export type PublicArticle = NonNullable<Awaited<ReturnType<typeof findPublishedArticle>>>

export type PublicArticleCard = NonNullable<Awaited<ReturnType<typeof findNewestArticle>>>

export type PublicArticleLine = Awaited<ReturnType<typeof listArticleLines>>[number]

export type PublicArticleLink = Awaited<ReturnType<typeof listPublishedArticles>>[number]

export type PublicClub = NonNullable<Awaited<ReturnType<typeof findClubBySlug>>>

export type PublicClubLastWin = Awaited<ReturnType<typeof listClubLastWins>>[number]

export type PublicClubMatch = Awaited<ReturnType<typeof listClubMatches>>[number]

export type PublicClubRecord = Awaited<ReturnType<typeof listClubRecords>>[number]

export type PublicDiscussion = Awaited<ReturnType<typeof listNewestDiscussions>>[number]

export type PublicEpisode = Awaited<ReturnType<typeof listPodcastEpisodes>>[number]

export type PublicGroupStandingsRow = Awaited<ReturnType<typeof listGroupStandings>>[number]

export type PublicItem = Awaited<ReturnType<typeof listRecentItems>>[number]

export type PublicLeagueResult = Awaited<ReturnType<typeof listLeagueResults>>[number]

export type PublicMatch = Awaited<ReturnType<typeof listSeasonMatches>>[number]

export type PublicMatchAnnouncement = Awaited<ReturnType<typeof listSeasonAnnouncements>>[number]

export type PublicPlayer = Awaited<ReturnType<typeof listSquad>>[number]

export type PublicPodcast = Awaited<ReturnType<typeof listPodcasts>>[number]

export type PublicSearchHit = Awaited<ReturnType<typeof searchPublic>>['hits'][number]

export type PublicSeasonPlayer = Awaited<ReturnType<typeof listSeasonPlayers>>[number]

export type PublicSeasonStaff = Awaited<ReturnType<typeof listSeasonStaff>>[number]

export type PublicSeasonWikipediaPage = Awaited<ReturnType<typeof listAllWikipediaPages>>[number]

export type PublicSource = Awaited<ReturnType<typeof listEnabledSources>>[number]

export type PublicStaff = Awaited<ReturnType<typeof listStaffInSeason>>[number]

export type PublicStandingsRow = Awaited<ReturnType<typeof listSeasonStandings>>[number]

export type PublicWikipediaPage = Awaited<ReturnType<typeof listWikipediaPages>>[number]

// The index on `items (published_at, id)` is for the headlines of the homepage and of the first
// page of the news (#2428): those read the dates from the newest one and stop when they have
// enough. MariaDB takes it for other lists too, where that is slower, up to a hundred times
// for the podcasts, so they say not to. A new query that sorts items by date has to choose.
const withoutDateIndex = { ignoreIndex: ['items_published_at_id_idx'] }
// The same for the subqueries on the other items of a story, which are found by source and key.
// Without it MariaDB builds a filter of all dates for some of them.
const aliasWithoutDateIndex = sql.raw(`ignore index (${withoutDateIndex.ignoreIndex.join()})`)

/**
 * How many headlines `listArchivePage` gives in all, with the same `until` and `sources`.
 */
export async function countArchiveItems(
  db: Database,
  { sources: slugs, until }: { sources?: readonly string[]; until: Date },
) {
  const [row] = await db
    .select({ total: count() })
    .from(items, withoutDateIndex)
    .innerJoin(sources, eq(items.sourceId, sources.id))
    .where(newsFilter(until, slugs))

  return row?.total ?? 0
}

/**
 * How many episodes `listPodcastEpisodes` gives in all, with the same `until` and `podcasts`.
 */
export async function countPodcastEpisodes(
  db: Database,
  { podcasts: slugs, until }: { podcasts?: readonly string[]; until: Date },
) {
  const [row] = await db
    .select({ total: count() })
    .from(items, withoutDateIndex)
    .innerJoin(sources, eq(items.sourceId, sources.id))
    .where(episodeFilter(until, slugs))

  return row?.total ?? 0
}

/** The number of published articles, with a time of publication up to `until` included. */
export async function countPublishedArticles(db: Database, until: Date) {
  const [row] = await db.select({ total: count() }).from(articles).where(lte(articles.publishedAt, until))

  return row?.total ?? 0
}

/**
 * One club by its `slug`, the fixed name in its address, with the other spellings Wikipedia
 * writes for it (`otherNames`, A to Z, without the name it has now; they are not name
 * changes) and the title of its article, which is null for a club the importer has not met with
 * an article. It gives nothing for a slug that no club has.
 */
export async function findClubBySlug(db: Database, slug: string) {
  const [club] = await db
    .select({ id: clubs.id, name: clubs.name, slug: clubs.slug, wikipediaPage: clubs.wikipediaPage })
    .from(clubs)
    .where(eq(clubs.slug, slug))

  if (club === undefined) {
    return undefined
  }

  const others = await db
    .select({ name: clubNames.name })
    .from(clubNames)
    .where(eq(clubNames.clubId, club.id))
    .orderBy(asc(clubNames.name))

  return { ...club, otherNames: others.map((other) => other.name) }
}

/**
 * The newest published article, with what the card on the homepage shows: the slug, the title,
 * the intro and the time of publication. A draft, and an article whose time of publication is
 * after `until`, don't count. Pass the moment of now.
 */
export async function findNewestArticle(db: Database, until: Date) {
  const [row] = await db
    .select({ intro: articles.intro, publishedAt: articles.publishedAt, slug: articles.slug, title: articles.title })
    .from(articles)
    .where(lte(articles.publishedAt, until))
    .orderBy(desc(articles.publishedAt), desc(articles.id))
    .limit(1)

  return row === undefined || row.publishedAt === null ? undefined : { ...row, publishedAt: row.publishedAt }
}

/**
 * The podcast with this slug, when it is switched on: its name, its description in our own
 * words, which is null when it has none, and the addresses where it can be found on Apple
 * Podcasts and Spotify, which are null when it has none. It gives nothing for another source,
 * so a slug of a news source is unknown here.
 */
export async function findPodcast(db: Database, slug: string) {
  const [row] = await db
    .select({
      applePodcastsUrl: sources.applePodcastsUrl,
      description: sources.description,
      name: sql<string>`coalesce(nullif(${sources.attribution}, ''), ${sources.name})`.as('podcast_name'),
      slug: sql<string>`${sources.slug}`.as('slug'),
      spotifyUrl: sources.spotifyUrl,
    })
    .from(sources)
    .where(and(eq(sources.enabled, true), eq(sources.kind, 'podcast'), hasSlug(slug)))

  return row
}

/**
 * The article with this slug, with what its page shows: the title, the intro, the text, the
 * author and the time of publication. It gives nothing for a draft (`published_at` empty) or
 * for an article whose time of publication is after `until`: pass the moment of now, so a date
 * in the future is a draft until then. The slug must match exactly: the collation of the table
 * ignores case and trailing spaces, which would give one article two addresses. The creator and
 * the times of the record stay internal, so none can reach a page.
 */
export async function findPublishedArticle(db: Database, slug: string, until: Date) {
  const [row] = await db
    .select({
      author: articles.author,
      body: articles.body,
      intro: articles.intro,
      publishedAt: articles.publishedAt,
      slug: articles.slug,
      title: articles.title,
    })
    .from(articles)
    .where(and(eq(articles.slug, slug), lte(articles.publishedAt, until)))

  // The condition leaves out an empty time of publication already; this tells the compiler.
  return row !== undefined && row.publishedAt !== null && row.slug === slug
    ? { ...row, publishedAt: row.publishedAt }
    : undefined
}

/**
 * The chance that the list of players of a season is the whole squad, such as `2026/27`: the
 * level, the number of players it was worked out for and the source it rests on. It gives
 * nothing for a season without players, which the site reads as `onbekend`. `markedComplete`
 * says that the editors marked the squad as complete (issue 1675). Who did that stays
 * internal, as do the probability and the checks.
 */
export async function findSquadCompleteness(db: Database, season: string) {
  const [row] = await db
    .select({
      bestSource: squadCompleteness.bestSource,
      level: squadCompleteness.level,
      markedSeason: squadCompleteMarks.season,
      playerCount: squadCompleteness.playerCount,
    })
    .from(squadCompleteness)
    .leftJoin(squadCompleteMarks, eq(squadCompleteMarks.season, squadCompleteness.season))
    .where(eq(squadCompleteness.season, season))

  if (row === undefined) {
    return undefined
  }

  const { markedSeason, ...completeness } = row

  return { ...completeness, markedComplete: markedSeason !== null }
}

/**
 * The Wikipedia page the squad of a season, such as `2026/27`, was read from: the title and the
 * moment it was last read, so the list of players can credit it. It gives nothing while no
 * squad has been read. The `Last-Modified` of the page stays internal.
 */
export async function findSquadPage(db: Database, season: string) {
  const [row] = await db
    .select({ readAt: wikipediaPages.readAt, title: wikipediaPages.title })
    .from(wikipediaPages)
    .where(and(eq(wikipediaPages.season, season), eq(wikipediaPages.kind, 'squad')))

  return row
}

/**
 * The place of a stadium, such as `Groningen`, for a heading that says where a match is played.
 * It gives nothing for a stadium without a place, or one that is not known.
 */
export async function findStadiumPlace(db: Database, stadiumId: number) {
  const [stadium] = await db.select({ place: stadiums.place }).from(stadiums).where(eq(stadiums.id, stadiumId))

  return stadium?.place ?? undefined
}

/**
 * Who has a role on a day (`YYYY-MM-DD`): `certain` with the person, `uncertain` with the
 * people who might when the day lies in the uncertainty of a date known to the month or year
 * only, and `none` for a day in a gap or outside the rows (see `staffOnDay`). A person is never
 * named as the answer when the day is not surely in the period.
 */
export async function findStaffOn(db: Database, role: StaffRole, day: string): Promise<StaffOnDay<PublicStaff>> {
  return staffOnDay(await staffOfRole(db, role), day)
}

/**
 * The season, the day, the competition, the score and the shoot-out of every match of every
 * season, for the results per head coach, which counts a win on penalties as a win. Nothing
 * else leaves the database (no goals, no opponent), and the order is by day.
 * The score is ours first, null while a match has none.
 */
export async function listAllMatchDays(db: Database) {
  return db
    .select({
      competition: matches.competition,
      goalsAgainst: matches.goalsAgainst,
      goalsFor: matches.goalsFor,
      matchDate: matches.matchDate,
      penaltiesAgainst: matches.penaltiesAgainst,
      penaltiesFor: matches.penaltiesFor,
      season: matches.season,
      status: matches.status,
    })
    .from(matches)
    .orderBy(asc(matches.matchDate), asc(matches.id))
}

/**
 * Every match of every season in the form of `listSeasonMatches`, each with its `season`, in
 * the order of season, day, kick-off and `id`. The theme pages of Wedstrijden count them for
 * all seasons. It is three queries for all of them, as for one season, so it costs a
 * little more than the page of a season and nothing per season. Each match also has
 * `opponentCountry`, the country of the club of the opponent as the club has it now (#1264), or
 * null for a club without one, for the card Europa per land, and `clubName` and `clubSlug`, the
 * name and the slug of that club as Tegenstanders has them, for the card Uitgeschakeld door
 * (#1944).
 */
export async function listAllMatches(db: Database) {
  const rows = await matchesWithClub(db, undefined)

  return withCreditFields(
    rows.map(({ clubId, ...match }) => {
      void clubId

      return omitId(match)
    }),
  )
}

/**
 * Every match of every season with what the list of all-time goal scorers counts: the season,
 * the competition, where the match comes from (`dataSource`), the status, the score, the
 * shoot-out and the goals, in the form of `listSeasonMatches` (see there for the goals).
 * Nothing else leaves the database, and the order is by season, day and `id`.
 */
export async function listAllMatchGoals(db: Database) {
  const rows = await db
    .select({
      clubId: matches.clubId,
      competition: matches.competition,
      dataSource: matches.dataSource,
      extraTime: matches.extraTime,
      goalsAgainst: matches.goalsAgainst,
      goalsFor: matches.goalsFor,
      home: matches.home,
      id: matches.id,
      matchDate: matches.matchDate,
      neutral: matches.neutral,
      opponent: matches.opponent,
      penaltiesAgainst: matches.penaltiesAgainst,
      penaltiesFor: matches.penaltiesFor,
      previousSources: matches.previousSources,
      round: matches.round,
      season: matches.season,
      stadium: stadiumOnTheDay,
      status: matches.status,
    })
    .from(matches)
    .orderBy(asc(matches.season), asc(matches.matchDate), asc(matches.id))
  const named = await withSeasonNames(db, rows)

  const credited = await withGoals(db, named, undefined)

  return withCreditFields(
    credited.map(({ clubId, ...match }) => {
      void clubId

      return omitId(match)
    }),
  )
}

/**
 * The Wikipedia pages of the squads of every season, newest season first and by title within
 * a season, for the credit of a page that counts across squads. The matches have their own
 * pages (`listAllWikipediaPages`).
 */
export function listAllSquadPages(db: Database) {
  return db
    .select({ readAt: wikipediaPages.readAt, season: wikipediaPages.season, title: wikipediaPages.title })
    .from(wikipediaPages)
    .where(eq(wikipediaPages.kind, 'squad'))
    .orderBy(desc(wikipediaPages.season), asc(wikipediaPages.title))
}

/**
 * Every period of the staff with a role, whatever the season, in the order the periods began
 * (see `listStaffInSeason` for what a row holds). The seed holds some twenty rows per role.
 */
export async function listAllStaff(db: Database, role: StaffRole) {
  return staffOfRole(db, role)
}

/**
 * The Wikipedia pages the match import read for every season, newest season first, in the order
 * of `listWikipediaPages` within a season: the season, the title of the page, which kind it is
 * and the moment it was last read. A page that counts across seasons, such as the head-to-head
 * record against a club, credits them all. The page of the squad is not one of them.
 */
export async function listAllWikipediaPages(db: Database) {
  const rows = await db
    .select({
      kind: wikipediaPages.kind,
      language: wikipediaPages.language,
      readAt: wikipediaPages.readAt,
      season: wikipediaPages.season,
      title: wikipediaPages.title,
    })
    .from(wikipediaPages)
    .where(inArray(wikipediaPages.kind, matchPageKinds))
    .orderBy(desc(wikipediaPages.season), asc(wikipediaPages.kind), asc(wikipediaPages.title))

  return rows.map((row) => ({ ...row, kind: row.kind as MatchPageKind }))
}

/**
 * One page of the news archive: the headlines of the sources that are switched on, newest
 * first, from `offset`, at most `limit`, with what the pages show of them, the same as
 * `listRecentItems`. It has the same headlines too, but without a limit in age: all that the
 * importer found, up to `until`. Give the slugs of some sources as `sources` to get the
 * headlines of those sources only; without them, or with none, it has those of all sources.
 *
 * Pass the moment of now as `until`, as with `listRecentItems`.
 */
export function listArchivePage(
  db: Database,
  {
    limit,
    offset = 0,
    sources: slugs,
    until,
  }: { limit: number; offset?: number; sources?: readonly string[]; until: Date },
) {
  // Only the first page of all sources starts at the newest item and soon has enough. A later
  // page or a choice of sources has to read far down the dates, which is slower than by source.
  const readsByDate = offset === 0 && (slugs === undefined || slugs.length === 0)

  return db
    .select(newsColumns)
    .from(items, readsByDate ? undefined : withoutDateIndex)
    .innerJoin(sources, eq(items.sourceId, sources.id))
    .where(newsFilter(until, slugs))
    .orderBy(desc(items.publishedAt), desc(items.id))
    .limit(limit)
    .offset(offset)
}

/**
 * The sources for the filter of the news archive: those that are switched on, are not a
 * podcast, have a slug and have at least one headline that the archive shows (up to `until`),
 * by name, with the name as the source wants to be credited and the slug for the address.
 */
export function listArchiveSources(db: Database, until: Date) {
  return db
    .select({
      name: sql<string>`coalesce(nullif(${sources.attribution}, ''), ${sources.name})`.as('source_name'),
      slug: sql<string>`${sources.slug}`.as('slug'),
    })
    .from(sources)
    .where(
      and(
        isNotNull(sources.slug),
        exists(
          db
            .select({ one: sql`1` })
            .from(items, withoutDateIndex)
            .where(and(eq(items.sourceId, sources.id), lte(items.publishedAt, until), isShown(until))),
        ),
        eq(sources.enabled, true),
        ne(sources.kind, 'podcast'),
      ),
    )
    .orderBy(asc(sources.name))
}

/**
 * One page of the published articles for the overview, newest first: the slug, the title, the
 * intro and the time of publication. A draft and an article for later (`published_at` after
 * `until`) are not in it. `offset` articles are skipped and at most `limit` given.
 */
export async function listArticleLines(db: Database, until: Date, limit: number, offset: number) {
  const rows = await db
    .select({ intro: articles.intro, publishedAt: articles.publishedAt, slug: articles.slug, title: articles.title })
    .from(articles)
    .where(lte(articles.publishedAt, until))
    .orderBy(desc(articles.publishedAt), desc(articles.id))
    .limit(limit)
    .offset(offset)

  return rows.flatMap((row) => (row.publishedAt === null ? [] : [{ ...row, publishedAt: row.publishedAt }]))
}

/**
 * Every club with the day of the last match of the Eredivisie that sc Heerenveen won against
 * it, as `2019-04-21`, or `null` when we never did. A win is a played match with more goals
 * for than against. The Eredivisie has no shoot-outs, but a level score never counts as a win.
 * `lastWinHome` and `lastWinAway` are the same for the matches at home and away only: a
 * match on neutral ground (#1855) is in neither.
 * The names are the other spellings of the club, so the table of a season is found under the
 * name it was written with. A club without a match is not in it.
 */
export async function listClubLastWins(db: Database) {
  const rows = await db
    .select({
      id: clubs.id,
      lastWin: sql<
        null | string
      >`max(case when ${matches.status} = 'played' and ${matches.competition} = 'Eredivisie' and ${matches.goalsFor} > ${matches.goalsAgainst} then ${matches.matchDate} end)`,
      lastWinAway: sql<
        null | string
      >`max(case when ${matches.status} = 'played' and ${matches.competition} = 'Eredivisie' and ${matches.home} = false and ${matches.neutral} = false and ${matches.goalsFor} > ${matches.goalsAgainst} then ${matches.matchDate} end)`,
      lastWinHome: sql<
        null | string
      >`max(case when ${matches.status} = 'played' and ${matches.competition} = 'Eredivisie' and ${matches.home} = true and ${matches.neutral} = false and ${matches.goalsFor} > ${matches.goalsAgainst} then ${matches.matchDate} end)`,
      name: clubs.name,
      slug: clubs.slug,
    })
    .from(clubs)
    .innerJoin(matches, eq(matches.clubId, clubs.id))
    .groupBy(clubs.id)
    .orderBy(asc(clubs.name), asc(clubs.id))
  const others = await db.select({ clubId: clubNames.clubId, name: clubNames.name }).from(clubNames)

  return rows.map((row) => ({
    ...row,
    otherNames: others.filter((other) => other.clubId === row.id).map((other) => other.name),
  }))
}

/**
 * The matches against one club, the newest first, whether they are played or not, with what a
 * list of results shows: the season, the competition and round, the day, the kick-off, the
 * result from the side of sc Heerenveen, whether it was at home, the note, the score after 90
 * minutes and the scorers. These are the fields of `listSeasonMatches` (see there for the
 * scorers, which are the same), so one line can show a match from either, but without the
 * referee, which no page shows. `attendance` is the number of spectators as Wikipedia has it
 * (null when it is not known), for the card of the visitors at the home matches against the
 * club. `club` is the `id` of the club
 * (from `findClubBySlug`). With `competition` only the matches of that competition are given;
 * without it all of them. A club with no match, or none in that competition, gives an empty
 * list. `opponent` is the name the club had on the day of the match when the club has a list of
 * names of its own (`club_name_periods`), and otherwise the spelling of Wikipedia.
 */
export async function listClubMatches(db: Database, club: number, { competition }: { competition?: Competition } = {}) {
  const where = and(
    eq(matches.clubId, club),
    competition === undefined ? undefined : eq(matches.competition, competition),
  )
  const rows = await db
    .select({
      afterNinetyAgainst: matches.afterNinetyAgainst,
      afterNinetyFor: matches.afterNinetyFor,
      attendance: matches.attendance,
      competition: matches.competition,
      dataSource: matches.dataSource,
      dateText: matches.dateText,
      editorEntered,
      extraTime: matches.extraTime,
      goalsAgainst: matches.goalsAgainst,
      goalsFor: matches.goalsFor,
      home: matches.home,
      id: matches.id,
      kickoffAt: matches.kickoffAt,
      matchDate: matches.matchDate,
      neutral: matches.neutral,
      note: matches.note,
      opponent: matches.opponent,
      penaltiesAgainst: matches.penaltiesAgainst,
      penaltiesFor: matches.penaltiesFor,
      previousSources: matches.previousSources,
      round: matches.round,
      season: matches.season,
      stadium: stadiumOnTheDay,
      status: matches.status,
    })
    .from(matches)
    .where(where)
    .orderBy(desc(matches.matchDate), desc(matches.kickoffAt), desc(matches.id))
  const lines = await listClubNamePeriods(db, club)
  const named = rows.map((row) => ({ ...row, opponent: nameOnDay(lines, row.matchDate) ?? row.opponent }))

  return withCreditFields(await withGoals(db, named, where))
}

/**
 * The newest `limit` headlines that name a club, for the page of that club: what
 * `listRecentItems` gives (same fields, same rules: sources that are switched on, no podcast,
 * nothing hidden or not relevant, nothing after `until`), for the items that have a row in
 * `item_clubs` under one of `names`. A club is written in more than one way (its name now, the
 * names it had, the spellings of Wikipedia), so the caller gives all of them; an item that
 * names the club under two of them is given once. No names give no items. Newest first.
 */
export async function listClubNews(
  db: Database,
  { limit, names, until }: { limit: number; names: readonly string[]; until: Date },
) {
  if (names.length === 0) {
    return []
  }

  return db
    .select(newsColumns)
    .from(items, withoutDateIndex)
    .innerJoin(sources, eq(items.sourceId, sources.id))
    .where(
      and(
        newsFilter(until),
        exists(
          db
            .select({ one: sql`1` })
            .from(itemClubs)
            .where(and(eq(itemClubs.itemId, items.id), inArray(itemClubs.club, [...names]))),
        ),
      ),
    )
    .orderBy(desc(items.publishedAt), desc(items.id))
    .limit(limit)
}

/**
 * The clubs sc Heerenveen has a match against, A to Z by their name, each with the record of
 * the played matches against it: played, won, drawn, lost, and the goals for and against. A
 * match is won, drawn or lost by the shoot-out when it had one, and by the goals otherwise, so
 * a cup tie that a shoot-out decided after a level score is won or lost, with level goals
 * (the rule is `resultOf` in the site). With `competition` only the matches of that
 * competition count, and a club without one in it is left out; without it all of them count.
 * A club that has matches but none played yet is in the list with zeros. `country` is the code
 * of the country of the club (`NL`), or `null` for a club whose country we do not know. With
 * `venue` set to `home` or `away` only the matches at home or away count, and a club without
 * one is left out; a match on neutral ground (#1855) counts for neither.
 * `firstPlayedSeason` is the oldest season of the played matches that are counted, such as
 * `1990/91`, or `null` for a club without one, so a page knows how far back the record goes.
 */
export function listClubRecords(
  db: Database,
  { competition, venue }: { competition?: Competition | readonly Competition[]; venue?: 'away' | 'home' } = {},
) {
  const played = eq(matches.status, 'played')
  const total = (condition: SQL) => sql<number>`cast(coalesce(sum(${condition}), 0) as unsigned)`.mapWith(Number)
  // The score that decides a match: the shoot-out when there was one (both numbers are set or
  // neither is), and the goals otherwise.
  const ours = sql`coalesce(${matches.penaltiesFor}, ${matches.goalsFor})`
  const theirs = sql`coalesce(${matches.penaltiesAgainst}, ${matches.goalsAgainst})`

  return db
    .select({
      country: clubs.country,
      drawn: total(and(played, sql`${ours} = ${theirs}`) as SQL),
      firstPlayedSeason: sql<null | string>`min(case when ${played} then ${matches.season} end)`,
      goalsAgainst: sql<number>`cast(coalesce(sum(${matches.goalsAgainst}), 0) as unsigned)`.mapWith(Number),
      goalsFor: sql<number>`cast(coalesce(sum(${matches.goalsFor}), 0) as unsigned)`.mapWith(Number),
      id: clubs.id,
      lost: total(and(played, sql`${ours} < ${theirs}`) as SQL),
      name: clubs.name,
      played: total(played),
      slug: clubs.slug,
      unknown: total(eq(matches.status, 'result_unknown')),
      won: total(and(played, sql`${ours} > ${theirs}`) as SQL),
    })
    .from(clubs)
    .innerJoin(
      matches,
      and(
        eq(matches.clubId, clubs.id),
        competition === undefined
          ? undefined
          : inArray(matches.competition, Array.isArray(competition) ? [...competition] : [competition as Competition]),
        venue === undefined ? undefined : and(eq(matches.home, venue === 'home'), eq(matches.neutral, false)),
      ),
    )
    .groupBy(clubs.id)
    .orderBy(asc(clubs.name), asc(clubs.id))
}

/**
 * Every spelling a club is written under (its name, and the other names of `club_names`) with
 * the name of that club, so a page can tell that two rows of a table are one club.
 */
export async function listClubSpellings(db: Database) {
  const [own, others] = await Promise.all([
    db.select({ club: clubs.name, spelling: clubs.name }).from(clubs).orderBy(asc(clubs.id)),
    db
      .select({ club: clubs.name, spelling: clubNames.name })
      .from(clubNames)
      .innerJoin(clubs, eq(clubNames.clubId, clubs.id))
      .orderBy(asc(clubNames.clubId), asc(clubNames.name)),
  ])

  // The name of a club comes first, so it wins over another club that has it as a spelling.
  return [...own, ...others]
}

/**
 * The row of one club in the league table of every season, the oldest season first: the
 * place, the league the table is of, the matches the table counts, the matches won, the goals
 * scored, the points (after a deduction), the goal difference and the points lost to a
 * deduction. A season in which the
 * club is not in the table (or has no table) gives no row. The club is written as the table
 * writes it (`sc Heerenveen`). The table of the current season is not final, so the caller
 * decides how to show it.
 */
export function listClubStandings(db: Database, club: string) {
  return db
    .select({
      competition: standings.competition,
      goalDifference: standings.goalDifference,
      goalsFor: standings.goalsFor,
      played: standings.played,
      points: standings.points,
      pointsDeducted: standings.pointsDeducted,
      position: standings.position,
      season: standings.season,
      won: standings.won,
    })
    .from(standings)
    .where(eq(standings.club, club))
    .orderBy(asc(standings.season))
}

/**
 * The sources that are switched on, by name, with what the page 'Onze bronnen' shows of them:
 * the name, the domain, the kind and the description. The policy and the permission stay
 * internal, so they can't reach a page.
 */
export function listEnabledSources(db: Database) {
  return db
    .select({
      description: sources.description,
      domain: sources.domain,
      kind: sources.kind,
      name: sources.name,
    })
    .from(sources)
    .where(eq(sources.enabled, true))
    .orderBy(asc(sources.name))
}

/**
 * The tables of the groups of the European tournaments of a season (#1405), from the first
 * place down in each group: the competition, the heading of the group, the position, the club
 * (sc Heerenveen, which has no row in `clubs`, when `club_id` is empty), the numbers of the
 * page, and the page the table was read from with its language and the time, for the credit.
 * A season without a group stage gives none.
 */
export function listGroupStandings(db: Database, season: string) {
  return db
    .select({
      club: sql<string>`coalesce(${clubs.name}, 'sc Heerenveen')`.mapWith(String),
      competition: groupStandings.competition,
      drawn: groupStandings.drawn,
      goalDifference: groupStandings.goalDifference,
      goalsAgainst: groupStandings.goalsAgainst,
      goalsFor: groupStandings.goalsFor,
      groupName: groupStandings.groupName,
      language: groupStandings.language,
      lost: groupStandings.lost,
      played: groupStandings.played,
      points: groupStandings.points,
      position: groupStandings.position,
      readAt: groupStandings.readAt,
      sourcePage: groupStandings.sourcePage,
      won: groupStandings.won,
    })
    .from(groupStandings)
    .leftJoin(clubs, eq(groupStandings.clubId, clubs.id))
    .where(eq(groupStandings.season, season))
    .orderBy(asc(groupStandings.competition), asc(groupStandings.groupName), asc(groupStandings.position))
}

/**
 * The results of the league matches that every club has played in a season, such as `2026/27`,
 * from the earliest day on (a day with more matches by round, then by the clubs): the round,
 * the day, the two clubs as the table writes them, and their goals. The table of the season
 * holds the same clubs, so the two can be joined on the name. A season whose page lists only
 * the matches of sc Heerenveen has the matches of no other club, or none at all.
 */
export function listLeagueResults(db: Database, season: string) {
  return db
    .select({
      awayClub: leagueResults.awayClub,
      awayGoals: leagueResults.awayGoals,
      homeClub: leagueResults.homeClub,
      homeGoals: leagueResults.homeGoals,
      playedOn: leagueResults.playedOn,
      round: leagueResults.round,
    })
    .from(leagueResults)
    .where(eq(leagueResults.season, season))
    .orderBy(
      asc(leagueResults.playedOn),
      asc(leagueResults.round),
      asc(leagueResults.homeClub),
      asc(leagueResults.awayClub),
    )
}

/**
 * The seasons that have matches, such as `2026/27`, the newest first. A season without a match,
 * even one with a table or a squad, is not in it: the season picker lists what the matches page
 * can show.
 */
export async function listMatchSeasons(db: Database) {
  const rows = await db.selectDistinct({ season: matches.season }).from(matches).orderBy(desc(matches.season))

  return rows.map((row) => row.season)
}

/**
 * Every match in the database, whatever its competition and season, in the order of play: by
 * day, then by kick-off (a match without one first), then by `id`. Each has just what a link
 * to it needs: where it stands in the order, who the opponent was that day (see
 * `listSeasonMatches`), the slug of the club for its address, its status and its result. The
 * page of a match finds the match before and after it in this list.
 */
export async function listMatchSequence(db: Database) {
  const rows = await db
    .select({
      clubId: matches.clubId,
      clubSlug: clubs.slug,
      competition: matches.competition,
      dateText: matches.dateText,
      goalsAgainst: matches.goalsAgainst,
      goalsFor: matches.goalsFor,
      home: matches.home,
      id: matches.id,
      kickoffAt: matches.kickoffAt,
      matchDate: matches.matchDate,
      neutral: matches.neutral,
      opponent: matches.opponent,
      penaltiesAgainst: matches.penaltiesAgainst,
      penaltiesFor: matches.penaltiesFor,
      round: matches.round,
      season: matches.season,
      stadium: stadiumOnTheDay,
      status: matches.status,
    })
    .from(matches)
    .innerJoin(clubs, eq(clubs.id, matches.clubId))
    .orderBy(asc(matches.matchDate), asc(matches.kickoffAt), asc(matches.id))

  return (await withSeasonNames(db, rows)).map(({ clubId, ...match }) => {
    void clubId

    return match
  })
}

/**
 * Where the matches of every season come from, each combination once: the season, the source of
 * the match, what it came from before the centenary book and whether the editors entered
 * something of it (`editorEntered`). A page that counts across seasons credits these.
 */
export function listMatchSources(db: Database) {
  return db
    .selectDistinct({
      dataSource: matches.dataSource,
      editorEntered,
      previousSources: matches.previousSources,
      season: matches.season,
    })
    .from(matches)
    .orderBy(asc(matches.season))
}

/**
 * The discussions the importer kept of the forums that are switched on, the one with the latest
 * post first, with what the homepage shows of them: the title, the address, the number of
 * replies, the time of the last post and the screen name of whoever wrote it, which is null
 * when the forum doesn't say. Every other column stays internal, so none can reach a page.
 *
 * The importer keeps the newest five, so `limit` only matters when there is more than one
 * forum.
 */
export function listNewestDiscussions(db: Database, limit = 5) {
  return db
    .select({
      lastPostedAt: discussions.lastPostedAt,
      lastPostedBy: discussions.lastPostedBy,
      replyCount: discussions.replyCount,
      title: discussions.title,
      url: discussions.url,
    })
    .from(discussions)
    .innerJoin(sources, eq(discussions.sourceId, sources.id))
    .where(eq(sources.enabled, true))
    .orderBy(desc(discussions.lastPostedAt), desc(discussions.id))
    .limit(limit)
}

/**
 * The full birth date of each person who has one, by the id of the person, for the ages on the
 * card Records of the players of all seasons. A date that is only known by month or by year is
 * left out: it gives no age to the day. The dates stay on the server; the page shows an age.
 */
export async function listPersonBirthDates(db: Database) {
  const rows = await db
    .select({ birthDate: persons.birthDate, personId: persons.id })
    .from(persons)
    .where(and(isNotNull(persons.birthDate), eq(persons.birthDatePrecision, 'day')))
    .orderBy(asc(persons.id))

  return rows.flatMap(({ birthDate, personId }) => (birthDate === null ? [] : [{ birthDate, personId }]))
}

/**
 * The seasons in which each person was in the squad, for the years a player was with the club
 * and the cards on Selecties of Spelers, with the source of the row for the credit of those
 * pages: one row per person, season and source, in the order of the season. A player without a
 * person has no row, and a season in which the person has more than one title from one source
 * is one row.
 */
export async function listPersonSeasons(db: Database) {
  return db
    .selectDistinct({
      personId: sql<number>`${players.personId}`.mapWith(Number),
      season: players.season,
      source: players.source,
    })
    .from(players)
    .where(and(isNotNull(players.personId), tookPart()))
    .orderBy(asc(players.season), asc(sql`${players.personId}`), asc(players.source))
}

/**
 * The line and the country of each person who has one, for the cards Per linie and
 * Doelpunten per land. A person with neither is left out. One row per person.
 */
export async function listPersonTraits(db: Database) {
  return db
    .select({ country: persons.country, line: persons.line, personId: persons.id })
    .from(persons)
    .where(or(isNotNull(persons.line), isNotNull(persons.country)))
    .orderBy(asc(persons.id))
}

/**
 * The episodes of the podcasts that are switched on, newest first, from `offset`, at most
 * `limit`, with what the pages show of them: the title, the link to the page of the episode,
 * the time, the name of the podcast, and the duration, the season and the number of the
 * episode, which are null when the feed gives none. That name is the way the podcast wants to
 * be credited, or else its own name. The domain of the source says where we read the episode,
 * so the pages can name YouTube. Every other column stays internal, so none can reach a
 * page. Give the slugs of some podcasts as `podcasts` to get the episodes of those podcasts
 * only; without them, or with none, it has those of all podcasts.
 *
 * Pass the moment of now as `until`, as with `listRecentItems`: an episode a feed dated later
 * doesn't belong on top.
 */
export function listPodcastEpisodes(
  db: Database,
  {
    limit,
    offset = 0,
    podcasts: slugs,
    until,
  }: { limit: number; offset?: number; podcasts?: readonly string[]; until: Date },
) {
  return db
    .select({
      durationSeconds: items.durationSeconds,
      episodeNumber: items.episodeNumber,
      publishedAt: items.publishedAt,
      seasonNumber: items.seasonNumber,
      sourceDomain: sources.domain,
      sourceName: sql<string>`coalesce(nullif(${sources.attribution}, ''), ${sources.name})`.as('source_name'),
      title: items.title,
      url: items.url,
    })
    .from(items, withoutDateIndex)
    .innerJoin(sources, eq(items.sourceId, sources.id))
    .where(episodeFilter(until, slugs))
    .orderBy(desc(items.publishedAt), desc(items.id))
    .limit(limit)
    .offset(offset)
}

/**
 * The podcasts that are switched on and have a slug and at least one episode, by name, with
 * what the filter shows of them: the name, the way the podcast wants to be credited, and the
 * slug for the address.
 */
export function listPodcasts(db: Database) {
  return db
    .select({
      name: sql<string>`coalesce(nullif(${sources.attribution}, ''), ${sources.name})`.as('podcast_name'),
      slug: sql<string>`${sources.slug}`.as('slug'),
    })
    .from(sources)
    .where(
      and(
        eq(sources.enabled, true),
        eq(sources.kind, 'podcast'),
        isNotNull(sources.slug),
        exists(
          db
            .select({ one: sql`1` })
            .from(items, withoutDateIndex)
            .where(and(eq(items.sourceId, sources.id), isShown())),
        ),
      ),
    )
    .orderBy(asc(sources.name))
}

/**
 * The slugs of the published articles, newest first, for the sitemap. A draft and an article
 * for later (`published_at` after `until`) are not in it. At most `limit`, 5000 by default,
 * which is far more than the editors will write.
 */
export function listPublishedArticles(db: Database, until: Date, limit = 5000) {
  return db
    .select({ slug: articles.slug })
    .from(articles)
    .where(lte(articles.publishedAt, until))
    .orderBy(desc(articles.publishedAt), desc(articles.id))
    .limit(limit)
}

/**
 * The newest `limit` news items published up to and including `until`, newest first, from the
 * sources that are switched on, with what the homepage shows of them: the headline, the link,
 * the time, whether it is behind a paywall, and the name of the source. That name is the way
 * the source wants to be credited, or else its own name. The policy and the permission stay
 * internal, and so does every other column, so none of them can reach a page.
 *
 * The episodes of a podcast are items too, but they are not news, so a source of kind podcast
 * gives none. An item that an editor hid (`hidden_at`) or that the importer did not find
 * `relevant` is never given, by this query or by any other that shows items: a new query on
 * `items` for a page must use `isShown` too.
 *
 * Pass the moment of now as `until`: the importer keeps a time up to a day ahead, because feeds
 * are sometimes wrong about their clock, and such an item doesn't belong on top.
 */
export function listRecentItems(db: Database, { limit, until }: { limit: number; until: Date }) {
  return db
    .select(newsColumns)
    .from(items)
    .innerJoin(sources, eq(items.sourceId, sources.id))
    .where(newsFilter(until))
    .orderBy(desc(items.publishedAt), desc(items.id))
    .limit(limit)
}

/**
 * The seasons with a match whose record counts for our players (`countsForPlayers`), which are
 * the seasons whose line-ups we have. The oldest first.
 */
export async function listRecordSeasons(db: Database) {
  const rows = await db
    .selectDistinct({ season: matches.season })
    .from(matches)
    .where(countsForPlayers())
    .orderBy(asc(matches.season))

  return rows.map((row) => row.season)
}

/**
 * The matches of one season that are drawn and have no opponent yet (#1980), the earliest
 * first. They are not matches of `listSeasonMatches`: only the card Programma shows them.
 */
export async function listSeasonAnnouncements(db: Database, season: string) {
  return db
    .select({
      competition: matchAnnouncements.competition,
      dateText: matchAnnouncements.dateText,
      home: matchAnnouncements.home,
      kickoffAt: matchAnnouncements.kickoffAt,
      matchDate: matchAnnouncements.matchDate,
      opponent: matchAnnouncements.opponent,
      round: matchAnnouncements.round,
      stadium: matchAnnouncements.stadium,
    })
    .from(matchAnnouncements)
    .where(eq(matchAnnouncements.season, season))
    .orderBy(asc(matchAnnouncements.matchDate), asc(matchAnnouncements.kickoffAt), asc(matchAnnouncements.id))
}

/**
 * The formation of ours in each played match of a season, such as `2026/27`, that has a
 * finished record (`klaar`) with one, for the card Formaties of the theme page Speeltijd
 * (#1216): the formation, the competition and the score, with the shoot-out when there was one,
 * so the card can count how the matches ended. A match without a finished record or without a
 * formation has no row.
 */
export function listSeasonFormations(db: Database, season: string) {
  return db
    .select({
      competition: matches.competition,
      formation: sql<string>`${matchRecords.formationOurs}`,
      goalsAgainst: sql<number>`${matches.goalsAgainst}`,
      goalsFor: sql<number>`${matches.goalsFor}`,
      penaltiesAgainst: matches.penaltiesAgainst,
      penaltiesFor: matches.penaltiesFor,
    })
    .from(matchRecords)
    .innerJoin(matches, eq(matchRecords.matchId, matches.id))
    .where(
      and(
        eq(matches.season, season),
        eq(matches.status, 'played'),
        isNotNull(matches.goalsFor),
        isNotNull(matches.goalsAgainst),
        eq(matchRecords.status, 'klaar'),
        isNotNull(matchRecords.formationOurs),
      ),
    )
    .orderBy(asc(matches.matchDate), asc(matches.id))
}

/**
 * The matches of sc Heerenveen 1 in a season, such as `2026/27`, in the order they are played:
 * by day, then by kick-off, with a match without a kick-off before one with. It gives what the
 * pages show: the competition, the round, the opponent, whether the match is at home, the
 * stadium, the status, the goals (null unless the match is played), whether it went to extra
 * time and the shoot-out (null unless there was one), the day, the kick-off in UTC (null while
 * it is unknown) and the date as Wikipedia has it (null when the kick-off is known), the number
 * of spectators and the name of the referee (both null when the page does not give them; no
 * page shows them yet). `missedPenalties` are the penalties of a played match that were missed
 * or stopped, with their side (see `withMissedPenalties`). `goals` are the scorers of a played
 * match in the order of the clock, both clubs together, and empty when the page names none.
 * `player` is the name as the page shows it. A goal of one of our players also has `playerId`
 * (null for a goal that has no player in the table `players`: a goal of the opponent, or one
 * that could not be linked). The player may have left the squad since. `playerPage` is the
 * title of the player's Wikipedia page as the table of the match links it, whether or not the
 * goal is linked to a player, and null when the table does not link the name. `personId` is the
 * person behind the goal, ours or an opponent's (for a goal of ours without one, the person of
 * the squad row it is linked to: about half of the goals have only that row, one per season, so
 * one person would be many rows), with the name the importer kept of him in `personGivenName`,
 * `personFamilyNamePrefix` and `personFamilyName` (each null while the importer has not read
 * the article, and all null for a goal without a person, such as a title that was not looked
 * up). `personSlug` is the address name of his page (`persons.slug`), null for a person who has
 * none: a player of the opponent who never played for us. The moment the importer saw a result
 * stays internal. Only the season that is asked for is read: the pages show the current season
 * alone. `opponent` is the name the club had on the day of the match when the club has a list
 * of names of its own (`club_name_periods`), and otherwise the spelling of Wikipedia.
 */
export async function listSeasonMatches(db: Database, season: string) {
  const rows = await matchesWithGoals(db, eq(matches.season, season))

  return withCreditFields(
    rows.map(({ season: matchSeason, ...match }) => {
      void matchSeason

      return match
    }),
  )
}

/**
 * For the card Selectie on the page Spelers: the how-manyth season of each player it is in a
 * season, such as `2026/27`, by the name of the row (`name`, unique in a season). A player is
 * followed over the seasons by the person. A player without a person, and one whose number our
 * lists don't prove (see `squadSeasonNumber`), is not in the result.
 */
export async function listSeasonNumbers(db: Database, season: string): Promise<Map<string, number>> {
  const shown = alias(players, 'shown_player')
  const [rows, complete] = await Promise.all([
    db
      .select({ name: shown.sourceName, season: players.season })
      .from(shown)
      .innerJoin(players, and(eq(players.personId, shown.personId), lte(players.season, season), tookPart()))
      .where(and(eq(shown.season, season), tookPart(shown))),
    db
      .select({ season: squadCompleteness.season })
      .from(squadCompleteness)
      .where(and(eq(squadCompleteness.level, 'compleet'), lte(squadCompleteness.season, season))),
  ])
  const completeSeasons = new Set(complete.map((row) => row.season))
  const seasonsByName = new Map<string, string[]>()

  for (const row of rows) {
    seasonsByName.set(row.name, [...(seasonsByName.get(row.name) ?? []), row.season])
  }

  return new Map(
    [...seasonsByName].flatMap(([name, own]) => {
      const number = squadSeasonNumber(own, completeSeasons, season)

      return number === undefined ? [] : [[name, number] as const]
    }),
  )
}

/**
 * The date of birth of every player of a season, such as `2026/27`, by the name of the row
 * (`name`, unique in a season) and how exactly the date is known (`birthDatePrecision`). It is
 * for the figures of the card "In het kort" (an age is worked out from it) and is
 * not for a page: the date itself must not leave the server. Both are null for a player
 * without a person or without a date.
 */
export function listSeasonPlayerBirths(db: Database, season: string) {
  return db
    .select({
      birthDate: persons.birthDate,
      birthDatePrecision: persons.birthDatePrecision,
      sourceName: players.sourceName,
    })
    .from(players)
    .leftJoin(persons, eq(players.personId, persons.id))
    .where(and(eq(players.season, season), tookPart()))
    .orderBy(asc(players.sourceName))
}

/**
 * Who each row of a season, such as `2026/27`, is: the name of the row (`name`, unique in a
 * season) and the person behind it, or null. The card Mutaties compares
 * two seasons with it. A row of every source counts, also one of a player who left.
 */
export function listSeasonPlayerPersons(db: Database, season: string) {
  return db
    .select({ name: shownPlayerName(), personId: players.personId, sourceName: players.sourceName })
    .from(players)
    .where(and(eq(players.season, season), tookPart()))
}

/**
 * Every player of a season, such as `2026/27`, for the card Selectie on the page Spelers: the
 * name, the name kept for the person (`personGivenName`, `personFamilyNamePrefix` and
 * `personFamilyName`, null while the importer has not read the article), the position, the
 * shirt number (null when the list the player comes from gives none), `personSlug` (the address
 * name of his page, null while he has none), the country code of the
 * flag (`country`) and the source of the row. The position is that of the row of the season,
 * and else the line of the person (#1051). The country is that of the person, in every season,
 * and else that of the row (#1287); each is null when neither has one.
 * Unlike `listSquad`, this also gives a player who left the squad: he belongs to the season.
 * The order is the shirt number, players without one last, then the
 * surname the search page looks for (`searchTerm`, so `van Aken` stands under the V) and the
 * name.
 */
export function listSeasonPlayers(db: Database, season: string) {
  return db
    .select({
      country: sql<null | string>`coalesce(${persons.country}, ${players.country})`,
      name: nameInFront(shownPlayerName()),
      personFamilyName: persons.familyName,
      personFamilyNamePrefix: persons.familyNamePrefix,
      personGivenName: persons.givenName,
      personSlug: persons.slug,
      position: sql<null | PlayerPosition>`coalesce(${players.position}, ${persons.line})`,
      searchTerm: shownSearchTerm(),
      shirtNumber: players.shirtNumber,
      source: players.source,
      sourceName: players.sourceName,
    })
    .from(players)
    .leftJoin(persons, eq(players.personId, persons.id))
    .where(and(eq(players.season, season), tookPart()))
    .orderBy(
      asc(sql`${players.shirtNumber} is null`),
      asc(players.shirtNumber),
      asc(shownSearchTerm()),
      asc(shownPlayerName()),
    )
}

/**
 * Every row of `players` of a season, for the sentence under a table of a squad with those who
 * did not play (#2606): the name and the line as `listSeasonPlayers` gives them, whether the
 * row took part in the season (`tookPart`, what the card Selectie shows), and `scored`,
 * whether we know a goal of the player in a match of the season in `competitions` (all of them
 * without it). That goal may stand in a match without a line-up or a record. An own goal does
 * not count.
 */
export async function listSeasonRoster(db: Database, season: string, competitions?: readonly Competition[]) {
  const scored = sql<boolean>`${exists(
    db
      .select({ id: matchGoals.id })
      .from(matchGoals)
      .innerJoin(matches, eq(matches.id, matchGoals.matchId))
      .leftJoin(matchAppearances, eq(matchAppearances.id, matchGoals.appearanceId))
      .where(
        and(
          eq(matches.season, season),
          ...(competitions === undefined ? [] : [inArray(matches.competition, [...competitions])]),
          eq(matchGoals.ours, true),
          eq(matchGoals.ownGoal, false),
          or(
            eq(matchGoals.playerId, players.id),
            eq(matchGoals.personId, players.personId),
            eq(matchAppearances.playerId, players.id),
          ),
        ),
      ),
  )}`

  return db
    .select({
      id: players.id,
      name: nameInFront(shownPlayerName()),
      personFamilyName: persons.familyName,
      personFamilyNamePrefix: persons.familyNamePrefix,
      personGivenName: persons.givenName,
      personSlug: persons.slug,
      position: sql<null | PlayerPosition>`coalesce(${players.position}, ${persons.line})`,
      scored: scored.mapWith(Boolean),
      source: players.source,
      tookPart: sql<boolean>`${tookPart()}`.mapWith(Boolean),
    })
    .from(players)
    .leftJoin(persons, eq(players.personId, persons.id))
    .where(eq(players.season, season))
}

/**
 * The staff of a season for the card Staf, without the head coaches (those are
 * `listStaffInSeason`) and without the lines the editors took away (#3049): the functions in
 * the order of `position`, and within one function the people in the order they were stored.
 */
export function listSeasonStaff(db: Database, season: string) {
  return db
    .select({
      functionId: staffFunctions.id,
      name: seasonStaff.name,
      plural: staffFunctions.plural,
      singular: staffFunctions.singular,
      source: seasonStaff.source,
    })
    .from(seasonStaff)
    .innerJoin(staffFunctions, eq(seasonStaff.functionId, staffFunctions.id))
    .where(and(eq(seasonStaff.season, season), eq(seasonStaff.removed, false)))
    .orderBy(asc(staffFunctions.position), asc(staffFunctions.id), asc(seasonStaff.id))
}

/**
 * The league table of a season, such as `2026/27`, from the first place down, with what the
 * pages show: the position, the club, the matches played, won, drawn and lost, the goals for
 * and against, the goal difference, the points, the points the club lost to a deduction (the
 * points are the ones after it), and the day the table holds for.
 */
export function listSeasonStandings(db: Database, season: string) {
  return db
    .select({
      club: standings.club,
      competition: standings.competition,
      drawn: standings.drawn,
      goalDifference: standings.goalDifference,
      goalsAgainst: standings.goalsAgainst,
      goalsFor: standings.goalsFor,
      lost: standings.lost,
      played: standings.played,
      points: standings.points,
      pointsDeducted: standings.pointsDeducted,
      position: standings.position,
      validOn: standings.validOn,
      won: standings.won,
    })
    .from(standings)
    .where(eq(standings.season, season))
    .orderBy(asc(standings.position))
}

/**
 * The players of the squad of a season, such as `2026/27`, for the list on the search page: the
 * name, the name kept for the person of the player (`personGivenName`, `personFamilyNamePrefix`
 * and `personFamilyName`, null while the importer has not read the article), the position and
 * the surname the search page looks for. The order is the shirt number, and players without one
 * last, by name. Every other column stays internal. This is the one place that decides who is
 * in the list: only the players who are in the squad now. A player
 * who left stays in the table for his goals, and is not listed.
 */
export function listSquad(db: Database, season: string) {
  return db
    .select({
      name: nameInFront(shownPlayerName()),
      personFamilyName: persons.familyName,
      personFamilyNamePrefix: persons.familyNamePrefix,
      personGivenName: persons.givenName,
      position: players.position,
      searchTerm: shownSearchTerm(),
    })
    .from(players)
    .leftJoin(persons, eq(players.personId, persons.id))
    .where(and(eq(players.season, season), eq(players.inSquad, true)))
    .orderBy(asc(sql`${players.shirtNumber} is null`), asc(players.shirtNumber), asc(shownPlayerName()))
}

/**
 * The level of the chance that the list of players is the whole squad, of every season that has
 * one, in the order of the season, for the cards on Selecties of Spelers. A season without a
 * row has no players, which the site reads as `onbekend`.
 */
export function listSquadCompleteness(db: Database) {
  return db
    .select({ level: squadCompleteness.level, season: squadCompleteness.season })
    .from(squadCompleteness)
    .orderBy(asc(squadCompleteness.season))
}

/**
 * Every Wikipedia page a squad of a season was read from, such as `2018/19`: a season can have
 * several (a table and a list of transfers, or the English page). The title, the moment it was
 * last read, in the order of the title. The `Last-Modified` of a page stays internal.
 */
export function listSquadPages(db: Database, season: string) {
  return db
    .select({ readAt: wikipediaPages.readAt, title: wikipediaPages.title })
    .from(wikipediaPages)
    .where(and(eq(wikipediaPages.season, season), eq(wikipediaPages.kind, 'squad')))
    .orderBy(asc(wikipediaPages.title))
}

/**
 * The name and the page address of each person who was in the squad of any season, for the card
 * Meeste seizoenen in de selectie. One row per person, in the order of the id.
 */
export async function listSquadPeople(db: Database) {
  return db
    .selectDistinct({
      familyName: persons.familyName,
      familyNamePrefix: persons.familyNamePrefix,
      givenName: persons.givenName,
      personId: persons.id,
      slug: persons.slug,
    })
    .from(persons)
    .innerJoin(players, eq(players.personId, persons.id))
    .where(tookPart())
    .orderBy(asc(persons.id))
}

/**
 * The ids of the persons in the squad of a season (`in_squad`), for the card "Onze schutters"
 * of the Voorbeschouwing: which scorers are with the club now. A player without a person is
 * left out.
 */
export async function listSquadPersonIds(db: Database, season: string) {
  const rows = await db
    .select({ personId: players.personId })
    .from(players)
    .where(and(eq(players.season, season), eq(players.inSquad, true), isNotNull(players.personId)))

  return rows.flatMap(({ personId }) => (personId === null ? [] : [personId]))
}

/**
 * The staff with a role in a season, such as `2024/25`, in the order their periods began: the
 * people who surely held a day of the season, so a coach whose start is only known to the year
 * is not in the season before it (see `servedInSeason`). It gives what the pages show: the
 * name, the title of the Wikipedia page (null when there is none), whether the person stood in,
 * and the dates with how exactly each is known. The seed holds some twenty rows per role, so
 * the rows of the role are read and the season is picked in code.
 */
export async function listStaffInSeason(db: Database, role: StaffRole, season: string) {
  return (await staffOfRole(db, role)).filter((member) => servedInSeason(member, season))
}

/**
 * The figures of every row of the league tables of every season, for a table that adds seasons
 * up: the season, the league, the club as the table writes it, the matches, the goals, the
 * points (after a deduction) and the points lost to a deduction. The oldest season first and
 * within a season from the top. The caller says which leagues and seasons count.
 */
export function listStandingsFigures(db: Database) {
  return db
    .select({
      club: standings.club,
      competition: standings.competition,
      drawn: standings.drawn,
      goalsAgainst: standings.goalsAgainst,
      goalsFor: standings.goalsFor,
      lost: standings.lost,
      played: standings.played,
      points: standings.points,
      pointsDeducted: standings.pointsDeducted,
      season: standings.season,
      won: standings.won,
    })
    .from(standings)
    .orderBy(asc(standings.season), asc(standings.position))
}

/**
 * The place of every club in the league table of every season, the oldest season first and
 * within a season from the top: the season, the league, the club as the table writes it and
 * the place. The page of a club reads its own place from it (the names of a club are tied to
 * it by `club_names` and `club_name_periods`, which the caller does), next to ours from
 * `listClubStandings`. A season without a table gives no rows.
 */
export function listStandingsPlaces(db: Database) {
  return db
    .select({
      club: standings.club,
      competition: standings.competition,
      position: standings.position,
      season: standings.season,
    })
    .from(standings)
    .orderBy(asc(standings.season), asc(standings.position))
}

/** The seasons that have a league table, such as `2026/27`, the oldest first. */
export async function listStandingsSeasons(db: Database) {
  const rows = await db.selectDistinct({ season: standings.season }).from(standings).orderBy(asc(standings.season))

  return rows.map((row) => row.season)
}

/**
 * The Wikipedia pages the match import read for a season, such as `2026/27`: the title of the
 * page, which kind it is, the language edition it is on and the moment it was last read, so a
 * page can credit them. The
 * order is the standings, the programme and the cup. The page of the squad is not one of them.
 * The `Last-Modified` of a page stays internal.
 */
export async function listWikipediaPages(db: Pick<Database, 'select'>, season: string) {
  const rows = await db
    .select({
      kind: wikipediaPages.kind,
      language: wikipediaPages.language,
      readAt: wikipediaPages.readAt,
      title: wikipediaPages.title,
    })
    .from(wikipediaPages)
    .where(and(eq(wikipediaPages.season, season), inArray(wikipediaPages.kind, matchPageKinds)))
    .orderBy(asc(wikipediaPages.kind), asc(wikipediaPages.title))

  // The condition leaves out the page of the squad, which the type of the column still allows.
  return rows.map((row) => ({ ...row, kind: row.kind as MatchPageKind }))
}

/**
 * Searches what the site shows for words: the titles of the news items and the podcast
 * episodes that the pages show (`isShown`, a source that is switched on, not later than
 * `until`) and the title and the intro of the published articles. Every word must occur, in any
 * order, in any case and with or without accents (the collation of the tables does that), and
 * a part of a word counts. The words are plain text and no pattern: `%`, `_` and `\` stand for
 * themselves. It gives the newest `limit` hits, newest first, however old, and how many there
 * are in all. A hit is `kind` `news`, `podcast` or `article`; an item has the link to the
 * source and its source name, an article has its slug. Pass at least one word; the page checks
 * the words before it asks.
 *
 * It is `LIKE`, without an index: the table is scanned. That is fast for the thousands of items
 * a year we keep, and it finds a word of two letters (LC, VI), which FULLTEXT does not on a
 * host with a minimum length we don't know.
 */
export async function searchPublic(
  db: Database,
  { limit, until, words }: { limit: number; until: Date; words: string[] },
) {
  const [found, written] = await Promise.all([
    db
      .select({
        durationSeconds: items.durationSeconds,
        episodeNumber: items.episodeNumber,
        kind: sources.kind,
        paywalled: items.paywalled,
        publishedAt: items.publishedAt,
        seasonNumber: items.seasonNumber,
        sourceDomain: sources.domain,
        sourceName: sql<string>`coalesce(nullif(${sources.attribution}, ''), ${sources.name})`.as('source_name'),
        title: items.title,
        total: sql<number>`count(*) over ()`.as('total'),
        url: items.url,
      })
      .from(items, withoutDateIndex)
      .innerJoin(sources, eq(items.sourceId, sources.id))
      .where(
        and(
          eq(sources.enabled, true),
          lte(items.publishedAt, until),
          isShown(until, { merge: true }),
          hasWords(words, items.title),
        ),
      )
      .orderBy(desc(items.publishedAt), desc(items.id))
      .limit(limit),
    db
      .select({
        publishedAt: articles.publishedAt,
        slug: articles.slug,
        title: articles.title,
        total: sql<number>`count(*) over ()`.as('total'),
      })
      .from(articles)
      .where(and(lte(articles.publishedAt, until), hasWords(words, articles.title, articles.intro)))
      .orderBy(desc(articles.publishedAt), desc(articles.id))
      .limit(limit),
  ])

  const hits = [
    ...found.flatMap(
      ({
        durationSeconds,
        episodeNumber,
        kind,
        paywalled,
        publishedAt,
        seasonNumber,
        sourceDomain,
        sourceName,
        title,
        url,
      }) =>
        // Like the homepage, every kind of source that is not a podcast is news.
        [
          {
            durationSeconds,
            episodeNumber,
            kind: kind === 'podcast' ? ('podcast' as const) : ('news' as const),
            paywalled,
            publishedAt,
            seasonNumber,
            sourceDomain,
            sourceName,
            title,
            url,
          },
        ],
    ),
    ...written.flatMap(({ publishedAt, slug, title }) =>
      // The condition leaves out an empty time of publication already; this tells the compiler.
      publishedAt === null ? [] : [{ kind: 'article' as const, publishedAt, slug, title }],
    ),
  ]
    .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())
    .slice(0, limit)

  return { hits, total: Number(found[0]?.total ?? 0) + Number(written[0]?.total ?? 0) }
}

/**
 * The matches of `matchesWithGoals` with their `clubId` and the name, the slug and the country
 * of that club (`clubName`, `clubSlug` and `opponentCountry`).
 */
async function matchesWithClub(db: Database, where: SQL | undefined) {
  const rows = await db
    .select({
      afterNinetyAgainst: matches.afterNinetyAgainst,
      afterNinetyFor: matches.afterNinetyFor,
      attendance: matches.attendance,
      clubId: matches.clubId,
      clubName: clubs.name,
      clubSlug: clubs.slug,
      competition: matches.competition,
      dataSource: matches.dataSource,
      dateText: matches.dateText,
      editorEntered,
      extraTime: matches.extraTime,
      goalsAgainst: matches.goalsAgainst,
      goalsFor: matches.goalsFor,
      home: matches.home,
      id: matches.id,
      kickoffAt: matches.kickoffAt,
      matchDate: matches.matchDate,
      neutral: matches.neutral,
      note: matches.note,
      opponent: matches.opponent,
      opponentCountry: clubs.country,
      penaltiesAgainst: matches.penaltiesAgainst,
      penaltiesFor: matches.penaltiesFor,
      previousSources: matches.previousSources,
      ...refereeNameColumns,
      round: matches.round,
      season: matches.season,
      stadium: stadiumOnTheDay,
      status: matches.status,
    })
    .from(matches)
    .leftJoin(clubs, eq(clubs.id, matches.clubId))
    .leftJoin(referees, eq(referees.id, matches.refereeId))
    .where(where)
    .orderBy(asc(matches.season), asc(matches.matchDate), asc(matches.kickoffAt), asc(matches.id))

  const named = await withSeasonNames(db, rows.map(withRefereeName))

  return withMissedPenalties(db, await withGoals(db, named, where), where)
}

async function matchesWithGoals(db: Database, where: SQL | undefined) {
  // The pages of a season need neither the `id` nor the club, so they stay out of what they
  // get.
  return (await matchesWithClub(db, where)).map(({ clubId, clubName, clubSlug, opponentCountry, ...match }) => {
    void clubId
    void clubName
    void clubSlug
    void opponentCountry

    return omitId(match)
  })
}

/** The match without its `id`. */
function omitId<T extends { id: number }>({ id, ...match }: T): Omit<T, 'id'> {
  void id

  return match
}

/**
 * Gives each of `rows` its `goals`, found by its `id`: the scorers of the match in the order
 * of the clock, both clubs together. `where` picks the matches the rows are of, so one query
 * reads the goals of all of them, and a match without a goal gets an empty list. A match that
 * is not played has none, whatever its record holds: its goals do not count anywhere.
 */
async function withGoals<T extends { id: number }>(db: Database, rows: T[], where: SQL | undefined) {
  const scored = await db
    .select({
      cameOnMinute: matchSubstitutions.minute,
      cameOnStoppageMinutes: matchSubstitutions.stoppageMinutes,
      matchId: matchGoals.matchId,
      minute: matchGoals.minute,
      name: nameInFront(shownGoalName()),
      ours: matchGoals.ours,
      ownGoal: matchGoals.ownGoal,
      penalty: matchGoals.penalty,
      personFamilyName: persons.familyName,
      personFamilyNamePrefix: persons.familyNamePrefix,
      personGivenName: persons.givenName,
      personId: sql<null | number>`coalesce(${matchGoals.personId}, ${players.personId})`,
      personSlug: publicSlug(),
      playerId: matchGoals.playerId,
      playerPage: matchGoals.wikipediaPage,
      stoppageMinutes: matchGoals.stoppageMinutes,
    })
    .from(matchGoals)
    .innerJoin(matches, eq(matchGoals.matchId, matches.id))
    .leftJoin(players, eq(matchGoals.playerId, players.id))
    .leftJoin(persons, eq(persons.id, sql`coalesce(${matchGoals.personId}, ${players.personId})`))
    // The substitution that brought the scorer on, known by the line-up of a record.
    .leftJoin(matchSubstitutions, eq(matchSubstitutions.appearanceInId, matchGoals.appearanceId))
    // The goals of a match that is still being played are those of its record: they are on the
    // page of the match and in no list, figure or table (#906).
    .where(and(eq(matches.status, 'played'), where))
    .orderBy(
      asc(sql`${matchGoals.minute} is null`),
      asc(matchGoals.minute),
      asc(sql`coalesce(${matchGoals.stoppageMinutes}, 0)`),
      asc(matchGoals.id),
    )

  return rows.map((match) => ({
    ...match,
    goals: scored
      .filter((goal) => goal.matchId === match.id)
      .map((goal) => ({
        // Only when the scorer came on: a starter and a match without a line-up have none.
        ...(goal.cameOnMinute === null
          ? {}
          : { cameOn: { minute: goal.cameOnMinute, stoppageMinutes: goal.cameOnStoppageMinutes } }),
        minute: goal.minute,
        ours: goal.ours,
        ownGoal: goal.ownGoal,
        penalty: goal.penalty,
        personFamilyName: goal.personFamilyName,
        personFamilyNamePrefix: goal.personFamilyNamePrefix,
        personGivenName: goal.personGivenName,
        personId: goal.personId,
        personSlug: goal.personSlug,
        // The whole name: that of his person, and without a person that of the source (#1714).
        player: goal.name,
        playerId: goal.playerId,
        playerPage: goal.playerPage,
        stoppageMinutes: goal.stoppageMinutes,
      })),
  }))
}

/**
 * Gives each of `rows` its `missedPenalties`, found by its `id`: the side (`ours`) of every
 * penalty of the match that was missed or stopped, as far as we know them. A match with a
 * record (a line-up in `match_appearances`) has those of the record, in `match_incidents`, and
 * a match without one has those that Wikipedia names, in `match_penalty_misses`. A record
 * without players of the opponent can't hold theirs, so their rows count beside it too (#2209).
 * No penalty is counted twice. A shot of a shoot-out is in neither. As with the goals, a match
 * that is not played has none, and `where` picks the matches the rows are of.
 */
async function withMissedPenalties<T extends { id: number }>(
  db: Database,
  rows: T[],
  where: SQL | undefined,
): Promise<(T & { missedPenalties?: { ours: boolean }[] })[]> {
  const played = and(eq(matches.status, 'played'), where)
  const [recorded, named] = await Promise.all([
    db
      .select({ matchId: matchIncidents.matchId, ours: matchIncidents.ours })
      .from(matchIncidents)
      .innerJoin(matches, eq(matchIncidents.matchId, matches.id))
      .where(and(inArray(matchIncidents.kind, ['strafschop-gemist', 'strafschop-gestopt']), played)),
    db
      .select({ matchId: matchPenaltyMisses.matchId, ours: matchPenaltyMisses.ours })
      .from(matchPenaltyMisses)
      .innerJoin(matches, eq(matchPenaltyMisses.matchId, matches.id))
      // Ours don't count beside a record, theirs don't beside one with players of the opponent.
      // The import takes such rows away, but only at its next run.
      .where(
        and(
          notExists(
            db
              .select({ id: matchAppearances.id })
              .from(matchAppearances)
              .where(
                and(
                  eq(matchAppearances.matchId, matches.id),
                  or(eq(matchPenaltyMisses.ours, true), eq(matchAppearances.ours, false)),
                ),
              ),
          ),
          played,
        ),
      ),
  ])
  const misses = [...recorded, ...named]

  return rows.map((match) => ({
    ...match,
    missedPenalties: misses.filter((miss) => miss.matchId === match.id).map(({ ours }) => ({ ours })),
  }))
}

/**
 * What a page shows of a headline: the headline, the link, the time, whether it is behind a
 * paywall, and the name of the source as it wants to be credited. Nothing else leaves the
 * database.
 */
const newsColumns = {
  paywalled: items.paywalled,
  publishedAt: items.publishedAt,
  sourceName: sql<string>`coalesce(nullif(${sources.attribution}, ''), ${sources.name})`.as('source_name'),
  title: items.title,
  url: items.url,
}

/**
 * Whether the editors entered something of any match (see `editorEntered`). The pages that
 * count across matches say so in the credit for as long as it is true.
 */
export async function hasEditedMatches(db: Database): Promise<boolean> {
  const [entered] = await db.select({ id: matches.id }).from(matches).where(editorEntered).limit(1)

  return entered !== undefined
}

/**
 * Whether an item is the headline that the pages of visitors show at `until` when no source is
 * chosen: the list of Berichten in the admin takes the headline, the link and the time of a
 * story from it. The query must join `sources`, and must not give `items` or `sources` another
 * name.
 */
export function isShownHeadline(until: Date) {
  return newsFilter(until)
}

/**
 * The conditions that make an item an episode to show: of a podcast that is switched on, not
 * hidden, not later than `until`, and of one of the podcasts with these slugs when some are
 * given.
 */
function episodeFilter(until: Date, slugs: readonly string[] = []) {
  return and(
    eq(sources.enabled, true),
    eq(sources.kind, 'podcast'),
    lte(items.publishedAt, until),
    isShown(),
    slugs.length === 0 ? undefined : or(...slugs.map(hasSlug)),
  )
}

/**
 * Whether the source has exactly this slug. The column ignores case and accents, which keeps
 * two slugs that differ only in those from both being in the register, but an address must name
 * one source only, so this compares byte for byte.
 */
function hasSlug(slug: string) {
  return sql`${sources.slug} = ${slug} collate utf8mb4_bin`
}

/**
 * The condition that every word occurs in the column (or, with more columns, in one of them).
 * The words are text and no pattern, so `%`, `_` and the escape character `|` itself get an
 * escape character in front. `escape '|'` also makes `\` an ordinary character, which MariaDB
 * would read as the escape character otherwise.
 */
function hasWords(words: string[], ...columns: [AnyMySqlColumn, ...AnyMySqlColumn[]]) {
  return and(
    ...words.map((word) => {
      const pattern = `%${word.replaceAll(/[%_|]/gu, '|$&')}%`

      return or(...columns.map((column) => sql`${column} like ${pattern} escape '|'`))
    }),
  )
}

/**
 * The condition that makes an item one to show to a visitor: no editor hid it, and the
 * importer found it `relevant` (see `items.relevance`) or an editor put it on the site
 * (`approved_at`, which the importer never changes). Hiding wins over approving. Every query
 * that puts items on a page includes it. The admin's list is the one that doesn't, so an
 * editor finds every item.
 *
 * An item with a `thread_key` is a version of a story that its source put in the feed again
 * under a new headline, such as a live blog. Only the newest version of the story is shown (the
 * newest `published_at`, and the highest `id` among versions of the same time), and the story
 * counts as relevant when any of its versions is: the headline of the last version may say
 * "the final whistle" and nothing about the club. A version an editor hid is not a version:
 * the one before it is shown, and no version is left when all are hidden. Versions of one key
 * at two sources are two stories, unless `merge` is set (see below). At the papers of
 * Mediahuis the key is the headline and the day, so a paper that puts one headline in its feed
 * twice on one day counts as two versions. Pass `until` to leave out the versions that are
 * later than that, as the query itself does for the item.
 *
 * With `merge` the query must join `sources`, and the sources of one publisher (`publisher`)
 * that have a story under the same key are one story: see `isShownOnce`. Without it, a list
 * shows everything a source itself has, which is what the filter per source needs.
 */
function isShown(until?: Date, { merge = false }: { merge?: boolean } = {}) {
  const sibling = alias(items, 'sibling')
  const sameStory = sql`${sibling.sourceId} = ${items.sourceId} and ${sibling.threadKey} = ${items.threadKey} and ${sibling.hiddenAt} is null${
    until === undefined ? sql`` : sql` and ${lte(sibling.publishedAt, until)}`
  }`

  const ofItsSource = and(
    isNull(items.hiddenAt),
    or(
      and(isNull(items.threadKey), or(eq(items.relevance, 'relevant'), isNotNull(items.approvedAt))),
      and(
        isNotNull(items.threadKey),
        sql`not exists (select 1 from items sibling ${aliasWithoutDateIndex} where ${sameStory} and (${sibling.publishedAt} > ${items.publishedAt} or (${sibling.publishedAt} = ${items.publishedAt} and ${sibling.id} > ${items.id})))`,
        sql`exists (select 1 from items sibling ${aliasWithoutDateIndex} where ${sameStory} and (${sibling.relevance} = 'relevant' or ${sibling.approvedAt} is not null))`,
      ),
    ),
  )

  return merge
    ? or(and(or(isNull(sources.publisher), isNull(items.threadKey)), ofItsSource), isShownOnce(until))
    : ofItsSource
}

/**
 * Whether an item of a source with a `publisher` and a `thread_key` is the one to show of its
 * story, when the lists show a story of one publisher once. The story is every item of the
 * sources that are switched on, no podcast and have this publisher, under this key. It is
 * relevant when one of the items that no editor hid is, whatever the source. Each source
 * puts forward its newest item that no editor hid. Of those, the one of a regional source
 * goes first, then the one of a source that is not `local`, then the one of a `local` source
 * that does not follow the story, and among equals the one that was published first, and then
 * the lowest `id`. A source is regional for a story when it is `local` and a headline of the
 * story, at any source of the publisher, names a club that the source follows (`source_clubs`,
 * and `item_clubs` for the clubs of a headline). So a story about another club is shown from
 * the other source. A `local` source that follows `everyStory` is regional for every story,
 * whatever its headline names. The others are not shown. An editor who hid
 * the item of the winner, or a winner that was never in the feed, leaves the item of another
 * source to be shown.
 */
function isShownOnce(until?: Date) {
  const other = alias(items, 'other')
  const otherSource = alias(sources, 'other_source')
  const later = alias(items, 'later')
  const named = alias(items, 'of_story')
  const dated = (item: { publishedAt: AnyMySqlColumn }) =>
    until === undefined ? sql`` : sql` and ${lte(item.publishedAt, until)}`
  // The newest item of its source that no editor hid: no item of the same key that is not
  // hidden is later (or of the same time and a higher id).
  const newestOf = (item: Record<'id' | 'publishedAt' | 'sourceId' | 'threadKey', AnyMySqlColumn>) =>
    sql`not exists (select 1 from items later ${aliasWithoutDateIndex} where ${later.sourceId} = ${item.sourceId} and ${later.threadKey} = ${item.threadKey} and ${later.hiddenAt} is null${dated(later)} and (${later.publishedAt} > ${item.publishedAt} or (${later.publishedAt} = ${item.publishedAt} and ${later.id} > ${item.id})))`
  const ofStory = sql`${otherSource.id} = ${other.sourceId} and ${otherSource.publisher} = ${sources.publisher} and ${otherSource.enabled} = true and ${otherSource.kind} <> 'podcast' and ${other.threadKey} = ${items.threadKey} and ${other.hiddenAt} is null${dated(other)}`
  // 2 when the source is regional for this story (local, and a headline names a club it
  // follows), 1 when it is not local, and 0 when it is local but the story is about another
  // club.
  const regional = (source: Record<'id' | 'local' | 'publisher', AnyMySqlColumn>) =>
    sql`(case when ${source.local} = false then 1 when exists (select 1 from source_clubs followed where followed.source_id = ${source.id} and followed.club = ${everyStory}) or exists (select 1 from source_clubs followed, sources of_publisher, items of_story ${aliasWithoutDateIndex}, item_clubs named where followed.source_id = ${source.id} and of_publisher.publisher = ${source.publisher} and of_publisher.enabled = true and of_publisher.kind <> 'podcast' and of_story.source_id = of_publisher.id and of_story.thread_key = ${items.threadKey} and of_story.hidden_at is null${dated(named)} and named.item_id = of_story.id and named.club = followed.club) then 2 else 0 end)`
  const beats = sql`(${regional(otherSource)} > ${regional(sources)} or (${regional(otherSource)} = ${regional(sources)} and (${other.publishedAt} < ${items.publishedAt} or (${other.publishedAt} = ${items.publishedAt} and ${other.id} < ${items.id}))))`

  return and(
    isNotNull(sources.publisher),
    isNotNull(items.threadKey),
    isNull(items.hiddenAt),
    newestOf(items),
    sql`exists (select 1 from items other ${aliasWithoutDateIndex}, sources other_source where ${ofStory} and (${other.relevance} = 'relevant' or ${other.approvedAt} is not null))`,
    sql`not exists (select 1 from items other ${aliasWithoutDateIndex}, sources other_source where ${ofStory} and ${other.sourceId} <> ${items.sourceId} and ${newestOf(other)} and ${beats})`,
  )
}

/**
 * The conditions that make an item a headline to show: of a source that is switched on and is
 * no podcast, shown (see `isShown`), not later than `until`, and of one of the sources with
 * these slugs when some are given. Without slugs a story that sources of one publisher have
 * all is shown once (see `isShownOnce`); with slugs the list has all that those sources have.
 */
function newsFilter(until: Date, slugs: readonly string[] = []) {
  return and(
    eq(sources.enabled, true),
    ne(sources.kind, 'podcast'),
    lte(items.publishedAt, until),
    // A story of two sources of one publisher is shown once, unless the visitor chose sources.
    isShown(until, { merge: slugs.length === 0 }),
    slugs.length === 0 ? undefined : or(...slugs.map(hasSlug)),
  )
}

function staffOfRole(db: Database, role: StaffRole) {
  return db
    .select({
      endDate: staff.endDate,
      endPrecision: staff.endPrecision,
      interim: staff.interim,
      name: staff.name,
      startDate: staff.startDate,
      startPrecision: staff.startPrecision,
      wikipediaPage: staff.wikipediaPage,
    })
    .from(staff)
    .where(eq(staff.role, role))
    .orderBy(asc(staff.startDate), asc(staff.id))
}
