import type { Database } from '@fansite/db/client'
import type { Competition, MatchStatus } from '@fansite/db/schema'
import type { MatchRecord } from '@fansite/shared/match-record'

import { countsForPlayers } from '@fansite/db/counted-records'
import {
  clubs,
  matchAppearances,
  matchCards,
  matches,
  matchGoals,
  matchRecords,
  matchSubstitutions,
  matchUnrecordedCards,
  persons,
  players,
  playerSeasonStats,
  standings,
} from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { nameInFront, shownAppearanceName } from '@fansite/db/shown-name'
import { readExtraAssists } from '@fansite/db/source-assists'
import { stadiumOnTheDay } from '@fansite/db/stadiums'
import { tookPart } from '@fansite/db/took-part'
import { cardsCounted, minutesPlayed } from '@fansite/shared/match-record'
import { and, asc, count, countDistinct, eq, inArray, isNotNull, isNull, ne, not, or, sql } from 'drizzle-orm'
import { cache } from 'react'

import { cacheFor } from './cache'
import { type CompetitionChoice, countsFor, optionsOf } from './competition'
import { getDatabase } from './database'
import { playerCache } from './player-cache'
import { assistsKnownEnough } from './record-figures'
import { hasStatsApiRecord } from './stats-api-credit'

/** A card of an appearance, with the minute when we know it. */
export type AppearanceCard = {
  kind: MatchRecord['cards'][number]['kind']
  minute: null | number
  stoppage: null | number
}

/** A goal he scored for us: the match, and the minute when we know it. */
export type CareerGoal = {
  match: CareerMatch
  minute: number | undefined
  /** The minutes of added time after `minute`, when we know them. */
  stoppage: number | undefined
}

/** A played match as the career names it: enough to find its page and to say what happened. */
export type CareerMatch = {
  /** The slug of the club of the opponent: its page is `/tegenstanders/<slug>`. */
  clubSlug?: string
  competition: Competition
  /** Whether the match went to extra time; left out when it did not. */
  extraTime?: boolean
  goalsAgainst: number
  goalsFor: number
  /** Whether we played at home: the order of the clubs. */
  home: boolean
  id: number
  /** The day of the match, such as `2004-04-10`. */
  matchDate: string
  /** Whether the match was played on neutral ground (#1855). */
  neutral: boolean
  opponent: string
  /** The penalty series, when the match had one: it decides the result (see `resultOf`). */
  penaltiesAgainst?: number
  penaltiesFor?: number
  round: string
  season: string
  /** The stadium, by its name on the day. */
  stadium?: null | string
}

/**
 * A played match of the club in a season of the player, for the card Basis of bank
 * (#2008): whether it went to extra time, and whether its record counts.
 */
export type ClubMatch = {
  competition: Competition
  /** Whether its record counts (`countsForPlayers`): only then does its line-up count. */
  counted: boolean
  extraTime: boolean
  id: number
  /** The day of the match, such as `2004-04-10`. */
  matchDate: string
  season: string
}

/**
 * The matches of the club in a season, in all competitions, for the track of the card
 * Wedstrijden per seizoen (#2784). A cancelled match is in none of the numbers.
 */
export type ClubSeason = {
  /**
   * What the league table counts above what we have of the league, so we don't know all the
   * matches of the season, or nothing. The season that is going on has no such gap.
   */
  missingLeague?: { played: number; unknown: number }
  /** The matches that have been played, also those whose result we don't know. */
  played: number
  season: string
  /** The matches still on the programme: scheduled or postponed. */
  toPlay: number
}

/**
 * The matches he was on the pitch in, each counted once, in this order (#1880): he came on
 * (`cameOn`, also when he was substituted later), he got a red or a yellow-red card
 * (`sentOff`), he started and went off for another (`substituted`), or he started and played
 * the whole match (`whole`, the matches of `cleanSheets`). Together they are `played`.
 */
export type PlayedHow = { cameOn: number; sentOff: number; substituted: number; whole: number }

const ourClub = 'sc Heerenveen'

/** The first season of which the records name who of ours stayed on the bench. */
export const benchKnownFrom = '2020/21'

/** One of the four parts of `PlayedHow`. */
export type PlayedPart = keyof PlayedHow

/**
 * What the site knows of one season of a player. A figure we do not have is `undefined` and
 * never 0: a block shows it as a dash. Every block of the page of a player reads these (the
 * table Per seizoen, the core figures, the career, the charts and the sidebar), so a number is
 * worked out in this module only.
 */
export type PlayerSeason = {
  /** The assists he gave. */
  assists: number | undefined
  /** We may miss an assist of the season (`assistsKnownInSeason`): a nought is then unknown. */
  assistsPartly?: true
  /**
   * The matches in which he stayed on the bench (#2689): only from `benchKnownFrom` on, and
   * only for a season whose figures come from the line-ups. They do not count in `played`.
   */
  benched?: number | undefined
  /** Cards of the season come from its page on Wikipedia (#2730), so we may miss some. */
  cardsPartly?: true
  /** The matches of `cleanSheets`, empty when that is `undefined`. */
  cleanSheetMatches: readonly CareerMatch[]
  /** The matches in which the goalkeeper kept a clean sheet, played from start to end. */
  cleanSheets: number | undefined
  /**
   * The matches of the club that season (see `ClubSeason`), and of those how many have a
   * record that counts and in how many of those he was not on the pitch (`absent`). Only over
   * all competitions.
   */
  club?: (ClubSeason & { absent: number; recorded: number }) | undefined
  /** The goals he conceded in the matches in which he played from start to end. */
  conceded: number | undefined
  /** His goals for us in the season, the first first, with the match and the minute. */
  goalMoments: readonly CareerGoal[]
  /** The goals he scored for us, without own goals: `undefined` when we know nothing of it. */
  goals: number | undefined
  /** The goals he scored for us in each competition, the competitions without one left out. */
  goalsByCompetition: Partial<Record<Competition, number>>
  /** The matches in which he was on the pitch: in the line-up or came on, the first first. */
  lineupMatches: readonly CareerMatch[]
  /** The matches played in the season, all competitions, as the line-ups are compared with. */
  matchesInSeason: number
  /**
   * The minutes he played. Only for a season in which the record of every played match counts
   * (`countsForPlayers`): a lower number would look like little playing time.
   */
  minutes: number | undefined
  /** The matches in which he was on the pitch: in the line-up or came on as a substitute. */
  played: number | undefined
  /**
   * How he played the matches he was on the pitch in (#1880), from the line-ups: only for a
   * season whose figures come from them (`lineups` or `some-lineups`), else `undefined`.
   */
  playedHow: PlayedHow | undefined
  /** The number he wore before `shirtNumber`, when it changed during the season. */
  previousShirtNumber?: number | undefined
  /** The matches of the season that have a record with a line-up. */
  recordedMatches: number
  /**
   * Not every match of the season has a record that counts and a result (`everyRecord`): a
   * nought of a figure from the line-ups is then unknown.
   */
  recordsPartly?: true
  /** The matches in which he got a red or a yellow-red card. */
  red: number | undefined
  /**
   * We don't know the maker of every goal of ours in the season (`everyScorer`): a nought of
   * his goals is then unknown.
   */
  scorersPartly?: true
  /** The season, such as `2004/05`. */
  season: string
  /** His shirt number in that season, or `undefined` for a season without one. */
  shirtNumber: number | undefined
  /** The source of the figures that are not the goals (see `SeasonSource`). */
  source: SeasonSource
  /** The matches in which he was in the line-up. */
  started: number | undefined
  /**
   * How many of his matches add nothing to `minutes`, since a substitution or a red card of
   * his has no minute. Left out when there are none.
   */
  unknownMinutes?: number
  /** The matches in which he got a yellow card, also one that turned red later. */
  yellow: number | undefined
}

