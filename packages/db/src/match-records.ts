import type { MatchRecord as RecordForRules, RecordMatch } from '@fansite/shared/match-record'

import { cardsCounted, minutesPlayed, playedMatch } from '@fansite/shared/match-record'
import { and, asc, desc, eq, getTableColumns, inArray, isNull, ne, or, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/mysql-core'

import type { Database } from './client.ts'
import type {
  Competition,
  Match,
  MatchAppearance,
  MatchCard,
  MatchGoal,
  MatchIncident,
  MatchRecord,
  MatchRecordStatus,
  MatchShootoutKick,
  MatchSubstitution,
  PlayerPosition,
  StatsCompetition,
} from './schema.ts'

import { clubColourOf } from './club-colours.ts'
import { withSeasonNames } from './club-name-periods.ts'
import { countsForPlayers } from './counted-records.ts'
import { editorEntered } from './editor-entered.ts'
import { hasPlayer } from './person-slugs.ts'
import { refereeNameColumns, withRefereeName } from './referees.ts'
import {
  clubs,
  matchAppearances,
  matchCards,
  matches,
  matchGoals,
  matchIncidents,
  matchRecords,
  matchShootoutKicks,
  matchSubstitutions,
  persons,
  players,
  playerSeasonStats,
  recordPlacesUnknown,
  referees,
  statsCompetitions,
} from './schema.ts'
import { utcToAmsterdam } from './season.ts'
import { shownAppearanceName, shownGoalName, shownPlayerName, shownSearchTerm } from './shown-name.ts'
import { readExtraAssists } from './source-assists.ts'
import { publicSlug, tookPart } from './took-part.ts'

// What the pages read of the match records (see `match_records` in schema.ts). Writing a record
// is the work of the admin, and the rules that say whether a record is right are in
// `@fansite/shared/match-record`.

/** A match in which a player of ours gave an assist. */
export type AssistMatch = {
  competition: Competition
  /** Every goal of the match, as in `SubstituteMatch`. `assisted` marks his assists. */
  goals: {
    assisted: boolean
    minute: null | number
    ours: boolean
    penalty: boolean
    stoppageMinutes: null | number
  }[]
  round: string
  /** His assists of the match of which we don't know the goal (`readExtraAssists`, #2840). */
  unplaced?: number
}

/** A played match of a season with our line-up, as `readSeasonLineUps` reads it. */
export type LineUpMatch = {
  competition: Competition
  /** Our formation in its record, such as `4-2-3-1`; null without a record or a formation. */
  formation: null | string
  id: number
  /** Whether the order of the players says nothing about where they stood. */
  placesUnknown: boolean
  /** Our starters in the order of the record; empty without a record. */
  players: LineUpPlayer[]
  /** Where the record comes from (`match_records.source`), or null. */
  source: null | string
}

/** One of our starters in a line-up. */
export type LineUpPlayer = {
  /** The id of his row in the record, the key of `SeasonLineUps.names`. */
  id: number
  /** The name we show for him (`shownAppearanceName`). */
  name: string
  /** His row in `players` of the season, or null when he has none. */
  playerId: null | number
}

/**
 * What a player did in the matches whose record counts (`countsForPlayers`). `matches` is the
 * number of matches he played (in the line-up or from the bench), `starts` the line-ups,
 * `substitutions` the times he came on, `substitutedOff` the times he went off for another
 * player (not a red card), `wholeMatches` the line-ups in which he was not taken off and not
 * sent off (a red or yellow-red card), as in `wholeMatches` of `playerSeasonsOf` and with extra
 * time counting as part of the match, `minutes` the minutes from `minutesPlayed` of the matches
 * in which we know them, and `goals`
 * the goals he scored without own goals, `penalties` those of them that were penalties (#2299),
 * `goalsWithoutAssist` those of the others at which the editors chose "Geen assist" (#2300),
 * and `assists` are the goals he gave. `cleanSheets` are the line-ups in which he was not taken
 * off and not sent off and we conceded no goal, extra time included and a penalty shoot-out not
 * (#1894): it is for the goalkeepers, so the pages read it only for a player whose `personLine`
 * is `doelman`. A record that does not count (`countsForPlayers`) counts for nobody. A player
 * of ours who was on the bench and did not come on has an entry with zeros, so he does not
 * disappear from a list of all the players of the records. `substituteMatches` are the matches
 * of the `substituteGoals` (#2098), in no particular order: their goals by the player add up to
 * that number. `assistMatches` are those of the `assists` (#2722), in the same way. The
 * `assists` also have those of which we don't know the goal (`readExtraAssists`, #2840).
 * `unknownMinutes` are the matches that add nothing to `minutes`, since a substitution or a
 * red card of the player has no minute, and `goalsInUnknownMinutes` the goals the player scored
 * in them, which minutes per goal leaves out.
 */
export type PlayerRecordStats = {
  assistMatches: AssistMatch[]
  assists: number
  cleanSheets: number
  goals: number
  goalsInUnknownMinutes: number
  goalsWithoutAssist: number
  matches: number
  minutes: number
  name: string
  penalties: number
  /** The name of the person as the importer kept it, in parts (see `persons`). */
  personFamilyName: null | string
  personFamilyNamePrefix: null | string
  personGivenName: null | string
  /** The line of the person (`persons.line`), such as `doelman`: null while it isn't known. */
  personLine: null | PlayerPosition
  /** The address name of the person (`persons.slug`): null while he has no page. */
  personSlug: null | string
  playerId: number
  redCards: number
  starts: number
  substitutedOff: number
  /** The goals he scored without own goals after coming on from the bench. */
  substituteGoals: number
  substituteMatches: SubstituteMatch[]
  substitutions: number
  unknownMinutes: number[]
  wholeMatches: number
  yellowCards: number
}

/** A line of a lineup or a bench, with the name we show for it (`shownAppearanceName`). */
export type RecordAppearance = MatchAppearance & { name: string }

/**
 * A match with a record that is `klaar` or `bezig`, for the page of the match and the links to
 * it. The match was played, or it is still being played (see `mayHaveRecord`):
 * the match with the name its opponent had that day, the `slug` of the opponent, the record,
 * the names of our players by the id of their row in the record, and those of the persons of
 * the opponent's players in the same way. Whether the record is right is for the caller to
 * check with `checkMatchRecord`.
 */
export type RecordedMatch = {
  clubSlug: string
  match: CreditedMatch
  names: Map<number, RecordedPlayerName>
  /** The colour of the opponent as `#rrggbb` (`clubColourOf`), or null for none. */
  opponentColour: null | string
  /** The persons the opponent's players are linked to (#1544), whose names may be empty. */
  opponentPersons: Map<number, RecordedPersonName>
  /**
   * The address names of the scorers of goals without a line-up row (#1934) who have a page as
   * a player of ours, by the id of the goal.
   */
  scorerSlugs: Map<number, string>
  stored: StoredMatchRecord
}

/** Another person of ours with the same surname as a recorded player. */
export type RecordedNamesake = { givenName: null | string; seasons: string[] }

/** The person of an opponent's player: the parts of the name as the importer kept them. */
export type RecordedPersonName = {
  familyName: null | string
  familyNamePrefix: null | string
  givenName: null | string
  /**
   * The address name of the person (`persons.slug`), for a link to their page: null without a
   * page, as for someone who never was a player of ours (`hasPlayer`).
   */
  slug: null | string
}

/**
 * The name of one of our players as the importer kept it, for the players of a record: the
 * parts of the name of his person, and the search term of his row in `players` (the surname the
 * search page looks for) when the person has no name yet. Both are null for a player of the
 * opponent, and for one who is no longer in `players`.
 */
export type RecordedPlayerName = {
  familyName: null | string
  familyNamePrefix: null | string
  givenName: null | string
  /**
   * The other persons of ours with the same surname (the prefix counts), each with the given
   * name and the seasons they have in `players`, and the seasons of this person. The page tells
   * two of them apart by an initial when their seasons are at most one apart. Empty for a
   * player without a person or a surname.
   */
  namesakes: RecordedNamesake[]
  searchTerm: null | string
  /** The seasons this person has in `players`, such as `2004/05`. */
  seasons: string[]
  /** The address name of the person (`persons.slug`): null while he has no page. */
  slug: null | string
}

/** A goal of a match, with the name we show for it (`shownGoalName`). */
export type RecordGoal = MatchGoal & { name: string }

/** A player whose goals in a competition differ between the records and the squad table. */
export type RecordGoalDifference = {
  competition: StatsCompetition
  fromRecords: number
  fromWikipedia: number
  name: string
  playerId: number
}

/**
 * Where a match with a record stands: `live` while it is being played (it is still `scheduled`
 * and the kick-off is past), `upcoming` for a match that has a record before its kick-off, and
 * nothing for a match that was played. See `phaseOf`.
 */
export type RecordPhase = 'live' | 'upcoming'

/** A match that is still `scheduled` and has no record: the page of its Voorbeschouwing. */
export type ScheduledMatch = { clubSlug: string; match: CreditedMatch }

/** The played matches of a season with our line-ups, and the names of the players in them. */
export type SeasonLineUps = {
  matches: LineUpMatch[]
  names: Map<number, RecordedPlayerName>
}

/**
 * A match of a season with the status of its record: `null` for a match without a record.
 */
export type SeasonMatchRecord = Pick<
  Match,
  | 'competition'
  | 'extraTime'
  | 'goalsAgainst'
  | 'goalsFor'
  | 'home'
  | 'id'
  | 'kickoffAt'
  | 'matchDate'
  | 'opponent'
  | 'round'
  | 'status'
> & {
  /** Whether it counts for the figures of our players (`countsForPlayers`). */
  counted: boolean
  recordSource: null | string
  recordStatus: MatchRecordStatus | null
}

/**
 * A record as it is stored: the record itself, the players, and the events in the order of the
 * clock, and for the same minute the order of `id`. `goals` are the goals of the match, with
 * the players of the record they point to. `shootout` holds the kicks of the penalty shoot-out
 * in the order of the rounds, our kick before the kick of the opponent in the same round; it is
 * empty for a match without kicks. A kick points to its player like a card does, and `names`
 * of a `RecordedMatch` has the name of our players.
 */
export type StoredMatchRecord = {
  appearances: RecordAppearance[]
  cards: MatchCard[]
  goals: RecordGoal[]
  incidents: MatchIncident[]
  record: MatchRecord
  shootout: MatchShootoutKick[]
  substitutions: MatchSubstitution[]
}

/** A match in which a player of ours scored after coming on from the bench. */
export type SubstituteMatch = {
  /** When he came on, or null when the record has no substitution for him. */
  cameOn: null | { minute: null | number; stoppageMinutes: null | number }
  competition: Competition
  /**
   * Every goal of the match, of both clubs, in the order of the clock, with the goals without
   * a minute last: the score after a goal needs them all. `scored` marks those of the player,
   * without own goals.
   */
  goals: {
    minute: null | number
    ours: boolean
    penalty: boolean
    scored: boolean
    stoppageMinutes: null | number
  }[]
  round: string
}

type FamilyMember = { familyName: string; familyNamePrefix: null | string; givenName: null | string; seasons: string[] }

/** What the reading functions read through. */
type RecordDatabase = Pick<Database, 'select'>

/** The lines of lineups and benches, each with the name we show. */
export const selectRecordAppearances = (db: RecordDatabase) =>
  db.select({ ...getTableColumns(matchAppearances), name: shownAppearanceName() }).from(matchAppearances)

/** The goals, each with the name we show. */
export const selectRecordGoals = (db: RecordDatabase) =>
  db.select({ ...getTableColumns(matchGoals), name: shownGoalName() }).from(matchGoals)

/** A match as `matches` has it, with whether our editors entered something of it. */
export type CreditedMatch = Match & { editorEntered?: boolean }

/** A played match in which a person began for us, with what tells where. */
export type PlayerStart = {
  /** His index in our starters, in the order of the record, as in `LineUpMatch.players`. */
  at: number
  /** Our formation in the record, such as `4-2-3-1`; null without one. */
  formation: null | string
  /** Whether the order of the players says nothing about where they stood. */
  placesUnknown: boolean
  /** How many starters of ours the record has. */
  starters: number
}

/** A goal of a match without a record, with the person of its scorer when we know him. */
export type ResultGoal = {
  familyName: null | string
  familyNamePrefix: null | string
  givenName: null | string
  minute: null | number
  ours: boolean
  ownGoal: boolean
  penalty: boolean
  slug: null | string
  sourceName: string
  stoppageMinutes: null | number
}

/**
 * The played match of a season on a day against a club (by its `slug`), when it has a record,
 * whatever its status: the match of the address `/wedstrijden/<seizoen>/<datum>-<club>`. A
 * match that is still being played (`scheduled`) has a page too. The status is in
 * `stored.record.status`, and the caller decides what a record that is `bezig` shows.
 */
export async function findRecordedMatch(
  db: RecordDatabase,
  { clubSlug, matchDate, season }: { clubSlug: string; matchDate: string; season: string },
): Promise<RecordedMatch | undefined> {
  const [found] = await recordedMatchesOf(
    db,
    and(eq(matches.season, season), eq(matches.matchDate, matchDate), eq(clubs.slug, clubSlug)),
  )

  return found
}

/**
 * The players whose goals in a competition of the season, counted from the match records,
 * differ from those in the squad table of Wikipedia (`player_season_stats`). It compares a
 * competition only when it can be compared: every played match of it has a record that is
 * `klaar`, and the squad table has numbers for it. With a record missing, the records have
 * fewer goals by themselves, which is no news. A player the table does not have counts as 0
 * goals there.
 */
export async function findRecordGoalDifferences(db: RecordDatabase, season: string): Promise<RecordGoalDifference[]> {
  const differences: RecordGoalDifference[] = []

  for (const competition of statsCompetitions) {
    const played = await db
      .select({ recordStatus: matchRecords.status })
      .from(matches)
      .leftJoin(matchRecords, eq(matchRecords.matchId, matches.id))
      .where(and(eq(matches.season, season), eq(matches.competition, competition), eq(matches.status, 'played')))

    if (played.length === 0 || played.some((match) => match.recordStatus !== 'klaar')) {
      continue
    }

    const table = await db
      .select({ goals: playerSeasonStats.goals, name: shownPlayerName(), playerId: playerSeasonStats.playerId })
      .from(playerSeasonStats)
      .innerJoin(players, eq(playerSeasonStats.playerId, players.id))
      .where(and(eq(playerSeasonStats.season, season), eq(playerSeasonStats.competition, competition)))

    if (table.length === 0) {
      continue
    }

    const fromRecords = new Map(
      (await readPlayerRecordStats(db, season, competition)).map((stats) => [stats.playerId, stats]),
    )
    const tabled = new Set(table.map((row) => row.playerId))
    const rows = [
      ...table.map((row) => ({ fromWikipedia: row.goals, name: row.name, playerId: row.playerId })),
      ...[...fromRecords.values()]
        .filter((stats) => !tabled.has(stats.playerId))
        .map((stats) => ({ fromWikipedia: 0, name: stats.name, playerId: stats.playerId })),
    ]

    for (const row of rows) {
      const goals = fromRecords.get(row.playerId)?.goals ?? 0

      if (goals !== row.fromWikipedia) {
        differences.push({ ...row, competition, fromRecords: goals })
      }
    }
  }

  return differences.toSorted(
    (a, b) => a.name.localeCompare(b.name, 'nl') || a.competition.localeCompare(b.competition),
  )
}

/**
 * Whether a player of ours kept a clean sheet in a match (#1894): he was in the line-up, was
 * not taken off and not sent off, and we conceded no goal (`goals_against` of the match, so
 * extra time counts and a penalty shoot-out does not). A player taken off in the last minute
 * loses it too, as the record says he went off. It is the one place of the rule.
 */
export function keptCleanSheet(player: {
  goalsAgainst: null | number
  sentOff: boolean
  starter: boolean
  wentOff: boolean
}): boolean {
  return player.starter && !player.wentOff && !player.sentOff && player.goalsAgainst === 0
}

/**
 * The played matches of a season with a record, from the first to the last, whatever the
 * status of the record: `bezig` or `klaar`. The caller checks the rules and decides what a
 * record that is not `klaar` shows. A match without a record is not in it.
 */
export function listRecordedMatches(db: RecordDatabase, season: string): Promise<RecordedMatch[]> {
  return recordedMatchesOf(db, eq(matches.season, season))
}

/** The goals of a match, in the order they were stored, which is that of the clock. */
export function listResultGoals(db: RecordDatabase, matchId: number): Promise<ResultGoal[]> {
  return db
    .select({
      familyName: persons.familyName,
      familyNamePrefix: persons.familyNamePrefix,
      givenName: persons.givenName,
      minute: matchGoals.minute,
      ours: matchGoals.ours,
      ownGoal: matchGoals.ownGoal,
      penalty: matchGoals.penalty,
      slug: sql<null | string>`case when ${hasPlayer()} then ${persons.slug} end`,
      sourceName: matchGoals.sourceName,
      stoppageMinutes: matchGoals.stoppageMinutes,
    })
    .from(matchGoals)
    .leftJoin(persons, eq(persons.id, matchGoals.personId))
    .where(eq(matchGoals.matchId, matchId))
    .orderBy(asc(matchGoals.id))
}

/**
 * The matches of a season that are still `scheduled`, have no record and have a club, from the
 * first to the last. They have the page of the Voorbeschouwing until there is result data (a
 * record, or another status), whether or not they have begun. A match without a club has no
 * address, so it is not in it.
 */
export async function listScheduledMatches(db: RecordDatabase, season: string): Promise<ScheduledMatch[]> {
  const rows = await db
    .select({ clubSlug: clubs.slug, match: creditedMatchColumns, ...refereeNameColumns })
    .from(matches)
    .innerJoin(clubs, eq(clubs.id, matches.clubId))
    .leftJoin(referees, eq(referees.id, matches.refereeId))
    .leftJoin(matchRecords, eq(matchRecords.matchId, matches.id))
    .where(and(eq(matches.season, season), eq(matches.status, 'scheduled'), isNull(matchRecords.matchId)))
    .orderBy(asc(matches.matchDate), asc(matches.kickoffAt), asc(matches.id))
  const named = await withSeasonNames(
    db,
    rows.map((row) => ({ ...withShownReferee(row), clubSlug: row.clubSlug })),
  )

  return named.map(({ clubSlug, ...match }) => ({ clubSlug, match }))
}

/**
 * The matches of a season, from the first to the last, each with the status of its record:
 * `bezig`, `klaar`, or `null` when it has none. A match on the same day keeps the order of the
 * kick-off, and then of `id`.
 */
export async function listSeasonRecords(db: RecordDatabase, season: string): Promise<SeasonMatchRecord[]> {
  return db
    .select({
      competition: matches.competition,
      counted: sql<boolean>`${countsForPlayers()}`.mapWith(Boolean),
      extraTime: matches.extraTime,
      goalsAgainst: matches.goalsAgainst,
      goalsFor: matches.goalsFor,
      home: matches.home,
      id: matches.id,
      kickoffAt: matches.kickoffAt,
      matchDate: matches.matchDate,
      opponent: matches.opponent,
      recordSource: matchRecords.source,
      recordStatus: matchRecords.status,
      round: matches.round,
      status: matches.status,
    })
    .from(matches)
    .leftJoin(matchRecords, eq(matchRecords.matchId, matches.id))
    .where(eq(matches.season, season))
    .orderBy(asc(matches.matchDate), asc(matches.kickoffAt), asc(matches.id))
}

/**
 * The matches of a season that have no record and have a page of their own, from the first to
 * the last: those without a result (`result_unknown`, #1622) and every played match without a
 * record (#2744). A match without a club has no address, so it is not in it.
 */
export async function listUnrecordedMatches(db: RecordDatabase, season: string): Promise<ScheduledMatch[]> {
  const rows = await db
    .select({ clubSlug: clubs.slug, match: creditedMatchColumns, ...refereeNameColumns })
    .from(matches)
    .innerJoin(clubs, eq(clubs.id, matches.clubId))
    .leftJoin(referees, eq(referees.id, matches.refereeId))
    .leftJoin(matchRecords, eq(matchRecords.matchId, matches.id))
    .where(
      and(
        eq(matches.season, season),
        or(eq(matches.status, 'result_unknown'), and(eq(matches.status, 'played'), isNull(matchRecords.matchId))),
      ),
    )
    .orderBy(asc(matches.matchDate), asc(matches.kickoffAt), asc(matches.id))
  const named = await withSeasonNames(
    db,
    rows.map((row) => ({ ...withShownReferee(row), clubSlug: row.clubSlug })),
  )

  return named.map(({ clubSlug, ...match }) => ({ clubSlug, match }))
}

/** The match in the shape the rules read. */
export function matchForRules(
  match: Pick<
    Match,
    'extraTime' | 'goalsAgainst' | 'goalsFor' | 'home' | 'penaltiesAgainst' | 'penaltiesFor' | 'status'
  >,
): RecordMatch {
  return {
    extraTime: match.extraTime,
    goalsAgainst: match.goalsAgainst,
    goalsFor: match.goalsFor,
    home: match.home,
    penaltiesAgainst: match.penaltiesAgainst,
    penaltiesFor: match.penaltiesFor,
    status: match.status,
  }
}

/**
 * Whether a match can have a record at `now`: it was played, or it is still `scheduled` and its
 * day (in Dutch time) has come, so it is being played or its kick-off is near. A match of a
 * later day, a postponed one and a cancelled one can not. While the match is `scheduled` its
 * record is `bezig` and gives the page its score (see `phaseOf`).
 */
export function mayHaveRecord(match: Pick<Match, 'matchDate' | 'status'>, now: Date): boolean {
  return match.status === 'played' || (match.status === 'scheduled' && match.matchDate <= utcToAmsterdam(now).day)
}

/**
 * Where a match with a record stands at `now`. A match that was played has no phase. One that
 * is still `scheduled` is `live` from its kick-off, and without a known kick-off from its day
 * (in Dutch time); before that it is `upcoming`, and the page shows the kick-off and line-up.
 */
export function phaseOf(match: Pick<Match, 'kickoffAt' | 'matchDate' | 'status'>, now: Date): RecordPhase | undefined {
  if (match.status !== 'scheduled') {
    return undefined
  }

  const begun = match.kickoffAt === null ? match.matchDate <= utcToAmsterdam(now).day : match.kickoffAt <= now

  return begun ? 'live' : 'upcoming'
}

/**
 * The record of a match, or `undefined` when it has none. Whatever its status: a page decides
 * for itself whether it shows a record that is still `bezig`.
 */
export async function readMatchRecord(db: RecordDatabase, matchId: number): Promise<StoredMatchRecord | undefined> {
  const [record] = await db.select().from(matchRecords).where(eq(matchRecords.matchId, matchId))

  if (record === undefined) {
    return undefined
  }

  // Our team first, then the opponent, each in the order of its line-up (#1937).
  const [appearances, substitutions, cards, incidents, goals, shootout] = await Promise.all([
    selectRecordAppearances(db)
      .where(eq(matchAppearances.matchId, matchId))
      .orderBy(desc(matchAppearances.ours), asc(matchAppearances.place), asc(matchAppearances.id)),
    db.select().from(matchSubstitutions).where(eq(matchSubstitutions.matchId, matchId)),
    db.select().from(matchCards).where(eq(matchCards.matchId, matchId)),
    db.select().from(matchIncidents).where(eq(matchIncidents.matchId, matchId)),
    selectRecordGoals(db).where(eq(matchGoals.matchId, matchId)),
    db.select().from(matchShootoutKicks).where(eq(matchShootoutKicks.matchId, matchId)),
  ])

  return {
    appearances,
    cards: cards.toSorted(onTheClock),
    goals: goals.toSorted(onTheClock),
    incidents: incidents.toSorted(onTheClock),
    record,
    shootout: shootout.toSorted(byRound),
    substitutions: substitutions.toSorted(onTheClock),
  }
}

/**
 * The numbers of the players of ours in the records of a season, one entry for each player who
 * played, by name. A record counts by `countsForPlayers`, finished or not. With `competition`
 * (one, or a list) only the matches of those competitions count. A player who is no longer in
 * `players` has no entry, since his rows no longer point to him.
 */
export async function readPlayerRecordStats(
  db: RecordDatabase,
  season: string,
  competition?: Competition | readonly Competition[],
): Promise<PlayerRecordStats[]> {
  const counted = await db
    .select({
      competition: matches.competition,
      extraTime: matches.extraTime,
      goalsAgainst: matches.goalsAgainst,
      id: matches.id,
      round: matches.round,
    })
    .from(matches)
    .where(
      and(
        eq(matches.season, season),
        countsForPlayers(),
        ...(competition === undefined
          ? []
          : [
              inArray(
                matches.competition,
                Array.isArray(competition) ? [...competition] : [competition as Competition],
              ),
            ]),
      ),
    )

  if (counted.length === 0) {
    return []
  }

  const ids = counted.map((match) => match.id)
  const [appearances, substitutions, cards, goals, extra] = await Promise.all([
    selectRecordAppearances(db).where(inArray(matchAppearances.matchId, ids)),
    db.select().from(matchSubstitutions).where(inArray(matchSubstitutions.matchId, ids)),
    db.select().from(matchCards).where(inArray(matchCards.matchId, ids)),
    selectRecordGoals(db).where(inArray(matchGoals.matchId, ids)),
    readExtraAssists(db, inArray(matches.id, ids)),
  ])
  const stats = new Map<number, PlayerRecordStats>()

  for (const match of counted) {
    const ofMatch = <T extends { matchId: number }>(rows: T[]) => rows.filter((row) => row.matchId === match.id)
    const players = ofMatch(appearances)
    const record: RecordForRules = {
      appearances: players.map((player) => ({
        captain: player.captain,
        id: player.id,
        name: player.name,
        ours: player.ours,
        shirtNumber: player.shirtNumber,
        starter: player.starter,
      })),
      cards: ofMatch(cards).map((card) => ({
        appearanceId: card.appearanceId,
        kind: card.kind,
        minute: card.minute,
        stoppageMinutes: card.stoppageMinutes,
      })),
      goals: [],
      incidents: [],
      opponentComplete: false,
      status: 'klaar',
      substitutions: ofMatch(substitutions).map((substitution) => ({
        inId: substitution.appearanceInId,
        minute: substitution.minute,
        outId: substitution.appearanceOutId,
        stoppageMinutes: substitution.stoppageMinutes,
      })),
    }
    const entry = (appearance: RecordAppearance) => {
      if (appearance.playerId === null) {
        return undefined
      }

      let found = stats.get(appearance.playerId)

      if (found === undefined) {
        found = {
          assistMatches: [],
          assists: 0,
          cleanSheets: 0,
          goals: 0,
          goalsInUnknownMinutes: 0,
          goalsWithoutAssist: 0,
          matches: 0,
          minutes: 0,
          name: appearance.name,
          penalties: 0,
          personFamilyName: null,
          personFamilyNamePrefix: null,
          personGivenName: null,
          personLine: null,
          personSlug: null,
          playerId: appearance.playerId,
          redCards: 0,
          starts: 0,
          substitutedOff: 0,
          substituteGoals: 0,
          substituteMatches: [],
          substitutions: 0,
          unknownMinutes: [],
          wholeMatches: 0,
          yellowCards: 0,
        }
        stats.set(appearance.playerId, found)
      }

      return found
    }
    const byAppearance = new Map(players.map((player) => [player.id, player]))

    for (const player of players) {
      const found = player.ours ? entry(player) : undefined

      // Somebody who stayed on the bench has his entry and no match.
      if (found === undefined || !playedMatch(record, player.id)) {
        continue
      }

      found.matches++

      const minutes = minutesPlayed(record, match, player.id)

      if (minutes === undefined) {
        found.unknownMinutes.push(match.id)
      } else {
        found.minutes += minutes
      }

      const wentOff = record.substitutions.some((substitution) => substitution.outId === player.id)
      const sentOff = record.cards.some(
        (card) => card.appearanceId === player.id && (card.kind === 'rood' || card.kind === 'geel-rood'),
      )

      if (player.starter) {
        found.starts++

        if (!wentOff && !sentOff) {
          found.wholeMatches++
        }
      } else {
        found.substitutions++
      }

      if (wentOff) {
        found.substitutedOff++
      }

      if (keptCleanSheet({ goalsAgainst: match.goalsAgainst, sentOff, starter: player.starter, wentOff })) {
        found.cleanSheets++
      }
    }

    const booked = ofMatch(cards)

    for (const appearanceId of new Set(booked.map((card) => card.appearanceId))) {
      const player = byAppearance.get(appearanceId)
      const found = player?.ours ? entry(player) : undefined

      if (found !== undefined) {
        const { red, yellow } = cardsCounted(
          booked.filter((card) => card.appearanceId === appearanceId).map((card) => card.kind),
        )

        found.redCards += red
        found.yellowCards += yellow
      }
    }

    // The goals of the players who scored after coming on, by player.
    const fromBench = new Map<PlayerRecordStats, { appearanceId: number; goalIds: Set<number> }>()
    // The goals each player gave the assist for.
    const assisted = new Map<PlayerRecordStats, Set<number>>()

    for (const goal of ofMatch(goals)) {
      const scorer = goal.appearanceId === null ? undefined : byAppearance.get(goal.appearanceId)
      const assist = goal.assistAppearanceId === null ? undefined : byAppearance.get(goal.assistAppearanceId)
      const scoring = scorer?.ours && !goal.ownGoal ? entry(scorer) : undefined
      const assisting = assist?.ours ? entry(assist) : undefined

      if (scoring !== undefined) {
        scoring.goals++

        if (scoring.unknownMinutes.includes(match.id)) {
          scoring.goalsInUnknownMinutes++
        }

        if (goal.penalty) {
          scoring.penalties++
        } else if (goal.noAssist) {
          scoring.goalsWithoutAssist++
        }

        if (scorer?.starter === false) {
          const own = fromBench.get(scoring) ?? { appearanceId: scorer.id, goalIds: new Set<number>() }

          scoring.substituteGoals++
          own.goalIds.add(goal.id)
          fromBench.set(scoring, own)
        }
      }

      if (assisting !== undefined) {
        assisting.assists++
        assisted.set(assisting, (assisted.get(assisting) ?? new Set<number>()).add(goal.id))
      }
    }

    // The assists of which we don't know the goal (#2840).
    const unplaced = new Map<PlayerRecordStats, number>()

    for (const { assists, playerId } of ofMatch(extra)) {
      const player = players.find((one) => one.ours && one.playerId === playerId)
      const found = player === undefined ? undefined : entry(player)

      if (found !== undefined) {
        found.assists += assists
        unplaced.set(found, assists)
        assisted.set(found, assisted.get(found) ?? new Set<number>())
      }
    }

    for (const [player, goalIds] of assisted) {
      player.assistMatches.push({
        competition: match.competition,
        goals: ofMatch(goals)
          .toSorted(onTheClock)
          .map((goal) => ({
            assisted: goalIds.has(goal.id),
            minute: goal.minute,
            ours: goal.ours,
            penalty: goal.penalty,
            stoppageMinutes: goal.stoppageMinutes,
          })),
        round: match.round,
        ...(unplaced.has(player) ? { unplaced: unplaced.get(player)! } : {}),
      })
    }

    for (const [scorer, { appearanceId, goalIds }] of fromBench) {
      const cameOn = record.substitutions.find((substitution) => substitution.inId === appearanceId)

      scorer.substituteMatches.push({
        cameOn:
          cameOn === undefined ? null : { minute: cameOn.minute, stoppageMinutes: cameOn.stoppageMinutes ?? null },
        competition: match.competition,
        goals: ofMatch(goals)
          .toSorted(onTheClock)
          .map((goal) => ({
            minute: goal.minute,
            ours: goal.ours,
            penalty: goal.penalty,
            scored: goalIds.has(goal.id),
            stoppageMinutes: goal.stoppageMinutes,
          })),
        round: match.round,
      })
    }
  }

  // The name of the person behind each player, in parts.
  const people =
    stats.size === 0
      ? []
      : await db
          .select({
            familyName: persons.familyName,
            familyNamePrefix: persons.familyNamePrefix,
            givenName: persons.givenName,
            id: players.id,
            line: persons.line,
            slug: persons.slug,
          })
          .from(players)
          .innerJoin(persons, eq(players.personId, persons.id))
          .where(inArray(players.id, [...stats.keys()]))

  for (const person of people) {
    const found = stats.get(person.id)

    if (found !== undefined) {
      found.personFamilyName = person.familyName
      found.personFamilyNamePrefix = person.familyNamePrefix
      found.personGivenName = person.givenName
      found.personLine = person.line
      found.personSlug = person.slug
    }
  }

  return [...stats.values()].toSorted((a, b) => a.name.localeCompare(b.name, 'nl'))
}

/**
 * Every played match in which a person was in our line-up, over all seasons and competitions,
 * in one query. The starters of a match are in the order of `readSeasonLineUps`.
 */
export async function readPlayerStarts(db: RecordDatabase, personId: number): Promise<PlayerStart[]> {
  const own = alias(matchAppearances, 'own_start')
  const ownPlayer = alias(players, 'own_player')
  const rows = await db
    .select({
      appearanceId: matchAppearances.id,
      formation: matchRecords.formationOurs,
      id: matches.id,
      ownId: own.id,
      savedBy: matchRecords.savedBy,
      source: matchRecords.source,
    })
    .from(ownPlayer)
    .innerJoin(own, and(eq(own.playerId, ownPlayer.id), eq(own.ours, true), eq(own.starter, true)))
    .innerJoin(matches, and(eq(matches.id, own.matchId), eq(matches.status, 'played')))
    .innerJoin(matchRecords, eq(matchRecords.matchId, matches.id))
    .innerJoin(
      matchAppearances,
      and(
        eq(matchAppearances.matchId, matches.id),
        eq(matchAppearances.ours, true),
        eq(matchAppearances.starter, true),
      ),
    )
    .where(eq(ownPlayer.personId, personId))
    .orderBy(asc(matches.id), asc(matchAppearances.place), asc(matchAppearances.id))
  const found = new Map<number, PlayerStart>()

  for (const row of rows) {
    const start = found.get(row.id) ?? {
      at: -1,
      formation: row.formation,
      placesUnknown: recordPlacesUnknown(row),
      starters: 0,
    }

    if (row.appearanceId === row.ownId) {
      start.at = start.starters
    }

    start.starters += 1
    found.set(row.id, start)
  }

  return [...found.values()]
}

/**
 * Every played match of a season with our starters, from the first to the last (by date,
 * kick-off and `id`), and the starters of a match in the order the form had them, as on the
 * page of the match. It is one query for the whole season, with the names as that page shows
 * them: the person of a starter comes with everyone of ours who has the same surname, and a row
 * for each season they have in `players`.
 */
export async function readSeasonLineUps(db: RecordDatabase, season: string): Promise<SeasonLineUps> {
  const relative = alias(persons, 'relative')
  const relativeRow = alias(players, 'relative_row')
  const rows = await db
    .select({
      appearanceId: matchAppearances.id,
      competition: matches.competition,
      familyName: persons.familyName,
      familyNamePrefix: persons.familyNamePrefix,
      formation: matchRecords.formationOurs,
      givenName: persons.givenName,
      id: matches.id,
      name: shownAppearanceName(),
      personId: players.personId,
      playerId: matchAppearances.playerId,
      recordStatus: matchRecords.status,
      relativeFamilyName: relative.familyName,
      relativeFamilyNamePrefix: relative.familyNamePrefix,
      relativeGivenName: relative.givenName,
      relativeId: relative.id,
      relativeSeason: relativeRow.season,
      rowId: players.id,
      savedBy: matchRecords.savedBy,
      searchTerm: shownSearchTerm(),
      slug: publicSlug(),
      source: matchRecords.source,
    })
    .from(matches)
    .leftJoin(matchRecords, eq(matchRecords.matchId, matches.id))
    .leftJoin(
      matchAppearances,
      and(
        eq(matchAppearances.matchId, matches.id),
        eq(matchAppearances.ours, true),
        eq(matchAppearances.starter, true),
      ),
    )
    .leftJoin(players, eq(players.id, matchAppearances.playerId))
    .leftJoin(persons, eq(persons.id, players.personId))
    .leftJoin(relative, and(eq(relative.familyName, persons.familyName), ne(persons.familyName, '')))
    .leftJoin(relativeRow, and(eq(relativeRow.personId, relative.id), tookPart(relativeRow)))
    .where(and(eq(matches.season, season), eq(matches.status, 'played')))
    .orderBy(
      asc(matches.matchDate),
      asc(matches.kickoffAt),
      asc(matches.id),
      asc(matchAppearances.place),
      asc(matchAppearances.id),
    )
  const found = new Map<number, LineUpMatch>()
  const starters = new Map<number, (typeof rows)[number]>()
  // The persons with the surnames of the starters, as `readFamilies` gives them.
  const byPerson = new Map<number, FamilyMember>()
  const seen = new Set<string>()

  for (const row of rows) {
    const match = found.get(row.id) ?? {
      competition: row.competition,
      formation: row.formation,
      id: row.id,
      placesUnknown: recordPlacesUnknown(row),
      players: [],
      source: row.source,
    }

    found.set(row.id, match)

    if (row.appearanceId !== null && !starters.has(row.appearanceId)) {
      starters.set(row.appearanceId, row)
      match.players.push({ id: row.appearanceId, name: row.name, playerId: row.playerId })
    }

    const key = `${row.relativeId} ${row.relativeSeason}`

    if (row.relativeId !== null && row.relativeSeason !== null && !seen.has(key)) {
      seen.add(key)

      const member = byPerson.get(row.relativeId) ?? {
        familyName: row.relativeFamilyName ?? '',
        familyNamePrefix: row.relativeFamilyNamePrefix,
        givenName: row.relativeGivenName,
        seasons: [],
      }

      member.seasons.push(row.relativeSeason)
      byPerson.set(row.relativeId, member)
    }
  }

  const names = new Map<number, RecordedPlayerName>()

  for (const [id, row] of starters) {
    if (row.rowId !== null) {
      names.set(id, recordedNameOf(row, { byPerson }))
    }
  }

  return { matches: [...found.values()], names }
}

/**
 * The records of several matches as `readMatchRecord` gives them, by id of the match, with a
 * number of queries that doesn't grow with the number of matches. A match without a record is
 * not in it. A page that reads many records uses this, since the pool of the site lets only a
 * limited number of queries wait (#2406).
 */
export async function readStoredRecords(db: RecordDatabase, ids: readonly number[]) {
  if (ids.length === 0) {
    return new Map<number, StoredMatchRecord>()
  }

  const wanted = [...ids]
  const [records, appearances, substitutions, cards, incidents, goals, shootout] = await Promise.all([
    db.select().from(matchRecords).where(inArray(matchRecords.matchId, wanted)),
    selectRecordAppearances(db)
      .where(inArray(matchAppearances.matchId, wanted))
      .orderBy(desc(matchAppearances.ours), asc(matchAppearances.place), asc(matchAppearances.id)),
    db.select().from(matchSubstitutions).where(inArray(matchSubstitutions.matchId, wanted)),
    db.select().from(matchCards).where(inArray(matchCards.matchId, wanted)),
    db.select().from(matchIncidents).where(inArray(matchIncidents.matchId, wanted)),
    selectRecordGoals(db).where(inArray(matchGoals.matchId, wanted)),
    db.select().from(matchShootoutKicks).where(inArray(matchShootoutKicks.matchId, wanted)),
  ])
  const ofAppearances = byMatch(appearances)
  const ofSubstitutions = byMatch(substitutions)
  const ofCards = byMatch(cards)
  const ofIncidents = byMatch(incidents)
  const ofGoals = byMatch(goals)
  const ofShootout = byMatch(shootout)

  return new Map(
    records.map((record): [number, StoredMatchRecord] => [
      record.matchId,
      {
        appearances: ofAppearances.get(record.matchId) ?? [],
        cards: (ofCards.get(record.matchId) ?? []).toSorted(onTheClock),
        goals: (ofGoals.get(record.matchId) ?? []).toSorted(onTheClock),
        incidents: (ofIncidents.get(record.matchId) ?? []).toSorted(onTheClock),
        record,
        shootout: (ofShootout.get(record.matchId) ?? []).toSorted(byRound),
        substitutions: (ofSubstitutions.get(record.matchId) ?? []).toSorted(onTheClock),
      },
    ]),
  )
}

/** The record in the shape the rules of `@fansite/shared/match-record` read. */
export function recordForRules(stored: StoredMatchRecord): RecordForRules {
  return {
    appearances: stored.appearances.map((player) => ({
      captain: player.captain,
      id: player.id,
      name: player.name,
      ours: player.ours,
      shirtNumber: player.shirtNumber,
      starter: player.starter,
    })),
    cards: stored.cards.map((card) => ({
      appearanceId: card.appearanceId,
      kind: card.kind,
      minute: card.minute,
      stoppageMinutes: card.stoppageMinutes,
    })),
    formations: { opponent: stored.record.formationOpponent, ours: stored.record.formationOurs },
    goals: stored.goals.map((goal) => ({
      appearanceId: goal.appearanceId,
      assistId: goal.assistAppearanceId,
      minute: goal.minute,
      ours: goal.ours,
      ownGoal: goal.ownGoal,
      penalty: goal.penalty,
      stoppageMinutes: goal.stoppageMinutes,
    })),
    incidents: stored.incidents.map((incident) => ({
      appearanceId: incident.appearanceId,
      kind: incident.kind,
      minute: incident.minute,
      stoppageMinutes: incident.stoppageMinutes,
    })),
    opponentComplete: stored.record.opponentComplete,
    shootout: stored.shootout.map((kick) => ({
      appearanceId: kick.appearanceId,
      ours: kick.ours,
      outcome: kick.outcome,
      round: kick.round,
    })),
    status: stored.record.status,
    substitutions: stored.substitutions.map((substitution) => ({
      inId: substitution.appearanceInId,
      minute: substitution.minute,
      outId: substitution.appearanceOutId,
      stoppageMinutes: substitution.stoppageMinutes,
    })),
  }
}

/** The rows of each match, in the order they came in. */
function byMatch<T extends { matchId: number }>(rows: T[]) {
  const found = new Map<number, T[]>()

  for (const row of rows) {
    const own = found.get(row.matchId) ?? []

    own.push(row)
    found.set(row.matchId, own)
  }

  return found
}

/** The order of a shoot-out: the rounds, and in a round our kick before the opponent's. */
function byRound(a: MatchShootoutKick, b: MatchShootoutKick) {
  return a.round - b.round || Number(b.ours) - Number(a.ours) || a.id - b.id
}

/**
 * The order of the clock: the minute, then the added time, then `id` for two events at once. An
 * event without a minute comes after the ones with a minute, in the order of `id`.
 */
function onTheClock<T extends { id: number; minute: null | number; stoppageMinutes: null | number }>(a: T, b: T) {
  return (
    Number(a.minute === null) - Number(b.minute === null) ||
    (a.minute ?? 0) - (b.minute ?? 0) ||
    (a.stoppageMinutes ?? 0) - (b.stoppageMinutes ?? 0) ||
    a.id - b.id
  )
}

/** The names of our players in the records, by the id of their row in a record. */
async function readRecordedPlayerNames(db: RecordDatabase, records: Iterable<StoredMatchRecord>) {
  const ours = [...records].flatMap((stored) => stored.appearances.filter((player) => player.playerId !== null))
  const names = new Map<number, RecordedPlayerName>()

  if (ours.length === 0) {
    return names
  }

  const found = await db
    .select({
      familyName: persons.familyName,
      familyNamePrefix: persons.familyNamePrefix,
      givenName: persons.givenName,
      id: players.id,
      personId: players.personId,
      searchTerm: shownSearchTerm(),
      slug: publicSlug(),
    })
    .from(players)
    .leftJoin(persons, eq(persons.id, players.personId))
    .where(inArray(players.id, [...new Set(ours.map((player) => player.playerId!))]))
  const byPlayer = new Map(found.map((row) => [row.id, row]))
  const family = await readFamilies(
    db,
    found.flatMap((row) => (row.familyName === null || row.familyName === '' ? [] : [row.familyName])),
  )

  for (const player of ours) {
    const row = byPlayer.get(player.playerId!)

    if (row !== undefined) {
      names.set(player.id, recordedNameOf(row, family))
    }
  }

  return names
}

/** The name of a row in `players` with its person, told apart from the others of `family`. */
function recordedNameOf(
  row: {
    familyName: null | string
    familyNamePrefix: null | string
    givenName: null | string
    personId: null | number
    searchTerm: null | string
    slug: null | string
  },
  family: { byPerson: Map<number, FamilyMember> },
): RecordedPlayerName {
  return {
    familyName: row.familyName,
    familyNamePrefix: row.familyNamePrefix,
    givenName: row.givenName,
    namesakes: row.personId === null ? [] : namesakesOf(family, row),
    searchTerm: row.searchTerm,
    seasons: row.personId === null ? [] : (family.byPerson.get(row.personId)?.seasons ?? []),
    slug: row.slug,
  }
}

/** The match of a public page, with the name of its referee from `referees` (#2241). */
function withShownReferee<M extends Match>({
  match,
  ...parts
}: Parameters<typeof withRefereeName>[0] & { match: M }): M {
  return { ...match, referee: withRefereeName(parts).referee }
}

const creditedMatchColumns = { ...getTableColumns(matches), editorEntered }

const surnameKey = (prefix: null | string, familyName: string) => `${prefix ?? ''} ${familyName}`.trim().toLowerCase()

/** The other persons with the surname of this one, with a family name of their own. */
function namesakesOf(
  family: { byPerson: Map<number, FamilyMember> },
  row: { familyName: null | string; familyNamePrefix: null | string; personId: null | number },
): RecordedNamesake[] {
  if (row.familyName === null || row.familyName === '') {
    return []
  }

  const key = surnameKey(row.familyNamePrefix, row.familyName)

  return [...family.byPerson.entries()]
    .filter(([id, member]) => id !== row.personId && surnameKey(member.familyNamePrefix, member.familyName) === key)
    .map(([, member]) => ({ givenName: member.givenName, seasons: member.seasons }))
}

/** The persons with one of these family names, with the seasons they have in `players`. */
async function readFamilies(db: RecordDatabase, familyNames: string[]) {
  const byPerson = new Map<number, FamilyMember>()

  if (familyNames.length > 0) {
    const rows = await db
      .select({
        familyName: persons.familyName,
        familyNamePrefix: persons.familyNamePrefix,
        givenName: persons.givenName,
        personId: persons.id,
        season: players.season,
      })
      .from(persons)
      .innerJoin(players, and(eq(players.personId, persons.id), tookPart()))
      .where(inArray(persons.familyName, [...new Set(familyNames)]))

    for (const row of rows) {
      const member = byPerson.get(row.personId) ?? {
        familyName: row.familyName ?? '',
        familyNamePrefix: row.familyNamePrefix,
        givenName: row.givenName,
        seasons: [],
      }

      member.seasons.push(row.season)
      byPerson.set(row.personId, member)
    }
  }

  return { byPerson }
}

/**
 * The persons of the opponent, in one query: those of the players in the line-ups, by the id of
 * their row in a record, and the slugs of the scorers of goals without such a row, by the id of
 * the goal.
 */
async function readOpponentPersons(db: RecordDatabase, records: Iterable<StoredMatchRecord>) {
  const stored = [...records]
  const linked = stored.flatMap((record) =>
    record.appearances.filter((player) => !player.ours && player.personId !== null),
  )
  const unlisted = stored.flatMap((record) =>
    record.goals.filter((goal) => goal.appearanceId === null && goal.personId !== null),
  )
  const names = new Map<number, RecordedPersonName>()
  const scorerSlugs = new Map<number, string>()

  if (linked.length === 0 && unlisted.length === 0) {
    return { names, scorerSlugs }
  }

  const found = await db
    .select({
      familyName: persons.familyName,
      familyNamePrefix: persons.familyNamePrefix,
      givenName: persons.givenName,
      id: persons.id,
      slug: sql<null | string>`case when ${hasPlayer()} then ${persons.slug} end`,
    })
    .from(persons)
    .where(inArray(persons.id, [...new Set([...linked, ...unlisted].map((row) => row.personId!))]))
  const byPerson = new Map(found.map(({ id, ...name }) => [id, name]))

  for (const player of linked) {
    const name = byPerson.get(player.personId!)

    if (name !== undefined) {
      names.set(player.id, name)
    }
  }

  for (const goal of unlisted) {
    const slug = byPerson.get(goal.personId!)?.slug

    if (slug !== null && slug !== undefined) {
      scorerSlugs.set(goal.id, slug)
    }
  }

  return { names, scorerSlugs }
}

async function recordedMatchesOf(db: RecordDatabase, where: ReturnType<typeof and>): Promise<RecordedMatch[]> {
  const rows = await recordedMatchRows(db, where)
  const stored = await readStoredRecords(
    db,
    rows.map((row) => row.match.id),
  )
  const names = await readRecordedPlayerNames(db, stored.values())
  const opponents = await readOpponentPersons(db, stored.values())

  return rows.flatMap((row) => {
    const record = stored.get(row.match.id)

    return record === undefined
      ? []
      : [{ ...row, names, opponentPersons: opponents.names, scorerSlugs: opponents.scorerSlugs, stored: record }]
  })
}

/** The matches that have a record, whichever its status, with the opponent's name and slug. */
async function recordedMatchRows(db: RecordDatabase, where: ReturnType<typeof and>) {
  const rows = await db
    .select({
      clubSlug: clubs.slug,
      colourChoice: clubs.colourChoice,
      match: creditedMatchColumns,
      ...refereeNameColumns,
    })
    .from(matches)
    .innerJoin(matchRecords, eq(matchRecords.matchId, matches.id))
    .innerJoin(clubs, eq(clubs.id, matches.clubId))
    .leftJoin(referees, eq(referees.id, matches.refereeId))
    .where(and(or(eq(matches.status, 'played'), eq(matches.status, 'scheduled')), where))
    .orderBy(asc(matches.matchDate), asc(matches.kickoffAt), asc(matches.id))
  const named = await withSeasonNames(
    db,
    rows.map((row) => ({ ...withShownReferee(row), clubSlug: row.clubSlug })),
  )

  const colours = new Map(rows.map((row) => [row.match.id, clubColourOf(row.clubSlug, row.colourChoice)]))

  return named.map(({ clubSlug, ...match }) => ({ clubSlug, match, opponentColour: colours.get(match.id) ?? null }))
}