/** What is read from the database for one person (see `readPlayerSeasonFacts`). */
export type PlayerSeasonFacts = {
  appearances: readonly SeasonAppearance[]
  /**
   * Who gave him an assist: one row for each goal of his with a known assist, with the name in
   * the record and the slug of the page of the player when he has one (`persons.slug`).
   */
  assistGivers?: readonly { name: string; slug: null | string }[]
  /**
   * His assists in the records, by season: the goals he gave an assist for
   * (`assist_appearance_id`), and those of which we don't know the goal (`unplaced`, #2840).
   */
  assists: readonly {
    competition?: Competition
    /** The match, the minute and the added time of the goal, for the page of his assists. */
    match?: CareerMatch
    matchId?: number
    minute?: null | number
    season: string
    stoppage?: null | number
    unplaced?: true
  }[]
  /**
   * The played matches of the club in the seasons he has a row in, a match per place of the
   * card Basis of bank (#2008). A test that doesn't need them leaves them out.
   */
  clubMatches?: readonly ClubMatch[]
  /** The matches of the club in the seasons he has a row in (see `ClubSeason`). */
  clubSeasons?: readonly ClubSeason[]
  /** Whether any of his appearances in a record comes from a record of TheStatsAPI. */
  fromStatsApi?: boolean
  /** His goals for us, without own goals: each goal once, whichever way it belongs to him. */
  goals: readonly {
    competition: Competition
    match: CareerMatch
    minute: null | number
    /** Whether he scored it from the penalty spot; left out when he did not. */
    penalty?: boolean
    season: string
    stoppage: null | number
  }[]
  /**
   * The played matches of the seasons he has a row in, and how many have a record that counts
   * (`countsForPlayers`, `recorded`). For the fact sheet and the description of his page
   * (#2444) also what we miss: the played matches in
   * which not every goal of ours has a maker (`unknownScorers`), and the matches that were
   * played without a known result (`unknownResults`).
   */
  matchCounts: readonly {
    /** The competitions of the matches in `unknownScorers` and `unknownResults`. */
    gapCompetitions?: readonly Competition[]
    played: number
    recorded: number
    season: string
    unknownResults?: number
    unknownScorers?: number
  }[]
  /**
   * His minutes in each appearance in a record that counts (see `minutesPlayed`), `undefined`
   * for a match in which we don't know them.
   */
  minutes: readonly { competition: Competition; matchId: number; minutes: number | undefined; season: string }[]
  /** His rows in `players`: the season, the shirt number and the one before it that season. */
  players: readonly { previousShirtNumber?: null | number; season: string; shirtNumber: null | number }[]
  /** The table of the Dutch Wikipedia: the matches and assists, over its competitions. */
  tables: readonly { appearances: number; assists: number; season: string }[]
  /**
   * What the records know of the assists of the whole team (#2526), per season and
   * competition: of the records that count, the goals with an assist (`known`), the goals of
   * ours that are no own goal, no penalty and not marked "Geen assist" (`goals`, #2300) and
   * how many of those have an assist (`assisted`). A test that doesn't need it leaves it out.
   */
  teamAssists?: readonly TeamAssists[]
  /**
   * His cards in matches without a record (see `UnrecordedCard`); left out when he has none.
   */
  unrecordedCards?: readonly UnrecordedCard[]
}

/** One appearance of the player in a match whose record counts (`countsForPlayers`). */
export type SeasonAppearance = {
  /** Whether he came on as a substitute (he is the player coming in of a substitution). */
  cameOn: boolean
  /** His cards in the match; a test that doesn't need them leaves them out. */
  cards?: readonly AppearanceCard[]
  /** The goals the opponent scored in the match (the final score, with extra time). */
  goalsAgainst: number
  /** The match. */
  match: CareerMatch
  /** Whether he got a red card or a yellow-red card. */
  red: boolean
  season: string
  /** Whether he was in the line-up. */
  starter: boolean
  /** Whether he was substituted. */
  substituted: boolean
  /** Whether he got a yellow card or a yellow-red card. */
  yellow: boolean
}

/**
 * Where the figures of a season come from, for the figures that only a record or a table has
 * (matches, line-ups, assists, cards and, for a goalkeeper, the clean sheets):
 *
 * - `lineups`: every match played in the season has a record that counts (`countsForPlayers`);
 * - `wikipedia`: the table of the Dutch Wikipedia (`player_season_stats`), which counts only
 *   the competitions of that table;
 * - `some-lineups`: only some matches have such a record, so the figures count those;
 * - `none`: nothing of the sort.
 *
 * The rule is in #785: the line-ups first, then the table, then the line-ups that there are.
 */
export type SeasonSource = 'lineups' | 'none' | 'some-lineups' | 'wikipedia'

/** The assists of the team in a season and a competition (see `teamAssists`). */
export type TeamAssists = {
  assisted: number
  competition: Competition
  goals: number
  known: number
  season: string
}

/**
 * A card of a match without a record that counts, from the page of its season on Wikipedia
 * (#2729). The list of cards has it, and the figures of the cards count it (#2730).
 */
export type UnrecordedCard = AppearanceCard & { match: CareerMatch }

/** His goals for us over all his seasons, or undefined when we may miss one (#2444). */
export function completeGoalsOf({ goals, matchCounts, players: rows }: PlayerSeasonFacts): number | undefined {
  const seasons = [...new Set(rows.map((row) => row.season))]
  const complete =
    seasons.length > 0 && seasons.every((season) => everyScorer(matchCounts.find((row) => row.season === season)))

  return complete ? goals.filter((goal) => seasons.includes(goal.season)).length : undefined
}

/**
 * Whether a record of every match of a season counts (`countsForPlayers`), so the matches,
 * line-ups, cards and clean sheets of a player are complete (#2444).
 */
export function everyRecord(counts: PlayerSeasonFacts['matchCounts'][number] | undefined) {
  return (
    counts !== undefined && counts.played > 0 && counts.recorded >= counts.played && (counts.unknownResults ?? 0) === 0
  )
}

/**
 * Whether we know the maker of every goal of ours in a season, so the goals of a player are
 * complete (#2444). An own goal of an opponent has its maker too.
 */
export function everyScorer(counts: PlayerSeasonFacts['matchCounts'][number] | undefined) {
  return (
    counts !== undefined &&
    counts.played > 0 &&
    (counts.unknownResults ?? 0) === 0 &&
    (counts.unknownScorers ?? 0) === 0
  )
}

/**
 * Whether he played the match from start to end: in the line-up, not substituted and not sent
 * off. A clean sheet and a goal conceded count only such a match.
 */
export const playedWholeMatch = ({
  red,
  starter,
  substituted,
}: Pick<SeasonAppearance, 'red' | 'starter' | 'substituted'>) => starter && !substituted && !red

/** A match the club played, with who it was against and whether its line-ups count. */
export type ClubRecordMatch = ClubMatch & {
  /** The club we played, the same for every name it had. */
  clubId: number
  /** The name of the club now. */
  clubName: string
  round: string
  /** `result_unknown` is a match that was played, of which we don't know the score. */
  status: 'played' | 'result_unknown'
}

/** What the records over every player need: the matches, and what `playerSeasonsOf` reads. */
export type EveryPlayerFacts = {
  /** Whether a record that counts comes from TheStatsAPI (see `hasStatsApiRecord`). */
  fromStatsApi: boolean
  matches: readonly ClubRecordMatch[]
  /** The facts of each person in a squad. They have no goals, assists or minutes. */
  persons: ReadonlyMap<number, PlayerSeasonFacts>
}

/**
 * Whether the assists of the team in a season are known well enough (`assistsKnownEnough`),
 * over the competitions `only`.
 */
export function assistsKnownInSeason(facts: PlayerSeasonFacts, season: string, only?: readonly Competition[]) {
  const { known, played } = coverage(facts, season, only)
  const rows = (facts.teamAssists ?? []).filter(
    (row) => row.season === season && (only === undefined || only.includes(row.competition)),
  )
  const sum = (figure: 'assisted' | 'goals' | 'known') => rows.reduce((total, row) => total + row[figure], 0)

  return assistsKnownEnough({
    anyAssist: sum('known') > 0,
    assisted: sum('assisted'),
    goals: sum('goals'),
    known,
    played,
  })
}

/**
 * The played matches of a season in the competitions `only` (all without it), how many have a
 * record that counts, and whether that is every one.
 */
export function coverage(facts: PlayerSeasonFacts, season: string, only?: readonly Competition[]) {
  const counts = facts.matchCounts.find((row) => row.season === season)

  if (only === undefined) {
    return { complete: everyRecord(counts), known: counts?.recorded ?? 0, played: counts?.played ?? 0 }
  }

  const matches = (facts.clubMatches ?? []).filter(
    (match) => match.season === season && only.includes(match.competition),
  )
  const known = matches.filter((match) => match.counted).length
  // A match without a known result is no played match, so it is not among `clubMatches`.
  const unknownResult =
    (counts?.unknownResults ?? 0) > 0 && (counts?.gapCompetitions ?? []).some((c) => only.includes(c))

  return { complete: known === matches.length && !unknownResult, known, played: matches.length }
}

/**
 * The part of `PlayedHow` a match he was on the pitch in counts for, in the order of #1880: he
 * came on, he was sent off, he was substituted, or he played the whole match.
 */
export function playedPartOf({
  cameOn,
  red,
  substituted,
}: Pick<SeasonAppearance, 'cameOn' | 'red' | 'substituted'>): PlayedPart {
  return cameOn ? 'cameOn' : red ? 'sentOff' : substituted ? 'substituted' : 'whole'
}

/**
 * The choices of the switch on his page (#1103, #1209): `all` first, then the league, the cup
 * and Europe, each only when he played or scored in it, and none when there is nothing to
 * choose. The line-ups and the goals tell, whatever the source of a season.
 */
export function playerCompetitionOptions(facts: PlayerSeasonFacts): CompetitionChoice[] {
  const played = [
    ...facts.appearances.filter(({ cameOn, starter }) => starter || cameOn).map(({ match }) => match.competition),
    ...facts.goals.map(({ competition }) => competition),
    ...(facts.unrecordedCards ?? []).map(({ match }) => match.competition),
  ]

  return optionsOf(
    (['league', 'playoffs', 'cup', 'europe'] as const).filter((choice) =>
      played.some((competition) => countsFor(competition, choice)),
    ),
  )
}

/**
 * The seasons of a person, the newest first, from what was read. The source of each season
 * follows #785. A clean sheet and a goal conceded count only the matches in which he was in
 * the line-up and was not substituted; a red card ends a match too, so such a match does not
 * count either. A season with no figure at all (no line-up, no table, no goal) has dashes
 * only: with no source the goals are unknown, not nil.
 */
export function playerSeasonsOf(allFacts: PlayerSeasonFacts, only?: readonly Competition[]): PlayerSeason[] {
  const facts = only === undefined ? allFacts : inCompetition(allFacts, only)
  const seasons = [...new Set(facts.players.map((row) => row.season))].sort().reverse()

  return seasons.map((season) => {
    const counts = facts.matchCounts.find((row) => row.season === season)
    const matchesInSeason = counts?.played ?? 0
    const recordedMatches = counts?.recorded ?? 0
    const table = facts.tables.find((row) => row.season === season)
    const lineups = facts.appearances.filter((appearance) => appearance.season === season)
    const goals = facts.goals.filter((goal) => goal.season === season)
    const loose = unrecordedCardsIn(facts, season)
    // Some of his cards of the season come from its page on Wikipedia, so we may miss some.
    const carded = (allFacts.unrecordedCards ?? []).some(({ match }) => match.season === season)
    const numbered = facts.players.find((row) => row.season === season && row.shirtNumber !== null)
    const shirtNumber = numbered?.shirtNumber
    const previous = numbered?.previousShirtNumber

    const source: SeasonSource =
      recordedMatches > 0 && recordedMatches >= matchesInSeason
        ? 'lineups'
        : table !== undefined
          ? 'wikipedia'
          : recordedMatches > 0
            ? 'some-lineups'
            : 'none'
    const fromLineups = source === 'lineups' || source === 'some-lineups'
    const wholeMatches = lineups.filter(playedWholeMatch)
    const cleanSheetMatches = fromLineups ? wholeMatches.filter((appearance) => appearance.goalsAgainst === 0) : []
    // Played: in the line-up or came on. A substitute who stayed on the bench did not play.
    const onPitch = lineups.filter((appearance) => appearance.starter || appearance.cameOn)
    const sum = (rows: readonly SeasonAppearance[], pick: (row: SeasonAppearance) => boolean) =>
      rows.filter(pick).length
    const goalsByCompetition: Partial<Record<Competition, number>> = {}
    const byDay = (first: { id: number; matchDate: string }, second: { id: number; matchDate: string }) =>
      first.matchDate.localeCompare(second.matchDate) || first.id - second.id

    for (const { competition } of goals) {
      goalsByCompetition[competition] = (goalsByCompetition[competition] ?? 0) + 1
    }

    return {
      assists:
        source === 'wikipedia'
          ? only === undefined
            ? table?.assists
            : undefined
          : fromLineups
            ? facts.assists.filter((assist) => assist.season === season).length
            : undefined,
      // The figures of Wikipedia are not judged: only what we counted in the records.
      ...(fromLineups && !assistsKnownInSeason(allFacts, season, only) ? { assistsPartly: true as const } : {}),
      benched:
        fromLineups && season >= benchKnownFrom
          ? sum(lineups, (appearance) => !appearance.starter && !appearance.cameOn)
          : undefined,
      cleanSheetMatches: cleanSheetMatches.map(({ match }) => match),
      cleanSheets: fromLineups ? cleanSheetMatches.length : undefined,
      club: only === undefined ? clubSeasonOf(facts, season, recordedMatches, onPitch.length) : undefined,
      conceded: fromLineups
        ? wholeMatches.reduce((total, appearance) => total + appearance.goalsAgainst, 0)
        : undefined,
      goalMoments: goals
        .map((goal) => ({ match: goal.match, minute: goal.minute ?? undefined, stoppage: goal.stoppage ?? undefined }))
        .sort((first, second) => byDay(first.match, second.match) || (first.minute ?? 0) - (second.minute ?? 0)),
      goals: source === 'none' && goals.length === 0 ? undefined : goals.length,
      goalsByCompetition,
      lineupMatches: onPitch.map(({ match }) => match).sort(byDay),
      matchesInSeason,
      minutes:
        matchesInSeason > 0 && recordedMatches >= matchesInSeason
          ? knownMinutes(facts.minutes.filter((appearance) => appearance.season === season))
          : undefined,
      ...(matchesInSeason > 0 && recordedMatches >= matchesInSeason
        ? unknownMinutesOf(facts.minutes.filter((appearance) => appearance.season === season))
        : {}),
      played: fromLineups ? onPitch.length : only === undefined ? table?.appearances : undefined,
      playedHow: fromLineups ? playedHowOf(onPitch) : undefined,
      previousShirtNumber: previous === shirtNumber ? undefined : (previous ?? undefined),
      ...(carded ? { cardsPartly: true as const } : {}),
      recordedMatches,
      red:
        fromLineups || loose.length > 0
          ? sum(lineups, (appearance) => fromLineups && appearance.red) + loose.filter(({ red }) => red).length
          : undefined,
      ...(everyRecord(counts) ? {} : { recordsPartly: true as const }),
      ...(everyScorer(counts) ? {} : { scorersPartly: true as const }),
      season,
      shirtNumber: shirtNumber ?? undefined,
      source,
      started: fromLineups ? sum(lineups, (appearance) => appearance.starter) : undefined,
      yellow:
        fromLineups || loose.length > 0
          ? sum(lineups, (appearance) => fromLineups && appearance.yellow) + loose.filter(({ yellow }) => yellow).length
          : undefined,
    }
  })
}

/**
 * What `readPlayerSeasonFacts` reads for the matches, line-ups and clean sheets, for every
 * person at once, so that `playerSeasonsOf` counts them as on the page of the player. The
 * matches are all that were played, in the order of their day.
 */
export async function readEveryPlayerFacts(db: Database = getDatabase().db): Promise<EveryPlayerFacts> {
  const ours = db.select({ id: matchAppearances.id }).from(matchAppearances).where(eq(matchAppearances.ours, true))
  const [rows, clubMatches, appearances, cards, substitutions, tables] = await Promise.all([
    db
      .select({ id: players.id, personId: players.personId, season: players.season })
      .from(players)
      .where(and(isNotNull(players.personId), tookPart())),
    db
      .select({
        clubId: matches.clubId,
        clubName: clubs.name,
        competition: matches.competition,
        counted: sql<boolean>`${countsForPlayers()}`.mapWith(Boolean),
        extraTime: matches.extraTime,
        id: matches.id,
        matchDate: matches.matchDate,
        round: matches.round,
        season: matches.season,
        status: sql<ClubRecordMatch['status']>`${matches.status}`,
      })
      .from(matches)
      .innerJoin(clubs, eq(clubs.id, matches.clubId))
      .where(inArray(matches.status, ['played', 'result_unknown']))
      .orderBy(asc(matches.matchDate), asc(matches.id)),
    db
      .select({
        competition: matches.competition,
        goalsAgainst: matches.goalsAgainst,
        id: matchAppearances.id,
        matchDate: matches.matchDate,
        matchId: matches.id,
        personId: players.personId,
        season: matches.season,
        source: matchRecords.source,
        starter: matchAppearances.starter,
      })
      .from(matchAppearances)
      .innerJoin(matches, eq(matches.id, matchAppearances.matchId))
      .innerJoin(matchRecords, eq(matchRecords.matchId, matchAppearances.matchId))
      .innerJoin(players, eq(players.id, matchAppearances.playerId))
      .where(and(countsForPlayers(), isNotNull(players.personId), tookPart())),
    db
      .select({ appearanceId: matchCards.appearanceId, kind: matchCards.kind })
      .from(matchCards)
      .where(inArray(matchCards.appearanceId, ours)),
    db
      .select({ inId: matchSubstitutions.appearanceInId, outId: matchSubstitutions.appearanceOutId })
      .from(matchSubstitutions)
      .where(inArray(matchSubstitutions.appearanceOutId, ours)),
    db
      .select({
        appearances: playerSeasonStats.appearances,
        assists: playerSeasonStats.assists,
        personId: players.personId,
        season: playerSeasonStats.season,
      })
      .from(playerSeasonStats)
      .innerJoin(players, eq(players.id, playerSeasonStats.playerId))
      .where(and(isNotNull(players.personId), tookPart())),
  ])
  const cardsOf = groupBy(cards, (card) => card.appearanceId)
  const wentOff = new Set(substitutions.map((row) => row.outId))
  const cameOn = new Set(substitutions.map((row) => row.inId))
  const played = clubMatches.filter((match) => match.status === 'played')
  const matchCounts = [...groupBy(played, (match) => match.season)].map(([season, inSeason]) => ({
    played: inSeason.length,
    recorded: inSeason.filter((match) => match.counted).length,
    season,
  }))
  const appearancesOf = groupBy(appearances, (appearance) => appearance.personId)
  const tablesOf = groupBy(tables, (table) => table.personId)
  const persons = new Map<number, PlayerSeasonFacts>()

  for (const [personId, own] of groupBy(rows, (row) => row.personId)) {
    if (personId === null) {
      continue
    }

    const perSeason = groupBy(tablesOf.get(personId) ?? [], (table) => table.season)

    persons.set(personId, {
      appearances: (appearancesOf.get(personId) ?? []).map((appearance) => {
        const counted = cardsCounted((cardsOf.get(appearance.id) ?? []).map((card) => card.kind))

        return {
          cameOn: cameOn.has(appearance.id),
          goalsAgainst: appearance.goalsAgainst ?? 0,
          // Only the id, the day and the competition of the match are counted with.
          match: {
            competition: appearance.competition,
            id: appearance.matchId,
            matchDate: appearance.matchDate,
          } as CareerMatch,
          red: counted.red === 1,
          season: appearance.season,
          starter: appearance.starter,
          substituted: wentOff.has(appearance.id),
          yellow: counted.yellow === 1,
        }
      }),
      assists: [],
      clubMatches: played,
      goals: [],
      matchCounts,
      minutes: [],
      players: own.map(({ season }) => ({ season, shirtNumber: null })),
      tables: [...perSeason].map(([season, list]) => ({
        appearances: list.reduce((total, row) => total + row.appearances, 0),
        assists: list.reduce((total, row) => total + row.assists, 0),
        season,
      })),
    })
  }

  return {
    fromStatsApi: hasStatsApiRecord(appearances.map((appearance) => appearance.source)),
    matches: clubMatches,
    persons,
  }
}

/**
 * Reads what the seasons of a person need, in a few queries: his rows in `players`, the played
 * matches of those seasons, his appearances in the records that count (`countsForPlayers`) with
 * their cards and substitutions, the goals, and
 * the table of Wikipedia. The goals belong to him by `person_id`, by `player_id` or by
 * `appearance_id`; one query with `or` returns a goal once, whichever of the three ways it
 * matches, and an own goal or a goal against us never matches.
 */
export async function readPlayerSeasonFacts(
  personId: number,
  db: Database = getDatabase().db,
): Promise<PlayerSeasonFacts> {
  const rows = await db
    .select({
      id: players.id,
      previousShirtNumber: players.previousShirtNumber,
      season: players.season,
      shirtNumber: players.shirtNumber,
    })
    .from(players)
    .where(and(eq(players.personId, personId), tookPart()))

  if (rows.length === 0) {
    return {
      appearances: [],
      assists: [],
      clubMatches: [],
      clubSeasons: [],
      goals: [],
      matchCounts: [],
      minutes: [],
      players: [],
      tables: [],
      teamAssists: [],
    }
  }

  const playerIds = rows.map((row) => row.id)
  const seasons = [...new Set(rows.map((row) => row.season))]
  const played = and(eq(matches.status, 'played'), inArray(matches.season, seasons))
  const matchColumns = {
    clubSlug: clubs.slug,
    competition: matches.competition,
    extraTime: matches.extraTime,
    goalsAgainst: matches.goalsAgainst,
    goalsFor: matches.goalsFor,
    home: matches.home,
    matchDate: matches.matchDate,
    matchId: matches.id,
    neutral: matches.neutral,
    opponent: matches.opponent,
    penaltiesAgainst: matches.penaltiesAgainst,
    penaltiesFor: matches.penaltiesFor,
    round: matches.round,
    season: matches.season,
    stadium: stadiumOnTheDay,
  }
  // The goals belong to him by `person_id`, by `player_id` or by `appearance_id`.
  const hisGoal = or(
    eq(matchGoals.personId, personId),
    inArray(matchGoals.playerId, playerIds),
    inArray(
      matchGoals.appearanceId,
      db
        .select({ id: matchAppearances.id })
        .from(matchAppearances)
        .where(inArray(matchAppearances.playerId, playerIds)),
    ),
  )
  // The assists of the team of which we don't know the goal (#2840): for his own and for the
  // limit of the assists.
  const extra = await readExtraAssists(db, inArray(matches.season, seasons))
  const ownExtra = extra.filter((row) => playerIds.includes(row.playerId))
  const unplaced =
    extra.length === 0
      ? []
      : await db
          .select(matchColumns)
          .from(matches)
          .innerJoin(clubs, eq(clubs.id, matches.clubId))
          .where(inArray(matches.id, [...new Set(extra.map((row) => row.matchId))]))
  const [
    appearances,
    cards,
    substitutions,
    cameOn,
    goals,
    assists,
    playedCounts,
    recordedCounts,
    tables,
    assistGivers,
    clubMatches,
    gaps,
    teamGoals,
    unrecorded,
    fixtures,
    leagueTables,
  ] = await Promise.all([
    db
      .select({
        ...matchColumns,
        id: matchAppearances.id,
        source: matchRecords.source,
        starter: matchAppearances.starter,
      })
      .from(matchAppearances)
      .innerJoin(matches, eq(matches.id, matchAppearances.matchId))
      .innerJoin(clubs, eq(clubs.id, matches.clubId))
      .innerJoin(matchRecords, eq(matchRecords.matchId, matchAppearances.matchId))
      .where(and(played, countsForPlayers(), inArray(matchAppearances.playerId, playerIds))),
    db
      .select({
        appearanceId: matchCards.appearanceId,
        kind: matchCards.kind,
        minute: matchCards.minute,
        stoppageMinutes: matchCards.stoppageMinutes,
      })
      .from(matchCards)
      .innerJoin(matchAppearances, eq(matchAppearances.id, matchCards.appearanceId))
      .where(inArray(matchAppearances.playerId, playerIds)),
    db
      .select({
        inId: matchSubstitutions.appearanceInId,
        minute: matchSubstitutions.minute,
        outId: matchSubstitutions.appearanceOutId,
        stoppageMinutes: matchSubstitutions.stoppageMinutes,
      })
      .from(matchSubstitutions)
      .innerJoin(matchAppearances, eq(matchAppearances.id, matchSubstitutions.appearanceOutId))
      .where(inArray(matchAppearances.playerId, playerIds)),
    db
      .select({
        inId: matchSubstitutions.appearanceInId,
        minute: matchSubstitutions.minute,
        outId: matchSubstitutions.appearanceOutId,
        stoppageMinutes: matchSubstitutions.stoppageMinutes,
      })
      .from(matchSubstitutions)
      .innerJoin(matchAppearances, eq(matchAppearances.id, matchSubstitutions.appearanceInId))
      .where(inArray(matchAppearances.playerId, playerIds)),
    db
      .select({
        ...matchColumns,
        minute: matchGoals.minute,
        penalty: matchGoals.penalty,
        stoppage: matchGoals.stoppageMinutes,
      })
      .from(matchGoals)
      .innerJoin(matches, eq(matches.id, matchGoals.matchId))
      .innerJoin(clubs, eq(clubs.id, matches.clubId))
      .where(and(inArray(matches.season, seasons), eq(matchGoals.ours, true), eq(matchGoals.ownGoal, false), hisGoal)),
    db
      .select({ ...matchColumns, minute: matchGoals.minute, stoppage: matchGoals.stoppageMinutes })
      .from(matchGoals)
      .innerJoin(matches, eq(matches.id, matchGoals.matchId))
      .innerJoin(clubs, eq(clubs.id, matches.clubId))
      .where(
        and(
          inArray(matches.season, seasons),
          countsForPlayers(),
          eq(matchGoals.ownGoal, false),
          inArray(
            matchGoals.assistAppearanceId,
            db
              .select({ id: matchAppearances.id })
              .from(matchAppearances)
              .where(inArray(matchAppearances.playerId, playerIds)),
          ),
        ),
      ),
    db.select({ played: count(), season: matches.season }).from(matches).where(played).groupBy(matches.season),
    db
      .select({ recorded: countDistinct(matches.id), season: matches.season })
      .from(matches)
      .where(and(played, countsForPlayers()))
      .groupBy(matches.season),
    db
      .select({
        appearances: playerSeasonStats.appearances,
        assists: playerSeasonStats.assists,
        season: playerSeasonStats.season,
      })
      .from(playerSeasonStats)
      .where(inArray(playerSeasonStats.playerId, playerIds)),
    db
      .select({ name: nameInFront(shownAppearanceName()), slug: persons.slug })
      .from(matchGoals)
      .innerJoin(matches, eq(matches.id, matchGoals.matchId))
      .innerJoin(matchAppearances, eq(matchAppearances.id, matchGoals.assistAppearanceId))
      .leftJoin(players, eq(players.id, matchAppearances.playerId))
      .leftJoin(persons, eq(persons.id, players.personId))
      .where(and(countsForPlayers(), eq(matchGoals.ours, true), eq(matchGoals.ownGoal, false), hisGoal)),
    // The played matches of his seasons, with whether the record counts, for Wedstrijd voor
    // wedstrijd.
    db
      .select({
        competition: matches.competition,
        counted: sql<boolean>`${countsForPlayers()}`.mapWith(Boolean),
        extraTime: matches.extraTime,
        id: matches.id,
        matchDate: matches.matchDate,
        season: matches.season,
      })
      .from(matches)
      .where(played),
    // The matches that leave a goal of ours without a maker, or their result unknown (#2444).
    db
      .select({ competition: matches.competition, goalsFor: matches.goalsFor, season: matches.season })
      .from(matches)
      .leftJoin(
        matchGoals,
        and(
          eq(matchGoals.matchId, matches.id),
          eq(matchGoals.ours, true),
          or(
            eq(matchGoals.ownGoal, true),
            isNotNull(matchGoals.personId),
            isNotNull(matchGoals.playerId),
            isNotNull(matchGoals.appearanceId),
          ),
        ),
      )
      .where(and(inArray(matches.season, seasons), inArray(matches.status, ['played', 'result_unknown'])))
      .groupBy(matches.id, matches.season, matches.goalsFor, matches.competition)
      .having(or(isNull(matches.goalsFor), ne(count(matchGoals.id), matches.goalsFor))),
    // Every goal of ours that is no own goal in a match that counts, with its assist.
    db
      .select({
        assist: matchGoals.assistAppearanceId,
        competition: matches.competition,
        noAssist: matchGoals.noAssist,
        penalty: matchGoals.penalty,
        season: matches.season,
      })
      .from(matchGoals)
      .innerJoin(matches, eq(matches.id, matchGoals.matchId))
      .where(and(played, countsForPlayers(), eq(matchGoals.ours, true), eq(matchGoals.ownGoal, false))),
    // His cards in the matches without a record that counts; a match with one has them there.
    db
      .select({
        ...matchColumns,
        kind: matchUnrecordedCards.kind,
        minute: matchUnrecordedCards.minute,
        stoppage: matchUnrecordedCards.stoppageMinutes,
      })
      .from(matchUnrecordedCards)
      .innerJoin(matches, eq(matches.id, matchUnrecordedCards.matchId))
      .innerJoin(clubs, eq(clubs.id, matches.clubId))
      .where(
        and(
          played,
          not(countsForPlayers()),
          eq(matchUnrecordedCards.ours, true),
          eq(matchUnrecordedCards.personId, personId),
        ),
      )
      .orderBy(asc(matchUnrecordedCards.id)),
    // Every match of the club in his seasons that was or is to be played.
    db
      .select({ competition: matches.competition, season: matches.season, status: matches.status })
      .from(matches)
      .where(and(inArray(matches.season, seasons), ne(matches.status, 'cancelled'))),
    db
      .select({ played: standings.played, season: standings.season })
      .from(standings)
      .where(and(inArray(standings.season, seasons), eq(standings.club, ourClub))),
  ])
  const cardsOf = (id: number) => cards.filter((card) => card.appearanceId === id).map((card) => card.kind)
  const wentOff = new Set(substitutions.map((row) => row.outId))
  const cameOnIds = new Set(cameOn.map((row) => row.inId))
  const tableSeasons = new Map<string, { appearances: number; assists: number; season: string }>()

  // A player can have a row for each competition, and a person two rows in one season.
  for (const row of tables) {
    const found = tableSeasons.get(row.season)

    tableSeasons.set(row.season, {
      appearances: (found?.appearances ?? 0) + row.appearances,
      assists: (found?.assists ?? 0) + row.assists,
      season: row.season,
    })
  }

  const matchOf = (row: {
    clubSlug: string
    competition: Competition
    extraTime: boolean
    goalsAgainst: null | number
    goalsFor: null | number
    home: boolean
    matchDate: string
    matchId: number
    neutral: boolean
    opponent: string
    penaltiesAgainst: null | number
    penaltiesFor: null | number
    round: string
    season: string
    stadium: null | string
  }): CareerMatch => ({
    clubSlug: row.clubSlug,
    competition: row.competition,
    ...(row.extraTime ? { extraTime: true } : {}),
    goalsAgainst: row.goalsAgainst ?? 0,
    goalsFor: row.goalsFor ?? 0,
    home: row.home,
    id: row.matchId,
    matchDate: row.matchDate,
    neutral: row.neutral,
    opponent: row.opponent,
    ...(row.penaltiesFor === null || row.penaltiesAgainst === null
      ? {}
      : { penaltiesAgainst: row.penaltiesAgainst, penaltiesFor: row.penaltiesFor }),
    round: row.round,
    season: row.season,
    stadium: row.stadium,
  })

  return {
    appearances: appearances.map((appearance) => {
      const counted = cardsCounted(cardsOf(appearance.id))

      return {
        cameOn: cameOnIds.has(appearance.id),
        cards: cards
          .filter((card) => card.appearanceId === appearance.id)
          .map(({ kind, minute, stoppageMinutes }) => ({ kind, minute, stoppage: stoppageMinutes })),
        goalsAgainst: appearance.goalsAgainst ?? 0,
        match: matchOf(appearance),
        red: counted.red === 1,
        season: appearance.season,
        starter: appearance.starter,
        substituted: wentOff.has(appearance.id),
        yellow: counted.yellow === 1,
      }
    }),
    assistGivers,
    assists: [
      ...assists.map((assist) => ({
        competition: assist.competition,
        match: matchOf(assist),
        matchId: assist.matchId,
        minute: assist.minute,
        season: assist.season,
        stoppage: assist.stoppage,
      })),
      // One for each assist, so the list adds up to the total.
      ...ownExtra.flatMap(({ assists: number, matchId }) => {
        const match = unplaced.find((row) => row.matchId === matchId)!

        return Array.from({ length: number }, () => ({
          competition: match.competition,
          match: matchOf(match),
          matchId,
          minute: null,
          season: match.season,
          stoppage: null,
          unplaced: true as const,
        }))
      }),
    ],
    clubMatches,
    clubSeasons: clubSeasonsOf(seasons, fixtures, leagueTables, seasonOf(new Date())),
    fromStatsApi: ownExtra.length > 0 || hasStatsApiRecord(appearances.map((appearance) => appearance.source)),
    goals: goals.map((goal) => ({
      competition: goal.competition,
      match: matchOf(goal),
      minute: goal.minute,
      ...(goal.penalty ? { penalty: true } : {}),
      season: goal.season,
      stoppage: goal.stoppage,
    })),
    matchCounts: playedCounts.map(({ played: total, season }) => ({
      ...(gaps.some((row) => row.season === season)
        ? { gapCompetitions: [...new Set(gaps.filter((row) => row.season === season).map((row) => row.competition))] }
        : {}),
      played: total,
      recorded: recordedCounts.find((row) => row.season === season)?.recorded ?? 0,
      season,
      unknownResults: gaps.filter((row) => row.season === season && row.goalsFor === null).length,
      unknownScorers: gaps.filter((row) => row.season === season && row.goalsFor !== null).length,
    })),
    minutes: appearances.map((appearance) => ({
      competition: appearance.competition,
      matchId: appearance.matchId,
      minutes: minutesOf(appearance, [...substitutions, ...cameOn], cards),
      season: appearance.season,
    })),
    players: rows.map(({ previousShirtNumber, season, shirtNumber }) => ({
      previousShirtNumber,
      season,
      shirtNumber,
    })),
    tables: [...tableSeasons.values()],
    teamAssists: teamAssistsOf(
      teamGoals,
      extra.map(({ assists: number, matchId }) => {
        const { competition, season } = unplaced.find((row) => row.matchId === matchId)!

        return { assists: number, competition, season }
      }),
    ),
    ...(unrecorded.length === 0
      ? {}
      : {
          unrecordedCards: unrecorded.map((card) => ({
            kind: card.kind,
            match: matchOf(card),
            minute: card.minute,
            stoppage: card.stoppage,
          })),
        }),
  }
}

/** The items by the key that `keyOf` gives each, in the order they came. */
function groupBy<Key, Item>(items: readonly Item[], keyOf: (item: Item) => Key) {
  const groups = new Map<Key, Item[]>()

  for (const item of items) {
    const key = keyOf(item)
    const group = groups.get(key)

    if (group === undefined) {
      groups.set(key, [item])
    } else {
      group.push(item)
    }
  }

  return groups
}

/**
 * `readEveryPlayerFacts`, kept for five minutes, as a record is saved by hand.
 */
export const getEveryPlayerFacts = cacheFor(5 * 60 * 1000, () => readEveryPlayerFacts())

/** The matches of the club in a season of his, with what the line-ups say about him. */
function clubSeasonOf(
  { clubSeasons }: PlayerSeasonFacts,
  season: string,
  recorded: number,
  onPitch: number,
): PlayerSeason['club'] {
  const club = clubSeasons?.find((row) => row.season === season)

  return club === undefined ? undefined : { ...club, absent: Math.max(0, recorded - onPitch), recorded }
}

/**
 * The matches of the club per season, from all its matches that are not cancelled and the rows
 * of the league table. The table counts the league matches that were played, so where it counts
 * more than we have, we don't know every match of the season.
 */
function clubSeasonsOf(
  seasons: readonly string[],
  fixtures: readonly { competition: Competition; season: string; status: MatchStatus }[],
  tables: readonly { played: number; season: string }[],
  current: string,
): ClubSeason[] {
  return seasons.map((season) => {
    const inSeason = fixtures.filter((match) => match.season === season)
    const played = inSeason.filter(({ status }) => status === 'played' || status === 'result_unknown')
    const league = played.filter(({ competition }) => countsFor(competition, 'league')).length
    const counted = tables.find((row) => row.season === season)?.played ?? 0

    return {
      ...(season !== current && counted > league
        ? { missingLeague: { played: counted, unknown: counted - league } }
        : {}),
      played: played.length,
      season,
      toPlay: inSeason.filter(({ status }) => status === 'scheduled' || status === 'postponed').length,
    }
  })
}

/**
 * What was read, kept to the matches of one competition (#1103). The table of Wikipedia has no
 * split by competition: `playerSeasonsOf` leaves what it fills out for a season that has it.
 */
function inCompetition(facts: PlayerSeasonFacts, only: readonly Competition[]): PlayerSeasonFacts {
  return {
    ...facts,
    appearances: facts.appearances.filter(({ match }) => only.includes(match.competition)),
    assists: facts.assists.filter((assist) => assist.competition !== undefined && only.includes(assist.competition)),
    goals: facts.goals.filter((goal) => goal.competition !== undefined && only.includes(goal.competition)),
    minutes: facts.minutes.filter(({ competition }) => only.includes(competition)),
    ...(facts.unrecordedCards === undefined
      ? {}
      : { unrecordedCards: facts.unrecordedCards.filter(({ match }) => only.includes(match.competition)) }),
  }
}

/**
 * The minutes of a season, of the matches in which we know them; `undefined` when there are
 * matches and we know them in none.
 */
function knownMinutes(rows: PlayerSeasonFacts['minutes']) {
  return rows.length > 0 && rows.every((row) => row.minutes === undefined)
    ? undefined
    : rows.reduce((total, row) => total + (row.minutes ?? 0), 0)
}

/**
 * The minutes of one appearance, by `minutesPlayed`, the calculation of Spelers › Cijfers. The
 * rules of a record need only his own part of it: his place in the line-up, the substitutions
 * that take him off or bring him on, with the other player of each, and his cards.
 */
function minutesOf(
  appearance: { extraTime: boolean; id: number; starter: boolean },
  substitutions: readonly MatchRecord['substitutions'][number][],
  cards: readonly MatchRecord['cards'][number][],
) {
  const own = substitutions.filter(({ inId, outId }) => inId === appearance.id || outId === appearance.id)
  const others = new Set(own.flatMap(({ inId, outId }) => [inId, outId]).filter((id) => id !== appearance.id))
  const entry = (id: number, starter: boolean) => ({
    captain: false,
    id,
    name: '',
    ours: true,
    shirtNumber: null,
    starter,
  })

  return minutesPlayed(
    {
      appearances: [entry(appearance.id, appearance.starter), ...[...others].map((id) => entry(id, false))],
      cards: cards.filter((card) => card.appearanceId === appearance.id),
      goals: [],
      incidents: [],
      opponentComplete: false,
      status: 'bezig',
      substitutions: own,
    },
    appearance,
    appearance.id,
  )
}

/** How he played the matches he was on the pitch in, each counted once (see `PlayedHow`). */
function playedHowOf(onPitch: readonly SeasonAppearance[]): PlayedHow {
  const how: PlayedHow = { cameOn: 0, sentOff: 0, substituted: 0, whole: 0 }

  for (const appearance of onPitch) {
    how[playedPartOf(appearance)] += 1
  }

  return how
}

/** The goals of the team counted per season and competition (see `teamAssists`). */
function teamAssistsOf(
  goals: readonly {
    assist: null | number
    competition: Competition
    noAssist: boolean
    penalty: boolean
    season: string
  }[],
  extra: readonly { assists: number; competition: Competition; season: string }[],
): TeamAssists[] {
  const found = new Map<string, TeamAssists>()

  for (const { assist, competition, noAssist, penalty, season } of goals) {
    const key = `${season}|${competition}`
    const row = found.get(key) ?? { assisted: 0, competition, goals: 0, known: 0, season }

    if (assist !== null) {
      row.known += 1
    }
    if (!penalty && !noAssist) {
      row.goals += 1
      row.assisted += assist === null ? 0 : 1
    }
    found.set(key, row)
  }

  // An assist of which we don't know the goal counts as one of a goal (#2840). Its match has
  // that goal, so its row is there.
  for (const { assists, competition, season } of extra) {
    const row = found.get(`${season}|${competition}`)

    if (row !== undefined) {
      row.assisted += assists
      row.known += assists
    }
  }

  return [...found.values()]
}

/** How many matches add nothing to the minutes of the season, left out when none. */
function unknownMinutesOf(rows: PlayerSeasonFacts['minutes']) {
  const unknownMinutes = rows.filter((row) => row.minutes === undefined).length

  return unknownMinutes === 0 ? {} : { unknownMinutes }
}

/**
 * His cards in the matches of a season without a record that counts, one entry for each such
 * match, as `cardsCounted` counts them.
 */
function unrecordedCardsIn({ unrecordedCards = [] }: PlayerSeasonFacts, season: string) {
  const kinds = new Map<number, AppearanceCard['kind'][]>()

  for (const { kind, match } of unrecordedCards) {
    if (match.season === season) {
      kinds.set(match.id, [...(kinds.get(match.id) ?? []), kind])
    }
  }

  return [...kinds.values()].map((found) => {
    const { red, yellow } = cardsCounted(found)

    return { red: red === 1, yellow: yellow === 1 }
  })
}

const keptSeasonFacts = playerCache((personId) => readPlayerSeasonFacts(Number(personId)))

/**
 * The seasons of a person, the newest first (see `playerSeasonsOf`). `cache` lets the blocks of
 * one page share a single reading per request. It throws when the database fails, and the
 * block that asks logs it and leaves itself out.
 */
export const loadPlayerSeasons = cache(async (personId: number): Promise<PlayerSeason[]> => {
  return playerSeasonsOf(await loadPlayerSeasonFacts(personId))
})

/**
 * What was read for a person, kept in memory for a while (`player-cache.ts`): the seasons and
 * the side column of his page (#1086) are worked out from the same reading.
 */
export const loadPlayerSeasonFacts = cache((personId: number): Promise<PlayerSeasonFacts> => {
  return keptSeasonFacts(String(personId))
})
