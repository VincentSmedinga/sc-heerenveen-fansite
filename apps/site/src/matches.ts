import type { FormResult, TopScorersTableMatch } from '@fansite/design-system'

import {
  hasEditedMatches,
  listAllMatchDays,
  listAllMatches,
  listAllMatchGoals,
  listAllStaff,
  listClubStandings,
  listGroupStandings,
  listLeagueResults,
  listMatchDataSources,
  listMatchSeasons,
  listPersonBirthDates,
  listPersonSeasons,
  listPersonTraits,
  listReportSeasons,
  listSeasonAnnouncements,
  listSeasonFormations,
  listSeasonMatches,
  listSeasonStandings,
  listSquadCompleteness,
  listSquadPeople,
  listStaffInSeason,
  listStandingsSeasons,
  listWikipediaPages,
  type PublicGroupStandingsRow,
  type PublicLeagueResult,
  type PublicMatch,
  type PublicMatchAnnouncement,
  type PublicStaff,
  type PublicStandingsRow,
  type PublicWikipediaPage,
} from '@fansite/db/queries'
import { type Competition, type StandingsCompetition } from '@fansite/db/schema'
import { type PointsPerWin, seasonOf } from '@fansite/db/season'
import { listAwayStadiumMatches } from '@fansite/db/stadiums'
import { isAtHome, isAway } from '@fansite/db/venue'
import { formatNumber } from '@fansite/design-system/number'

import { cacheFor, cacheForKey } from './cache'
import { type CompetitionChoice, competitionWords, countsFor, leagueWords, optionsOf } from './competition'
import { getDatabase } from './database'
import { isKnownEnough } from './known-enough'
import { lastDayOf } from './match-format'
import { letterOf, type MatchResult, resultOf, type Scored } from './match-result'
import { type MatchSource, sourceOf } from './match-sources'
import { leagueTotalsOf } from './milestones'
import { playerHref } from './player-address'
import { type NameParts, personNameParts, personSortName, splitPersonName, textSortName } from './player-name'
import { getNameBook, readNameBook, withTableNames } from './season-names'

/** The name of our own club in the table. */
const ourClub = 'sc Heerenveen'

/**
 * What the counts of the goal scorers need of a match, so that the matches of a season
 * (`PublicMatch`) and those against a club (`PublicClubMatch`) go through the same code.
 */
export type ScoredMatch = Pick<PublicMatch, 'competition' | 'goals' | 'goalsAgainst' | 'goalsFor' | 'status'>

/** Whether a match counts for the choice (see `countsFor` in `competition.ts`). */
const matchCountsFor = (match: Pick<ScoredMatch, 'competition'>, choice: CompetitionChoice) =>
  countsFor(match.competition, choice)

/** Whether a match was played and has a score, so one a card can count. */
export const isPlayedWithScore = <M extends Omit<ScoredMatch, 'goals'>>(
  match: M,
): match is M & { goalsAgainst: number; goalsFor: number; status: 'played' } =>
  match.status === 'played' && match.goalsFor !== null && match.goalsAgainst !== null

/**
 * The choices a page of these matches can make: `all` first, then each of the league, the
 * play-offs, the cup and Europe that has a played match with a score in them. A choice
 * without a match is not offered, and with only one left (just the league, say) the choice
 * would count the same as `all`, so there is nothing to choose and the list is empty.
 */
export function competitionOptionsOf(matches: readonly Omit<ScoredMatch, 'goals'>[]): CompetitionChoice[] {
  const played = matches.filter(isPlayedWithScore)

  return optionsOf(
    (['league', 'playoffs', 'cup', 'europe'] as const).filter((choice) =>
      played.some((match) => countsFor(match.competition, choice)),
    ),
  )
}

/**
 * The competitions a card counts, as the captions of the cards name them: those of the choice
 * that have a played match, because then it is in the numbers. The Eredivisie is always named
 * for `all`, unless the season was played in the Eerste divisie and has no Eredivisie match.
 * The choice `league` has one name (see `leagueWords`): `de competitie` for matches of both
 * leagues. The play-offs are one name, whatever they were for, and the nacompetitie is one of
 * them.
 */
export const competitionNames = (matches: Omit<ScoredMatch, 'goals'>[], choice: CompetitionChoice) => {
  const played = (...among: PublicMatch['competition'][]) =>
    matches.some(
      (match) =>
        among.includes(match.competition) &&
        countsFor(match.competition, choice) &&
        match.status === 'played' &&
        match.goalsFor !== null &&
        match.goalsAgainst !== null,
    )

  if (choice === 'league') {
    return leagueWords((['Eredivisie', 'Eerste divisie'] as const).filter((name) => played(name)))
  }

  const names = [
    ...((played('Eredivisie') || !played('Eerste divisie')) && countsFor('Eredivisie', choice)
      ? ['de Eredivisie']
      : []),
    ...(played('Eerste divisie') ? ['de Eerste divisie'] : []),
    ...(played('KNVB Beker') ? ['de KNVB Beker'] : []),
    ...(played('Johan Cruijff Schaal') ? ['de Johan Cruijff Schaal'] : []),
    ...(played('Champions League') ? ['de Champions League'] : []),
    ...(played('Europacup II') ? ['de Europacup II'] : []),
    ...(played('UEFA Cup') ? ['de UEFA Cup'] : []),
    ...(played('Europa League') ? ['de Europa League'] : []),
    ...(played('Intertoto Cup') ? ['de Intertoto Cup'] : []),
    ...(played(
      'Play-offs Conference League',
      'Play-offs Europa League',
      'Play-offs UEFA Cup',
      'Play-offs Champions League',
      'Nacompetitie',
    )
      ? ['de play-offs']
      : []),
  ]

  return names.length === 0
    ? competitionWords(choice, [])
    : names.length === 1
      ? names[0]
      : `${names.slice(0, -1).join(', ')} en ${names.at(-1)}`
}

/**
 * The choice a page counts with: the one asked for, except that it becomes `all` when the
 * matches have none of that competition, played or not (a season without a cup tie, say). The
 * season picker keeps the choice when it goes to another season, and a season without that
 * value in the switch would otherwise show empty cards with no way back. A season that has
 * matches of the competition keeps the choice, also before one is played.
 */
export const choiceFor = (
  matches: readonly Omit<ScoredMatch, 'goals'>[],
  choice: CompetitionChoice,
): CompetitionChoice => (matches.some((match) => countsFor(match.competition, choice)) ? choice : 'all')

export type MatchData = {
  /**
   * The matches that are drawn and have no opponent yet (#1980). They are not in `matches`,
   * and only the card Programma shows them (see `announcementsAhead`).
   */
  announcements: PublicMatchAnnouncement[]
  /** The head coaches of the season, in the order their periods began. */
  coaches: PublicStaff[]
  /** Whether the editors entered data that Wikipedia has not taken over yet. */
  edited: boolean
  /** The tables of the group stages of the season, one group for each European competition. */
  groupStandings: PublicGroupStandingsRow[]
  matches: PublicMatch[]
  pages: PublicWikipediaPage[]
  season: string
  standings: PublicStandingsRow[]
}

/**
 * The matches of the current season split the way the pages show them, by the moment a match
 * begins and not by its status. `results` is every match that has begun, the newest first, also
 * one whose result isn't known yet. `programme` is every match that has not begun, in the order
 * they are played, and a match that is called off with no new date stays in it until the
 * importer finds one. `previous` is the first of the results and `next` the first match in the
 * programme that has a date, so not one that is called off. The homepage and the matches page
 * both take them from here, so they never disagree on what the next match is. The card
 * Programma also shows the announced matches (`announcementsAhead`), which the homepage and
 * `next` never do.
 */
export type MatchOverview = {
  next: PublicMatch | undefined
  previous: PublicMatch | undefined
  programme: PublicMatch[]
  results: PublicMatch[]
}

/** How long the data of the current season is kept: a new result shows within five minutes. */
const currentSeasonPeriod = 5 * 60 * 1000

/** A season that is over doesn't change, so it is kept for an hour. */
const pastSeasonPeriod = 60 * 60 * 1000

const numberWords = ['nul', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien']

/** A period in words, as "vijf minuten" or "een uur". */
export function describePeriod(period: number): string {
  const minutes = Math.round(period / 60_000)
  const hours = minutes / 60

  if (Number.isInteger(hours)) {
    return hours === 1 ? 'een uur' : `${hours} uur`
  }

  return minutes === 1 ? 'een minuut' : `${numberWords[minutes] ?? minutes} minuten`
}

/**
 * How long a change of the editors takes to show on the public pages, as the beheer words it:
 * "binnen vijf minuten" for the current season and "binnen een uur" for one that is over. It
 * comes from the periods the data is kept for, so the words follow them.
 */
export function describeShowDelay(season: string, now = new Date()): string {
  return `binnen ${describePeriod(season === seasonOf(now) ? currentSeasonPeriod : pastSeasonPeriod)}`
}

async function loadSeason(season: string): Promise<MatchData> {
  const { db } = getDatabase()
  const [matches, announcements, standings, groupStandings, pages, coaches, edited, book] = await Promise.all([
    listSeasonMatches(db, season),
    listSeasonAnnouncements(db, season),
    listSeasonStandings(db, season),
    listGroupStandings(db, season),
    listWikipediaPages(db, season),
    listStaffInSeason(db, 'coach', season),
    hasEditedMatches(db),
    readNameBook(db),
  ])

  return {
    announcements,
    coaches,
    edited,
    groupStandings,
    matches,
    pages,
    season,
    standings: withTableNames(book, standings, { clubs: ['club'], dayOf: (row) => row.validOn }),
  }
}

const currentSeasonData = cacheForKey(currentSeasonPeriod, loadSeason)
const pastSeasonData = cacheForKey(pastSeasonPeriod, loadSeason)

/**
 * The matches, the league table, the Wikipedia pages and the head coaches of one season, the
 * current one when no season is given. Each is asked for that season alone. The cache keeps an
 * entry for every season it is asked for, so the caller asks for a season of `getMatchSeasons`
 * only: a visitor can make up any address. The data of the current season is kept for five
 * minutes, so a visit doesn't cost four queries and a new result shows within five minutes of
 * the import, which runs every hour. A season that is over is kept for an hour.
 */
export function getMatchData(season = seasonOf(new Date())): Promise<MatchData> {
  return season === seasonOf(new Date()) ? currentSeasonData(season) : pastSeasonData(season)
}

/**
 * The results of the league of a season with the clubs under the name they had on the day of
 * the match (see `withTableNames`). The stored results keep the spelling of Wikipedia.
 */
async function loadLeagueResults(season: string) {
  const { db } = getDatabase()
  const [results, book] = await Promise.all([listLeagueResults(db, season), readNameBook(db)])

  return withTableNames(book, results, { clubs: ['homeClub', 'awayClub'], dayOf: (row) => row.playedOn })
}

const currentLeagueResults = cacheForKey(currentSeasonPeriod, loadLeagueResults)
const pastLeagueResults = cacheForKey(pastSeasonPeriod, loadLeagueResults)

const currentFormations = cacheForKey(currentSeasonPeriod, (season) => listSeasonFormations(getDatabase().db, season))
const pastFormations = cacheForKey(pastSeasonPeriod, (season) => listSeasonFormations(getDatabase().db, season))

/** One season of the card "Seizoen voor seizoen": our place, or none without a table. */
export type FinalPlace = {
  /** Whether this is the season that is going on, whose table is not final. */
  now: boolean
  /** Our row of the table, or undefined for a season in which we are not in a table. */
  row:
    | (Pick<PublicStandingsRow, 'goalDifference' | 'played' | 'points' | 'pointsDeducted' | 'position'> & {
        /** The league the table is of: the Eredivisie, or the Eerste divisie in two seasons. */
        competition: StandingsCompetition
      })
    | undefined
  season: string
}

/**
 * Our place after one round, with the points we had then. `missing` says that not every match
 * of this round has a result.
 */
export type PlaceInRound = { missing?: true; points: number; position: number; round: number }

/**
 * Our place in the table of every season from the first season that has a table up to the
 * current one, the oldest first. A season in between without our row is a place with no row (an
 * empty place on the chart), and so is the current season until its table is in. No table at
 * all gives no places. `rows` are our rows (`listClubStandings`), `seasons` the seasons with a
 * table (`listStandingsSeasons`), both oldest first. A season after the current one is left
 * out. The question is for the club of the page, so the page of a club can ask it too.
 */
export function finalPlacesOf(
  rows: readonly (NonNullable<FinalPlace['row']> & { season: string })[],
  seasons: readonly string[],
  current: string,
): FinalPlace[] {
  const first = seasons.filter((season) => season <= current).at(0)

  if (first === undefined) {
    return []
  }

  const places: FinalPlace[] = []

  for (let year = Number(first.slice(0, 4)); year <= Number(current.slice(0, 4)); year++) {
    const season = `${year}/${String(year + 1).slice(2)}`
    const row = rows.find((candidate) => candidate.season === season)

    places.push({
      now: season === current,
      row:
        row === undefined
          ? undefined
          : {
              competition: row.competition,
              goalDifference: row.goalDifference,
              played: row.played,
              points: row.points,
              pointsDeducted: row.pointsDeducted,
              position: row.position,
            },
      season,
    })
  }

  return places
}

/**
 * The results of the league for every club in one season, for the table over the latest
 * matches. They are kept like the data of the season, for five minutes in the current season
 * and for an hour in one that is over, and the page asks for a season of `getMatchSeasons`
 * only.
 */
export function getLeagueResults(season: string): Promise<PublicLeagueResult[]> {
  return season === seasonOf(new Date()) ? currentLeagueResults(season) : pastLeagueResults(season)
}

/**
 * Our formation in each played match of a season that has a finished report with one, for the
 * card Formaties. Kept like the data of the season. The caller asks for a season of
 * `getMatchSeasons` only.
 */
export function getSeasonFormations(season: string) {
  return season === seasonOf(new Date()) ? currentFormations(season) : pastFormations(season)
}

/** The clubs in the Eredivisie, and so the matches in a round and the rounds in a season. */
const eredivisieClubs = 18
const matchesPerRound = eredivisieClubs / 2
const roundsPerSeason = (eredivisieClubs - 1) * 2

type RoundTally = { club: string; goalsAgainst: number; goalsFor: number; name: string; points: number }

/**
 * Our place after each round of a season, for the card "Verloop op de ranglijst" of the theme
 * page Seizoen (see `placePerRoundOf`), or undefined when the season has no such line. Both
 * queries are kept like the data of the season.
 */
export async function getPlacePerRound(season: string) {
  const [data, results, book] = await Promise.all([getMatchData(season), getLeagueResults(season), getNameBook()])

  return placePerRoundOf(results, data.standings, book.identityOf)
}

/**
 * Our place in the Eredivisie after each of the 34 rounds, worked out from the results of every
 * club (`league_results`) with points, goal difference and goals for as the order, then the
 * name from A to Z for clubs that are still level. The line runs to the last round in which we
 * have a result, and is `null` after it. The place after a round counts the results of that
 * round and of the rounds before it: a match that is not played yet does not hold the line up,
 * and counts in its own round once it has a result, so the places of earlier rounds can change.
 * The last place counts every result there is, also of a later round that was played early, so
 * it is the place we have now. A round in which a match has no result has `missing`. Every
 * club is in the table from the first round on, with no points before its first result.
 *
 * `undefined` means the season has no such line: it has no results, no table, a club lost
 * points (the results do not show it), or not one round has the results of all 18 clubs, as in
 * a season whose page lists only our matches. The card is then left out. `standings` is the
 * table of the season, which says whether points were taken off. `identityOf` says which club a
 * name is of (see `NameBook`), because a club that changed its name in the season has two
 * names in the results; without it a name is its own club.
 */
export function placePerRoundOf(
  results: readonly PublicLeagueResult[],
  standings: readonly Pick<PublicStandingsRow, 'pointsDeducted'>[],
  identityOf: (name: string) => string = (name) => name,
): (null | PlaceInRound)[] | undefined {
  if (results.length === 0 || standings.length === 0 || standings.some((row) => row.pointsDeducted > 0)) {
    return undefined
  }

  const tallies = new Map<string, RoundTally>()
  const places: (null | PlaceInRound)[] = []
  const isOurs = (result: PublicLeagueResult) =>
    identityOf(result.homeClub) === ourClub || identityOf(result.awayClub) === ourClub
  const lastRound = Math.max(0, ...results.filter(isOurs).map((result) => result.round))
  let oneComplete = false

  // All clubs start in the table, also one whose first match is still to come. A round with
  // every result has all of them, so the results of the season name them all.
  for (const result of results.toSorted((a, b) => a.round - b.round)) {
    for (const name of [result.homeClub, result.awayClub]) {
      const club = identityOf(name)

      if (!tallies.has(club)) {
        tallies.set(club, { club, goalsAgainst: 0, goalsFor: 0, name, points: 0 })
      }
    }
  }

  const add = (name: string, goalsFor: number, goalsAgainst: number) => {
    const tally = tallies.get(identityOf(name))!

    tally.goalsAgainst += goalsAgainst
    tally.goalsFor += goalsFor
    tally.points += goalsFor > goalsAgainst ? 3 : goalsFor === goalsAgainst ? 1 : 0
  }

  for (let round = 1; round <= roundsPerSeason; round++) {
    const ofRound = results.filter((result) => result.round === round)
    const clubs = new Set(ofRound.flatMap((result) => [result.homeClub, result.awayClub].map(identityOf)))

    const complete = ofRound.length === matchesPerRound && clubs.size === eredivisieClubs

    oneComplete ||= complete

    if (round > lastRound) {
      places.push(null)
      continue
    }

    // The last point of the line also counts what was played early of the rounds after it.
    for (const result of round === lastRound ? results.filter((result) => result.round >= round) : ofRound) {
      add(result.homeClub, result.homeGoals, result.awayGoals)
      add(result.awayClub, result.awayGoals, result.homeGoals)
    }

    const table = [...tallies.values()].sort(
      (a, b) =>
        b.points - a.points ||
        b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst) ||
        b.goalsFor - a.goalsFor ||
        a.name.localeCompare(b.name, 'nl'),
    )
    const index = table.findIndex((tally) => tally.club === ourClub)

    places.push({ points: table[index]!.points, position: index + 1, round, ...(complete ? {} : { missing: true }) })
  }

  return oneComplete && lastRound > 0 ? places : undefined
}

async function loadFinalPlaces(): Promise<FinalPlace[]> {
  const { db } = getDatabase()
  const [rows, seasons] = await Promise.all([listClubStandings(db, ourClub), listStandingsSeasons(db)])

  return finalPlacesOf(rows, seasons, seasonOf(new Date()))
}

/**
 * Our place in the table of every season we have one, for the cards of the theme page Historie
 * (see `finalPlacesOf`). It does not depend on the season of the page. It is kept
 * for five minutes, like the data of the current season, which is in it.
 */
export const getFinalPlaces = cacheFor(currentSeasonPeriod, loadFinalPlaces)

/**
 * What the standings say about our matches, wins and goals in each season we are in a table,
 * for the card Mijlpalen (see `milestonesOf`): the seasons of the Eredivisie with their
 * totals, and apart from them the seasons of the Eerste divisie, which don't count. It is kept
 * for five minutes, like the table of the current season, which is in it.
 */
export const getLeagueTotals = cacheFor(currentSeasonPeriod, async () =>
  leagueTotalsOf(await listClubStandings(getDatabase().db, ourClub)),
)

/**
 * Every match of every season with its goals, for the theme pages that count all seasons: about
 * 1,400 matches, in three queries. It is kept for five minutes, like the data of the current
 * season, which is in it. The page gives each card these matches, so the cards that count one
 * season count all of them.
 */
export const getAllMatches = cacheFor(currentSeasonPeriod, () => listAllMatches(getDatabase().db))

/**
 * Every played match that was not at home, with its stadium, for the card Stadions of Rondom
 * (#2245). It is kept for five minutes, like the data of the current season, which is in it.
 */
export const getAwayStadiumMatches = cacheFor(currentSeasonPeriod, () => listAwayStadiumMatches(getDatabase().db))

/** A match of any season, which has its `season` (`2025/26`). */
export type AllMatch = Awaited<ReturnType<typeof getAllMatches>>[number]

/**
 * The score and the goals of every match of every season, for the list of the goal scorers of
 * all time. One query for all seasons, kept for an hour like a season that is over.
 */
export const getAllTimeMatches = cacheFor(pastSeasonPeriod, () => listAllMatchGoals(getDatabase().db))

/**
 * The seasons in which each person was in the squad, with the source of the row, for the cards
 * on Historie of Spelers that count the squad as the card Selectie does (`squadPersonsOf`). One
 * query for all seasons, kept for an hour.
 */
export const getPersonSeasonSources = cacheFor(pastSeasonPeriod, () => listPersonSeasons(getDatabase().db))

/**
 * The seasons in which each person was in the squad, by the id of the person, each once, for
 * the years a scorer of all time was with the club: every season with a row, whatever its
 * source. It reads `getPersonSeasonSources`, so it costs no query of its own.
 */
export async function getPersonSeasons() {
  const seasons = new Map<number, string[]>()

  // The rows come in the order of the season, so the rows of one season of a person follow
  // each other.
  for (const { personId, season } of await getPersonSeasonSources()) {
    const own = seasons.get(personId) ?? []

    if (own.at(-1) !== season) {
      seasons.set(personId, [...own, season])
    }
  }

  return seasons
}

/**
 * The name and the page of each person who was in a squad, by the id of the person, for the
 * card Meeste seizoenen in de selectie. One query for all persons, kept for an hour.
 */
export const getSquadPeople = cacheFor(
  pastSeasonPeriod,
  async () => new Map((await listSquadPeople(getDatabase().db)).map((person) => [person.personId, person])),
)

/**
 * The chance that the squad of a season is whole, by season, for the cards on Historie of
 * Spelers: the level, for the hatched bars and the dotted line, and the best source and the
 * mark of the editors, for the players they count (`squadPersonsOf`). A season without one is
 * `onbekend`. One query for all seasons, kept for an hour.
 */
export const getSquadCompleteness = cacheFor(
  pastSeasonPeriod,
  async () =>
    new Map(
      (await listSquadCompleteness(getDatabase().db)).map(({ season, ...completeness }) => [season, completeness]),
    ),
)

/**
 * The line and the country of each person who has one, by the id of the person, for the cards
 * Doelpunten per linie and Doelpunten per land. One query for all persons, kept for an hour.
 */
export const getPersonTraits = cacheFor(
  pastSeasonPeriod,
  async () =>
    new Map(
      (await listPersonTraits(getDatabase().db)).map(({ country, line, personId }) => [personId, { country, line }]),
    ),
)

/**
 * The full birth date of each person who has one, by the id of the person, for the ages on the
 * card Records. One query for all persons, kept for an hour.
 */
export const getPersonBirthDates = cacheFor(
  pastSeasonPeriod,
  async () =>
    new Map((await listPersonBirthDates(getDatabase().db)).map(({ birthDate, personId }) => [personId, birthDate])),
)

/**
 * The seasons whose line-ups we have (a report of theirs counts), the oldest first. A
 * report is saved by hand, so the list is kept for five minutes.
 */
export const getReportSeasons = cacheFor(currentSeasonPeriod, () => listReportSeasons(getDatabase().db))

const allMatchSources = cacheFor(pastSeasonPeriod, () => listMatchDataSources(getDatabase().db))

/**
 * Where the matches of all seasons come from, for a page that counts across them, such as the
 * list of the opponents: Wikipedia, the archive of the old fansite, or both.
 */
export async function getMatchSource(): Promise<MatchSource> {
  return sourceOf((await allMatchSources()).map((dataSource) => ({ dataSource })))
}

/**
 * Every head coach and the day and score of every match of every season, for the card
 * "Resultaten per hoofdtrainer" (see `coachResultsOf`). It does not depend on the season of the
 * page. It is kept for five minutes, like the data of the current season, which is in it.
 */
export const getCoachResultData = cacheFor(currentSeasonPeriod, async () => {
  const { db } = getDatabase()
  const [coaches, matchDays] = await Promise.all([listAllStaff(db, 'coach'), listAllMatchDays(db)])

  return { coaches, matchDays }
})

/**
 * The competitions in which a match was played, each once, so a text over all seasons can name
 * the league (see `leagueWords`).
 */
export const getPlayedCompetitions = cacheFor(currentSeasonPeriod, async () => {
  const days = await listAllMatchDays(getDatabase().db)

  return [...new Set(days.filter((day) => day.status === 'played').map((day) => day.competition))]
})

/** Whether the editors entered data that Wikipedia has not taken over yet. */
export const getEditedMatches = cacheFor(currentSeasonPeriod, async () => hasEditedMatches(getDatabase().db))

const matchSeasons = cacheFor(currentSeasonPeriod, async () => listMatchSeasons(getDatabase().db))

/** The played matches in which sc Heerenveen kept a clean sheet, and how many were played. */
export type CleanSheets = {
  /** The matches with no goal against, the newest first. */
  matches: PublicMatch[]
  /** How many matches were played, with a result. */
  played: number
}

/** A played match of the Eredivisie with a score, so with both numbers of goals. */
export type LeagueMatch = PublicMatch & { goalsAgainst: number; goalsFor: number }

/** A score from the side of sc Heerenveen, with the number of matches that ended that way. */
export type ScoreCount = {
  count: number
  goalsAgainst: number
  goalsFor: number
  outcome: ScoreOutcome
}

/** How a played match went for sc Heerenveen: the three colours of a result. */
export type ScoreOutcome = MatchResult

/** One streak: matches in a row that all meet a condition, as it stands now and the longest. */
export type Streak = {
  /** The matches in a row up to the latest match; 0 when the latest match does not meet it. */
  current: number
  /** The name of the streak as the card shows it, such as `Ongeslagen`. */
  label: string
  /** The most matches in a row anywhere in the season. */
  longest: number
}

/** The streaks of sc Heerenveen in the Eredivisie, and the latest matches. */
export type Streaks = {
  /** The latest five matches (fewer when fewer are played), the oldest first. */
  last: { match: LeagueMatch; result: FormResult }[]
  /** How many matches were played, with a score. */
  played: number
  /** The six streaks, in the order the card shows them. */
  streaks: Streak[]
}

/**
 * A player in the list of goal scorers: the goals this season and the place, from 1. `player`
 * is the whole name of the person behind the goals, as the importer kept it, and the name as
 * the match page shows it for a goal without a person. `givenName` and `surname` are its parts
 * for `PlayerName`, as the importer kept them (see `personNameParts`), and a name without a
 * person is split by `splitPersonName`. `id` tells the rows apart: it is what the goals
 * counted for (see `keyOf`).
 */
export type TopScorer = NameParts & {
  goals: number
  /** The page of the player (see `goalHref`), absent when he has none. */
  href?: string | undefined
  id: string
  player: string
  position: number
}

/**
 * The matches of the season in which sc Heerenveen conceded no goal, the newest first, and how
 * many matches were played. `choice` says whether the cup counts (`all`, the default) or the
 * league alone. A match counts on the result of the match, so after extra time on the score
 * after it; a shoot-out is kept apart and never decides this. A match that isn't played, or has
 * no result, counts for neither.
 */
export function cleanSheetsOf(matches: PublicMatch[], choice: CompetitionChoice = 'all'): CleanSheets {
  const played = matches
    .filter(
      (match) =>
        matchCountsFor(match, choice) &&
        match.status === 'played' &&
        match.goalsFor !== null &&
        match.goalsAgainst !== null,
    )
    .reverse()

  return { matches: played.filter((match) => match.goalsAgainst === 0), played: played.length }
}

/** The order of the outcomes in the chart: every win, then every draw, then every loss. */
const outcomeRank: Record<MatchResult, number> = { draw: 1, loss: 2, win: 0 }

/**
 * The counting and the order of `scoreCountsOf`, for any list of played matches with a score:
 * the page of a club counts its meetings (see `meetingsOf` in `opponents.ts`) with it, so both
 * pages show one chart.
 */
export function countScores(results: readonly Scored[]): ScoreCount[] {
  const counts = new Map<string, ScoreCount>()

  for (const result of results) {
    const { goalsAgainst, goalsFor } = result
    const outcome = resultOf(result)
    // A level score that a shoot-out decided is a count of its own, as a win or a loss.
    const key = `${goalsFor}–${goalsAgainst} ${outcome}`
    const known = counts.get(key)

    if (known === undefined) {
      counts.set(key, { count: 1, goalsAgainst, goalsFor, outcome })
    } else {
      known.count += 1
    }
  }

  return [...counts.values()].sort(
    (a, b) =>
      outcomeRank[a.outcome] - outcomeRank[b.outcome] ||
      b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst) ||
      b.goalsFor + b.goalsAgainst - (a.goalsFor + a.goalsAgainst),
  )
}

/** A table of Uitslagen geteld with more rows than this makes the card a long one. */
const scoreRowsMaximum = 12

/**
 * Whether the card Uitslagen geteld cuts its tables: when one of the three, of the wins, the
 * draws or the losses, has more than `scoreRowsMaximum` scores.
 */
export const isLongScoreList = (counts: readonly ScoreCount[]) =>
  (['win', 'draw', 'loss'] as const).some(
    (outcome) => counts.filter((count) => count.outcome === outcome).length > scoreRowsMaximum,
  )

/**
 * Whether these matches, such as every match against one club, have a page with all their
 * scores: when the card over them cuts its tables (see `isLongScoreList`). Only the played
 * matches with a score count, from every competition. The page of a club, its list page and the
 * sitemap all ask this.
 */
export const hasScoreList = (
  matches: readonly (Omit<Scored, 'goalsAgainst' | 'goalsFor'> & {
    goalsAgainst: null | number
    goalsFor: null | number
    status: string
  })[],
) =>
  isLongScoreList(
    countScores(
      matches.filter(
        (match): match is Scored & typeof match =>
          match.status === 'played' && match.goalsFor !== null && match.goalsAgainst !== null,
      ),
    ),
  )

/**
 * The seasons the matches pages and the theme pages can show, the newest first: the seasons
 * that have matches, up to and including the current one. The current season is always in it,
 * also before its first match is in the database, because the page of that season is the base
 * address of the page itself. A season after the current one is left out, because it has no
 * page.
 */
export async function getMatchSeasons(): Promise<string[]> {
  const current = seasonOf(new Date())
  const known = (await matchSeasons()).filter((season) => season < current)

  return [current, ...known].sort().reverse()
}

/**
 * The league of a season, for the cards that count its league matches: the Eerste divisie for a
 * season with a match of it, as in 1991/92 and 1992/93, and otherwise the Eredivisie.
 */
export const leagueOf = (matches: readonly Pick<PublicMatch, 'competition'>[]) =>
  matches.some((match) => match.competition === 'Eerste divisie') ? 'Eerste divisie' : 'Eredivisie'

/**
 * The results of the played matches of the league, for the chart of the season: `W` for a
 * win, `G` for a draw and `V` for a loss, in the order the matches were played (the query gives
 * the matches by date, then by kick-off). A cup tie, a match that isn't played and a match with
 * no score count for nothing. A match that was postponed has no result until it is played (a
 * cancelled one never has), and then it stands where it was played, so the place in the list is
 * the order of the matches and not always the round. The league has no extra time or
 * shoot-out, so the score decides.
 */
export function leagueResultsOf(matches: PublicMatch[]): FormResult[] {
  return playedMatchesOf(matches, 'league').map((match) => letterOf(match))
}

/**
 * The matches that are played and have a score, in the order given: those of the Eredivisie
 * for the choice `league`, and those of the cup as well for `all`. The score is the one after
 * extra time, and a shoot-out is not in it. The result is another matter: a cup tie that a
 * shoot-out decided is a win or a loss (see `resultOf`).
 */
export function playedMatchesOf<T extends PublicMatch>(
  matches: readonly T[],
  choice: CompetitionChoice,
): (LeagueMatch & T)[] {
  return matches.filter(
    (match): match is LeagueMatch & T =>
      matchCountsFor(match, choice) &&
      match.status === 'played' &&
      match.goalsFor !== null &&
      match.goalsAgainst !== null,
  )
}

/**
 * How often each score was played, from the side of sc Heerenveen (our goals first, at home or
 * away), best first: every win, then every draw, then every loss (a level score that a
 * shoot-out decided is among the wins or the losses); in a group by goal difference from large
 * to small, and a goal difference of 1 before one of 3 in the losses too; then by the goals in
 * the match from many to few. The outcome, the goal difference and the number of goals fix the
 * score, so the order is complete. Only played matches with a score
 * count, from every competition the choice counts (see `playedMatchesOf`), and the score is the
 * one after extra time, so a cup tie that a shoot-out decided has a level score. It counts
 * as a win or a loss, apart from the draws with the same score (see `countScores`).
 */
export function scoreCountsOf(matches: PublicMatch[], choice: CompetitionChoice = 'all'): ScoreCount[] {
  return countScores(playedMatchesOf(matches, choice))
}

/** How many of the latest matches the card shows. */
const lastCount = 5

const streakConditions: { counts: (match: LeagueMatch) => boolean; label: string }[] = [
  { counts: (match) => resultOf(match) !== 'loss', label: 'Ongeslagen' },
  { counts: (match) => resultOf(match) === 'win', label: 'Gewonnen' },
  { counts: (match) => resultOf(match) !== 'win', label: 'Zonder winst' },
  { counts: (match) => resultOf(match) === 'loss', label: 'Verloren' },
  { counts: (match) => match.goalsFor > 0, label: 'Gescoord' },
  { counts: (match) => match.goalsAgainst === 0, label: 'Zonder tegendoelpunt' },
]

/**
 * The streaks of sc Heerenveen in the Eredivisie, and in the cup for the choice `all`: six
 * conditions (unbeaten, won, without a win, lost, scored, no goal against), each with the
 * number of matches in a row as it stands now and the longest of the season, and the latest
 * five matches. They come from the score, so from every played match, also the ones whose
 * scorers are not known. With the choice `league` (the default here) a cup tie counts for
 * nothing. A match without a score and a match that isn't played count for nothing. A match
 * that was postponed stands where it was played (see `leagueResultsOf`).
 */
export function streaksOf(matches: PublicMatch[], choice: CompetitionChoice = 'league'): Streaks {
  const played = playedMatchesOf(matches, choice)

  return {
    last: played.slice(-lastCount).map((match) => ({ match, result: letterOf(match) })),
    played: played.length,
    streaks: streakConditions.map(({ counts, label }) => {
      let current = 0
      let longest = 0

      for (const match of played) {
        current = counts(match) ? current + 1 : 0
        longest = Math.max(longest, current)
      }

      return { current, label, longest }
    }),
  }
}

/**
 * The quarters of an hour of a match, as the cards of the theme pages and their tables
 * write them. The dash is an en dash.
 */
export const quarterLabels = ['1–15', '16–30', '31–45', '46–60', '61–75', '76–90'] as const

/** A goal of sc Heerenveen and the match it was scored in. */
export type ExtremeGoal = { goal: ScorerGoal; match: PublicMatch }

/** The matches and the goals people remember of a season, and what they are based on. */
export type Extremes<Match extends PublicMatch = PublicMatch> = {
  /** The match with the biggest loss, or undefined without a loss. */
  biggestLoss: Match | undefined
  /** The match with the biggest win, or undefined without a win. */
  biggestWin: Match | undefined
  /** Our earliest goal, with the stoppage time added to the minute. */
  earliestGoal: ExtremeGoal | undefined
  /** The played matches whose goals are known, so the ones the two goals come from. */
  known: number
  /** Our last goal, up to and with the stoppage time of minute 90. */
  latestGoal: ExtremeGoal | undefined
  /** The match with the most goals of both clubs together. */
  mostGoals: Match | undefined
  /** The played matches with a score that the choice counts. */
  played: number
}

/** The results of the matches in a row of a table, such as "we score first". */
export type FlowRow = {
  drawn: number
  lost: number
  /** The matches in the row. */
  matches: number
  /** The points: a win as the card counts it (see `matchFlowOf`) and one for a draw. */
  points: number
  won: number
}

/** The goals of a season per quarter of an hour, and the matches the count is based on. */
export type GoalsPerQuarter = {
  /** The goals against, in the order of `quarterLabels`. */
  conceded: number[]
  /** Whether one of the matches in the count went to extra time, whose goals are left out. */
  extraTime: boolean
  /** The played matches whose goals are known, so the ones in the count. */
  known: number
  /** The played matches, with or without known goals. */
  played: number
  /** The goals of sc Heerenveen, in the order of `quarterLabels`. */
  scored: number[]
}

export type HomeAway = {
  away: HomeAwayTally
  home: HomeAwayTally
  /**
   * Whether every counted match is a match of the Eredivisie. Only then are the points the
   * points of the table: a cup tie gives none.
   */
  leagueOnly: boolean
  /**
   * How many of the counted matches were played on neutral ground (#1855). They are in neither
   * `home` nor `away`, and in `total`, so the card says so under the table when there is one.
   */
  neutral: number
  /** All the played matches that are counted, neutral ground too: the card of the season. */
  total: HomeAwayTally
}

/** What sc Heerenveen did at home, away or in both, in the played matches that are counted. */
export type HomeAwayTally = {
  /** The matches with no goal against. */
  cleanSheets: number
  drawn: number
  goalsAgainst: number
  goalsFor: number
  /** The goals scored per match, or undefined when there is no match. */
  goalsPerMatch: number | undefined
  lost: number
  played: number
  /** The points: a win as the card counts it (see `homeAwayOf`) and 1 for a draw. */
  points: number
  /** The points per match, or undefined when there is no match. */
  pointsPerMatch: number | undefined
  won: number
}

/** The goals of sc Heerenveen and against it in some of the matches, for the two lines. */
export type LateGoals = {
  /** The goals against. */
  conceded: number
  /** The goals of sc Heerenveen. */
  scored: number
}

/** How the matches of the league went: after the first goal and at half-time. */
export type MatchFlow = {
  /** The matches by the state at half-time, with goals up to 45 and its stoppage time. */
  atHalfTime: { ahead: FlowRow; behind: FlowRow; level: FlowRow }
  /** The matches by who scored first. A 0-0, or a first goal that is unknown, is in neither. */
  firstGoal: { opponent: FlowRow; ours: FlowRow }
  /** The played league matches whose goals are known, so the ones in the count. */
  known: number
  /** The matches that sc Heerenveen did not win after it led at some moment. */
  notWonAfterLead: number
  /** The played league matches, with or without known goals. */
  played: number
  /** The matches in the count whose first goal is unknown: both clubs scored in one minute. */
  unknownFirstGoal: number
  /** The matches that sc Heerenveen won after it trailed at some moment. */
  wonAfterTrailing: number
}

/** A goal as the line of the scorers of a match shows it. */
export type ScorerGoal = PublicMatch['goals'][number]

/** A played match whose score and goals are known, so one that the cards can count. */
type MatchWithGoals = PublicMatch & { goalsAgainst: number; goalsFor: number }

/**
 * The extremes of the Eredivisie this season, from the played matches with a score: the biggest
 * win (the biggest difference in our favour), the biggest loss, and the match with the most
 * goals. They come from the score and so count every played match. Our earliest and our last
 * goal come from the goals, so they count only the matches whose goals are known, and leave
 * out a goal in extra time and one without a minute. An own goal of an opponent is a goal of
 * ours, because `ours` says who profits. When two matches are level, the one played last wins,
 * as the matches are in the order they were played; of two goals at the same minute, the later
 * one in the list. A win needs a difference in our favour, and a loss one against us, so a
 * season of draws has neither. The cup is left out, unless the choice is `all`: then a cup tie
 * counts on its score after extra time.
 */
export function extremesOf<Match extends PublicMatch>(
  matches: Match[],
  choice: CompetitionChoice = 'league',
): Extremes<Match> {
  const played = playedMatchesOf(matches, choice)
  const known = played.filter(hasKnownGoals)
  const difference = (match: PublicMatch) => (match.goalsFor ?? 0) - (match.goalsAgainst ?? 0)
  const total = (match: PublicMatch) => (match.goalsFor ?? 0) + (match.goalsAgainst ?? 0)
  const goals = known.flatMap((match) =>
    match.goals
      .filter((goal) => goal.ours && goal.minute !== null && goal.minute >= 1 && goal.minute <= 90)
      .map((goal): ExtremeGoal => ({ goal, match })),
  )
  const minuteOf = ({ goal }: ExtremeGoal) => (goal.minute ?? 0) + (goal.stoppageMinutes ?? 0)
  const biggestWin = best(played, difference)
  const biggestLoss = best(played, (match) => -difference(match))

  return {
    biggestLoss: biggestLoss !== undefined && difference(biggestLoss) < 0 ? biggestLoss : undefined,
    biggestWin: biggestWin !== undefined && difference(biggestWin) > 0 ? biggestWin : undefined,
    earliestGoal: best(goals, (item) => -minuteOf(item)),
    known: known.length,
    latestGoal: best(goals, minuteOf),
    mostGoals: best(played, total),
    played: played.length,
  }
}

/**
 * The goals of sc Heerenveen and of its opponents per quarter of an hour, in the played matches
 * of the season of which we know the minute of every goal, in the league and, for the choice
 * `all`, the cup. A goal in stoppage time counts in the quarter before it: 45+1 is minute 45
 * and 90+3 is minute 90. A goal after minute 90 is in extra time and is left out. A goal counts
 * for the club that profits, as `ours` says, so an own goal is a goal of the other club. A
 * match counts when it has at least one goal and the minute of each, or when it ended 0-0. A
 * match with a score and no goals (the page named no scorers, or they did not fit the result),
 * and a match with a goal without a minute or with minute 0, which no match has, is left out as
 * a whole. A match that is not played, or has no score, is left out too.
 */
export function goalsPerQuarter(matches: PublicMatch[], choice: CompetitionChoice = 'all'): GoalsPerQuarter {
  const played = matches.filter((match) => matchCountsFor(match, choice) && match.status === 'played')
  const known = played.filter(hasKnownMinutes)
  const scored = quarterLabels.map(() => 0)
  const conceded = quarterLabels.map(() => 0)

  for (const goal of known.flatMap((match) => match.goals)) {
    // Every minute is known here; a goal in extra time is left out.
    if (goal.minute === null || goal.minute > 90) {
      continue
    }

    const counts = goal.ours ? scored : conceded
    const quarter = Math.ceil(goal.minute / 15) - 1

    counts[quarter] = (counts[quarter] ?? 0) + 1
  }

  return {
    conceded,
    extraTime: known.some((match) => match.extraTime),
    known: known.length,
    played: played.length,
    scored,
  }
}

/**
 * Whether a played match that the choice counts has a goal with a minute. A card of the
 * minutes can count none of the matches while this is so: each of them then misses the
 * minute of another goal.
 */
export function hasTimedGoals(matches: PublicMatch[], choice: CompetitionChoice) {
  return matches.some(
    (match) =>
      matchCountsFor(match, choice) &&
      match.status === 'played' &&
      match.goals.some((goal) => goal.minute !== null && goal.minute >= 1),
  )
}

/**
 * The late goals of the matches `goalsPerQuarter` counts: the goals after the 80th minute
 * (`late`) and the goals in stoppage time (`stoppage`), of sc Heerenveen and against it, in the
 * same matches (the league and, for the choice `all`, the cup, with every minute known). A goal
 * after the 80th minute is one from minute 81, so 90+3 and a goal in extra time are in it, and
 * 80 is not. A goal in stoppage time is one with added time (45+1, 90+3 and 105+1), and a goal
 * without added time counts for its minute alone: Wikipedia gives the added time only for some
 * goals, so a goal at 90 with no added time is late and not in stoppage time. A goal counts
 * for the club that profits (`ours`), so an own goal is a goal of the other club. A goal can
 * be in both.
 */
export function lateGoalsOf(
  matches: PublicMatch[],
  choice: CompetitionChoice = 'all',
): { late: LateGoals; stoppage: LateGoals } {
  const late: LateGoals = { conceded: 0, scored: 0 }
  const stoppage: LateGoals = { conceded: 0, scored: 0 }
  const known = matches
    .filter((match) => matchCountsFor(match, choice) && match.status === 'played')
    .filter(hasKnownMinutes)

  for (const goal of known.flatMap((match) => match.goals)) {
    const side = goal.ours ? 'scored' : 'conceded'

    if (goal.minute !== null && goal.minute >= 81) {
      late[side]++
    }

    if (goal.stoppageMinutes !== null && goal.stoppageMinutes > 0) {
      stoppage[side]++
    }
  }

  return { late, stoppage }
}

/**
 * Whether a played match has its goals: it has at least one goal, or it ended 0-0. A match with
 * a score and no goals is one where the page named no scorers, or where they did not fit the
 * result, and it has no minutes to count. A match without a score has none either.
 */
function hasKnownGoals(match: PublicMatch): match is MatchWithGoals {
  return (
    match.goalsFor !== null &&
    match.goalsAgainst !== null &&
    (match.goals.length > 0 || match.goalsFor + match.goalsAgainst === 0)
  )
}

/**
 * Whether a played match has its goals with the minute of every one, so that it can be counted
 * by the minute. Minute 0 is no minute of a match.
 */
function hasKnownMinutes(match: PublicMatch): match is MatchWithGoals {
  return hasKnownGoals(match) && match.goals.every((goal) => goal.minute !== null && goal.minute >= 1)
}

const emptyRow = (): FlowRow => ({ drawn: 0, lost: 0, matches: 0, points: 0, won: 0 })

/**
 * The announcements for Programma: those that have not begun at `now`, by the same rule as a
 * match that is scheduled (see `hasBegun`). One whose competition and round a match has is left
 * out: the editors can add that match before the import drops the announcement.
 */
export function announcementsAhead(
  announcements: readonly PublicMatchAnnouncement[],
  matches: readonly Pick<PublicMatch, 'competition' | 'round'>[],
  now: Date,
): PublicMatchAnnouncement[] {
  const taken = new Set(matches.map((match) => `${match.competition}|${match.round}`))

  return announcements.filter(
    (announced) =>
      !taken.has(`${announced.competition}|${announced.round}`) &&
      !hasBegun({ ...announced, status: 'scheduled' }, now),
  )
}

/**
 * The played matches with a score, counted for home, away and both (a match on neutral ground
 * is in neither home nor away, and in both): those of the Eredivisie
 * for the choice `league` (the default here), and those of the cup as well for `all`. Every
 * number comes from the score, not from the goals per player, so each played match counts. A
 * match that isn't played and a match with no score count for nothing. A win counts
 * `pointsPerWin` points and a draw 1: a card about one season gives what that season gave (see
 * `pointsOfSeason`), and a card over more seasons 3. The cup gives no points, so `leagueOnly`
 * says whether they are the points of the table.
 */
export function homeAwayOf(
  matches: PublicMatch[],
  choice: CompetitionChoice = 'league',
  pointsPerWin: PointsPerWin = 3,
): HomeAway {
  const played = playedMatchesOf(matches, choice)
  const tally = (selection: LeagueMatch[]): HomeAwayTally => {
    const won = selection.filter((match) => resultOf(match) === 'win').length
    const drawn = selection.filter((match) => resultOf(match) === 'draw').length
    const goalsFor = selection.reduce((sum, match) => sum + (match.goalsFor ?? 0), 0)
    const points = won * pointsPerWin + drawn

    return {
      cleanSheets: selection.filter((match) => match.goalsAgainst === 0).length,
      drawn,
      goalsAgainst: selection.reduce((sum, match) => sum + (match.goalsAgainst ?? 0), 0),
      goalsFor,
      goalsPerMatch: selection.length === 0 ? undefined : goalsFor / selection.length,
      lost: selection.length - won - drawn,
      played: selection.length,
      points,
      pointsPerMatch: selection.length === 0 ? undefined : points / selection.length,
      won,
    }
  }

  return {
    away: tally(played.filter(isAway)),
    home: tally(played.filter(isAtHome)),
    leagueOnly: played.every((match) => countsFor(match.competition, 'league')),
    neutral: played.filter((match) => match.neutral).length,
    total: tally(played),
  }
}

/**
 * How the played matches of the league (the Eredivisie or the Eerste divisie) went whose goals
 * are known (the rule of `goalsPerQuarter`), by who scored first and by the state at half-time.
 * The result is the score of the match, as the league has no extra time. The cup and the
 * play-offs do not count. The points of a row count `pointsPerWin` for a win, what the season
 * gave, and 1 for a draw.
 *
 * Who scored first comes from the minutes. If the first goals fall in one minute and both clubs
 * scored in it, the order is unknown, and the match is left out of the first goal (it still
 * counts for half-time). Two goals of one club in the first minute are no problem. A match that
 * ended 0-0 has no first goal. At half-time a goal in minute 45 or in its stoppage time counts,
 * and a goal from minute 46 does not.
 *
 * A match counts as won after trailing, or as not won after leading, only when the goals say
 * the club trailed or led at a moment that does not depend on the order in a minute. Looking at
 * the score after each minute is enough for that: the other order within a minute can only make
 * the score pass through other values in between, never take away one after the whole minute.
 */
export function matchFlowOf(matches: PublicMatch[], pointsPerWin: PointsPerWin = 3): MatchFlow {
  const played = matches.filter((match) => countsFor(match.competition, 'league') && match.status === 'played')
  // The flow reads the order of the goals, so a goal without a minute (the old fansite) says
  // nothing about it: the match is left out, as one without goals.
  const known = played.filter(hasKnownMinutes)
  const flow: MatchFlow = {
    atHalfTime: { ahead: emptyRow(), behind: emptyRow(), level: emptyRow() },
    firstGoal: { opponent: emptyRow(), ours: emptyRow() },
    known: known.length,
    notWonAfterLead: 0,
    played: played.length,
    unknownFirstGoal: 0,
    wonAfterTrailing: 0,
  }

  for (const match of known) {
    const result = resultOf(match)
    const groups = goalGroups(match.goals)
    const [first] = groups
    let lead = 0
    let led = false
    let trailed = false

    for (const group of groups) {
      lead += group.reduce((sum, goal) => sum + (goal.ours ? 1 : -1), 0)
      led ||= lead > 0
      trailed ||= lead < 0
    }

    if (first !== undefined) {
      const ours = first.filter((goal) => goal.ours).length

      if (ours === first.length) {
        addToRow(flow.firstGoal.ours, result, pointsPerWin)
      } else if (ours === 0) {
        addToRow(flow.firstGoal.opponent, result, pointsPerWin)
      } else {
        flow.unknownFirstGoal += 1
      }
    }

    const atHalfTime = match.goals
      .filter((goal) => goal.minute !== null && goal.minute <= 45)
      .reduce((sum, goal) => sum + (goal.ours ? 1 : -1), 0)

    addToRow(
      atHalfTime > 0 ? flow.atHalfTime.ahead : atHalfTime < 0 ? flow.atHalfTime.behind : flow.atHalfTime.level,
      result,
      pointsPerWin,
    )

    if (trailed && result === 'win') {
      flow.wonAfterTrailing += 1
    }
    if (led && result !== 'win') {
      flow.notWonAfterLead += 1
    }
  }

  return flow
}

/**
 * Splits the matches of a season, in the order the query gives them, into the programme, the
 * results, and the previous and the next match the homepage shows (see `MatchOverview`). A
 * match has begun when its kick-off is past, or, without a kick-off, when its day in Dutch time
 * is over. A match that is called off with no new date has no place in time and stays in the
 * programme. A match that is cancelled will not be played, so it is in the results of its
 * season and never in the programme or the previous or the next match. `now` is the moment of
 * the visit.
 */
export function overviewOf(matches: PublicMatch[], now: Date): MatchOverview {
  const programme = programmeOf(matches, now)
  const results = matches.filter((match) => hasBegun(match, now)).reverse()

  return {
    next: programme.find((match) => match.status !== 'postponed'),
    // A match that is cancelled is in the results of its season, but it was never played, and
    // one without a result has nothing to show as the previous match.
    previous: results.find((match) => match.status !== 'cancelled' && match.status !== 'result_unknown'),
    programme,
    results,
  }
}

/**
 * The matches that have not begun at `now`, in the order they are given: the programme. This is
 * the one rule for what is still to come, shared by Programma and the page of a club. A match
 * that is called off with no new date has no place in time and stays in it, and one that is
 * cancelled is not in it.
 */
export function programmeOf<T extends Pick<PublicMatch, 'dateText' | 'kickoffAt' | 'matchDate' | 'status'>>(
  matches: readonly T[],
  now: Date,
): T[] {
  return matches.filter((match) => !hasBegun(match, now))
}

/**
 * The results of a page in the order its card shows them. The current season has the newest
 * first, because the latest news matters most there. A season that is over is read from its
 * first match to its last, so the oldest comes first. The order follows the season, not the
 * page, and `results` come newest first, as `overviewOf` gives them. `now` is the moment of the
 * visit.
 */
export function resultsOfSeason(results: PublicMatch[], season: string, now: Date) {
  return season === seasonOf(now) ? results : [...results].reverse()
}

/**
 * The competitions in the order a season shows them: the league (the Eredivisie, or the Eerste
 * divisie in the two seasons sc Heerenveen played there), the cup, the Johan Cruijff Schaal,
 * the competitions of Europe of the old matches from the biggest to the summer tournament, the
 * nacompetitie, the play-offs of the UEFA Cup and of the Champions League, and then the
 * competitions that were there before, in the order they had: the play-offs of the
 * Conference League, the Europa League and its play-offs. A season has hardly more than one
 * competition of Europe, so the order among them hardly matters.
 */
export const resultsCardOrder: readonly Competition[] = [
  'Eredivisie',
  'Eerste divisie',
  'KNVB Beker',
  'Johan Cruijff Schaal',
  'Champions League',
  'Europacup II',
  'UEFA Cup',
  'Intertoto Cup',
  'Nacompetitie',
  'Play-offs UEFA Cup',
  'Play-offs Champions League',
  'Play-offs Conference League',
  'Europa League',
  'Play-offs Europa League',
]

/**
 * The results of a season split into one list per competition, for the cards of its page. The
 * lists come in the order of `resultsCardOrder` and keep the order of `results` inside each
 * (see `resultsOfSeason`), and a competition without a result has none.
 */
export function resultsPerCompetition(results: PublicMatch[]) {
  return resultsCardOrder
    .map((competition) => ({
      competition,
      matches: results.filter((match) => match.competition === competition),
    }))
    .filter(({ matches }) => matches.length > 0)
}

/** How long after the kick-off a result may take: later than this we say it isn't there yet. */
const waitForResult = 2 * 60 * 60 * 1000

const dutchDayFormat = new Intl.DateTimeFormat('en-CA', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'Europe/Amsterdam',
  year: 'numeric',
})

/** The goals of our players, and of how many of them we know the scorer. */
export type ScorerGoals = { known: number; total: number }

/**
 * Whether the page should say that the result isn't there yet: the match has no result, and
 * two hours have passed since its kick-off (without a kick-off, its day is over). Within the
 * two hours it is still being played, and the line only shows the time.
 */
export function lacksResult(
  match: Pick<PublicMatch, 'dateText' | 'goalsAgainst' | 'goalsFor' | 'kickoffAt' | 'matchDate' | 'status'>,
  now: Date,
) {
  if (match.status === 'played' && match.goalsFor !== null && match.goalsAgainst !== null) {
    return false
  }
  // A match without a result says so itself ("Uitslag onbekend"), it is not waiting for one.
  if (match.status === 'postponed' || match.status === 'cancelled' || match.status === 'result_unknown') {
    return false
  }
  if (!hasBegun(match, now)) {
    return false
  }

  return match.kickoffAt === null || match.kickoffAt.getTime() + waitForResult <= now.getTime()
}

/**
 * The goals of our players in the played matches of the choice (`total`: the goals we scored,
 * without the own goals of the opponent) and of how many of them we know the scorer
 * (`known`). Every goal of a match without its scorers is in `total` only (#2610).
 */
export function scorerGoalsOf(matches: readonly ScoredMatch[], choice: CompetitionChoice = 'all'): ScorerGoals {
  const counted = matches.filter((match) => matchCountsFor(match, choice) && isPlayedWithScore(match))
  const ours = counted.flatMap((match) => match.goals.filter((goal) => goal.ours))
  const ownGoals = ours.filter((goal) => goal.ownGoal).length

  return {
    known: ours.length - ownGoals,
    total: counted.reduce((sum, match) => sum + (match.goalsFor ?? 0), 0) - ownGoals,
  }
}

/**
 * How many played matches have their scorers, for the line under the list of goal scorers. A
 * match is missing when its result has a goal of ours but the page named no scorers (the import
 * leaves them out when they don't fit the result). A match we didn't score in has nothing to
 * miss, so it is complete.
 */
export function scorersCoverage(
  matches: ScoredMatch[],
  choice: CompetitionChoice = 'all',
): { known: number; played: number } {
  const played = matches.filter((match) => matchCountsFor(match, choice) && match.status === 'played')
  const missing = played.filter((match) => match.goalsFor !== 0 && match.goals.length === 0)

  return { known: played.length - missing.length, played: played.length }
}

/** "We kennen de maker van 16 van de 104 doelpunten." */
export const knownScorersSentence = ({ known, total }: ScorerGoals, scope = '') =>
  total === 1
    ? `We kennen de maker van het ene doelpunt${scope} ${known === 0 ? 'niet' : 'wel'}.`
    : `We kennen de maker van ${formatNumber(known)} van de ${formatNumber(total)} doelpunten${scope}.`

/**
 * The sentence of a season whose scorers we know too few of to rank them (#2610), or
 * undefined when we know enough. The judgement is over the whole season, the matches of
 * `matches`, whatever the choice is. The numbers are those of the choice, which the list
 * shows; when the choice has every scorer, they are those of the season, and the sentence
 * says so.
 */
export function partlyKnownScorers(
  matches: readonly ScoredMatch[],
  choice: CompetitionChoice = 'all',
): string | undefined {
  const season = scorerGoalsOf(matches)

  if (isKnownEnough(season.known, season.total)) {
    return undefined
  }

  const chosen = scorerGoalsOf(matches, choice)

  return chosen.known < chosen.total
    ? knownScorersSentence(chosen)
    : knownScorersSentence(season, ', alle competities samen')
}

/**
 * Three clubs of a table for the card Stand of the homepage and the card of the added-up
 * standings on Historie: sc Heerenveen in the middle, with the club above it and the club below
 * it, so the real positions show. At the top or the bottom of the table sc Heerenveen can't be
 * in the middle, so the three are the first or the last three instead. Without sc Heerenveen in
 * the table it is the first three, and a table of fewer than three clubs is all of it.
 */
export function standingsAround<Row extends { club: string }>(rows: readonly Row[]): Row[] {
  const index = rows.findIndex((row) => row.club === ourClub)
  const start = index === -1 ? 0 : Math.min(Math.max(index - 1, 0), Math.max(rows.length - 3, 0))

  return rows.slice(start, start + 3)
}

/**
 * Whether the league table may be behind: a match of the season has begun and still has no
 * result (`lacksResult`, so the same two hours as the line in Uitslagen). The table comes from
 * the same page as the results, so a missing result is a reason to think it has not caught up
 * either. The page asks this for the current season only.
 */
export function standingsLag(matches: PublicMatch[], now: Date) {
  return matches.some((match) => lacksResult(match, now))
}

/**
 * The goals of sc Heerenveen per player in the matches of a season (the Eredivisie and the cup,
 * or the Eredivisie alone for the choice `league`), for everybody who scored in a match that
 * was played and has a score (`isPlayedWithScore`, as `scorerMatchesOf` does),
 * from the most goals down and from A to Z on the surname when level. Level players share a
 * place (1, 2, 2, 4). A penalty counts. An own goal does not: with `ours` it is the goal of an
 * opponent who scored for us by mistake, and without `ours` it is a player of ours who scored
 * for the opponent, so neither is a goal of the player. A goal of the opponent is not counted
 * either, even for a player with the same name.
 *
 * A goal counts for the person behind it (`personId`), so two titles of one person are one
 * row, and two people with the same surname are two rows. Without a person it counts for the
 * player it is linked to (`playerId`), so a player who has left the squad still has his goals,
 * and without one for the title of the player's Wikipedia page. Without a page it counts for
 * its name as the match page shows it, as a row of its own, so no goal is lost, also when the
 * importer could not look up a title. The name is the one kept for the person, and a goal
 * without a person shows the name of the match page, split by `splitPersonName`. Level players
 * are in order on the family name without its prefix (Joost van Aken stands under the A).
 */
export function topScorersOf(matches: ScoredMatch[], choice: CompetitionChoice = 'all'): TopScorer[] {
  const scorers = new Map<string, { row: Omit<TopScorer, 'position'>; sort: string }>()
  const goals = matches
    .filter((match) => matchCountsFor(match, choice) && isPlayedWithScore(match))
    .flatMap((match) => match.goals)
    .filter((goal) => goal.ours && !goal.ownGoal)

  for (const goal of goals) {
    const key = keyOf(goal)
    const before = scorers.get(key)

    // The name stays the one of the first goal: a goal without a person has the name of its
    // match line, which can differ from goal to goal.
    scorers.set(key, {
      row: { ...(before?.row ?? { id: key, ...scorerLine(goal) }), goals: (before?.row.goals ?? 0) + 1 },
      sort: before?.sort ?? scorerSortName(goal),
    })
  }

  const sorted = [...scorers.values()]
    .sort(
      (a, b) =>
        b.row.goals - a.row.goals ||
        a.sort.localeCompare(b.sort, 'nl') ||
        (a.row.givenName ?? '').localeCompare(b.row.givenName ?? '', 'nl'),
    )
    .map(({ row }) => row)

  return sorted.map((scorer) => ({
    ...scorer,
    position: sorted.findIndex((other) => other.goals === scorer.goals) + 1,
  }))
}

/** How many places the short list of the goal scorers has. */
export const topScorersPlaces = 5

/**
 * The first places of the list of scorers: everyone who stands in the first five places.
 * Players who share a place all show, so a tie for fifth place gives more than five names, and
 * a tie that starts before it (three players in fourth place) keeps all of them. The list is
 * in the order of `topScorersOf`, so these are its first rows.
 */
export const topFiveOf = (scorers: TopScorer[]): TopScorer[] => firstPlacesOf(scorers, topScorersPlaces)

/** Everyone who stands in the first `places` places, with all who share the last of them. */
export const firstPlacesOf = (scorers: TopScorer[], places: number): TopScorer[] =>
  scorers.filter((scorer) => scorer.position <= places)

export type Attendance<T extends AttendanceMatch = PublicMatch> = {
  /** The mean of the known numbers above 0, rounded to a whole number. */
  average: number | undefined
  /** The first match with the largest number. */
  highest: AttendanceSlot<T> | undefined
  /** How many places have a number above 0. */
  known: number
  /** The top of the scale: the last of `ticks`, or 0 without a number above 0. */
  max: number
  slots: AttendanceSlot<T>[]
  /**
   * The values for the lines and numbers at the side: at most three, in equal steps of a
   * multiple of `attendanceStep`, from one step to `max`.
   */
  ticks: number[]
}

/** What the count of the visitors reads of a match; both public match types have it. */
export type AttendanceMatch = Pick<PublicMatch, 'attendance' | 'competition' | 'home' | 'neutral' | 'status'>

/** One place of the chart of the visitors: a home match, and how many came to it. */
export type AttendanceSlot<T extends AttendanceMatch = PublicMatch> = {
  /** `null` when the number is not known, `0` for a match without an audience. */
  attendance: null | number
  match: T
}

/** A player who scored three or more goals in a match, or two, and how often it happened. */
export type MultiGoalScorer = NameParts & {
  /** The page of the player (see `goalHref`). */
  href?: string | undefined
  /** What tells the player from the others, as in `TopScorer`. */
  id: string
  player: string
  /** The number of matches in which the player did it. */
  times: number
}

/** The players who share a place in the list of scorers, with the goals each of them has. */
export type ScorerPlace = {
  goals: number
  /** The players of the place, in the order of the list: the surname, then the given name. */
  players: [ScorerOfPlace, ...ScorerOfPlace[]]
  position: number
}

/** The goals that stand out, for the card Bijzondere doelpunten. */
export type SpecialGoals = {
  /** The players with two goals in a match, and not three, the most often first. */
  doubles: MultiGoalScorer[]
  /** The goals of sc Heerenveen in the counted matches, own goals of opponents included. */
  goalsFor: number
  /** The players with three or more goals in a match, the most often first. */
  hattricks: MultiGoalScorer[]
  /** The counted matches: played, and with their goals known. */
  known: number
  /** The own goals of players of ours, which are goals for the opponent. */
  ownGoalsAgainst: number
  /** The own goals of players of the opponent, which are goals for us. */
  ownGoalsFor: number
  /** The goals of sc Heerenveen from a penalty. */
  penalties: number
  /** The played matches of the choice, counted or not. */
  played: number
}

/** A player of a place, with the goals per match and the matches scored in, when known. */
type ScorerOfPlace = TopScorer & {
  goalsPerMatch?: string
  matches?: TopScorersTableMatch[]
  /** The way to all his goals, under an opened row (#2525). */
  matchesLink?: { href: string; label: string }
}

/**
 * What a goal counts for: the person behind it, else the player it is linked to, else the
 * Wikipedia page of its player, or else the name the page shows. The first three are what the
 * importer found out; the name is the last resort, so a goal is never lost.
 */
export function keyOf(goal: ScorerGoal): string {
  if (goal.personId !== null) {
    return `person:${goal.personId}`
  }
  if (goal.playerId !== null) {
    return `id:${goal.playerId}`
  }

  return goal.playerPage === null ? `name:${goal.player}` : `page:${goal.playerPage}`
}

/**
 * The name of a scorer as a row of a list shows it: the whole name and its parts, from the name
 * the importer kept of the person. A goal without a person (no article, or not looked up yet)
 * has only the name of the match page, which `splitPersonName` splits.
 */
export function scorerLine(goal: ScorerGoal): NameParts & { href?: string | undefined; player: string } {
  const parts = personNameParts(goal)
  const href = goalHref(goal)

  if (parts === undefined) {
    return { player: goal.player, ...splitPersonName(goal.player), ...(href === undefined ? {} : { href }) }
  }

  return {
    player: [parts.givenName, parts.surname].filter((part) => part !== undefined && part !== '').join(' '),
    ...parts,
    ...(href === undefined ? {} : { href }),
  }
}

/**
 * The page of the player of a goal of sc Heerenveen: only one of our own goals has one, as only
 * one of our players has a page. A goal of the opponent, and a goal without a person with a
 * page, has none, so the name stays plain text.
 */
export const goalHref = (goal: Pick<ScorerGoal, 'ours' | 'personSlug'>) =>
  goal.ours ? playerHref(goal.personSlug) : undefined

/**
 * Whether a match has begun at `now`: its kick-off is past, or, without a kick-off, its day in
 * Dutch time is over (it counts as not begun until the end of that day, and a weekend until the
 * end of its last day). A match that is played
 * has begun whatever the clock says, and one that is called off with no new date never has.
 * A match that is cancelled is over: it is in the results and never in the programme.
 */
export function hasBegun(match: Pick<PublicMatch, 'dateText' | 'kickoffAt' | 'matchDate' | 'status'>, now: Date) {
  if (match.status === 'played' || match.status === 'cancelled' || match.status === 'result_unknown') {
    return true
  }
  if (match.status === 'postponed') {
    return false
  }

  return match.kickoffAt === null
    ? dutchDayFormat.format(now) > lastDayOf(match.dateText, match.matchDate)
    : match.kickoffAt <= now
}

/**
 * The scorers per place, for the short forms of the table, so players with the same goals share
 * a row. It keeps the order of the list it gets (`topScorersOf` or `topFiveOf`: the place, then
 * the surname, then the given name), so the places are in order and the players in a place too.
 * Each place has at least one player, so a list of four places gives four rows.
 */
export function scorersByPlace(scorers: TopScorer[]): ScorerPlace[] {
  const places: ScorerPlace[] = []

  for (const scorer of scorers) {
    const last = places.at(-1)

    if (last?.position === scorer.position) {
      last.players.push(scorer)
    } else {
      places.push({ goals: scorer.goals, players: [scorer], position: scorer.position })
    }
  }

  return places
}

/**
 * What a list of scorers is put in order by: the family name without its prefix, or the given
 * name of a person without one, or the surname of the name of the match page for a goal without
 * a person.
 */
export function scorerSortName(goal: ScorerGoal): string {
  return personNameParts(goal) === undefined ? textSortName(goal.player) : personSortName(goal)
}

/**
 * The goals that stand out in the played matches of the season whose goals are known (a match
 * with a score and no goals is left out), in the league and, for the choice `all`, the cup. A
 * match counts on its goals, so a goal in extra time counts, and a shoot-out has no goals at
 * all.
 *
 * A hattrick is three or more goals by one player in one match, a double (a "dubbelslag") is
 * exactly two. A player who scored a hattrick in a match is not also in the doubles of that
 * match, but another match can give him a double. A penalty counts as a goal of the player; an
 * own goal does not, for anybody. A goal without a minute (0) is still a goal. Players are told
 * apart as in `topScorersOf`: by person, else by player, else by Wikipedia page, else by name.
 *
 * The penalties are the goals of sc Heerenveen that came from a penalty, out of all the goals
 * of sc Heerenveen: the goals of the opponent are not counted, and neither are their penalties.
 * An own goal is counted on the side that profits, as `ours` says, so `ownGoalsFor` is the
 * number of times an opponent scored in his own goal and `ownGoalsAgainst` the number of times
 * a player of ours did.
 */
export function specialGoalsOf(matches: PublicMatch[], choice: CompetitionChoice = 'all'): SpecialGoals {
  const counted = matches.filter((match) => matchCountsFor(match, choice) && match.status === 'played')
  const known = counted.filter(hasKnownGoals)
  const goals = known.flatMap((match) => match.goals)
  const hattricks = new Map<string, { row: MultiGoalScorer; sort: string }>()
  const doubles = new Map<string, { row: MultiGoalScorer; sort: string }>()

  for (const match of known) {
    const perPlayer = new Map<string, { goals: number; scorer: ScorerGoal }>()

    for (const goal of match.goals.filter((item) => item.ours && !item.ownGoal)) {
      const before = perPlayer.get(keyOf(goal))

      perPlayer.set(keyOf(goal), { goals: (before?.goals ?? 0) + 1, scorer: goal })
    }

    for (const [key, { goals: count, scorer }] of perPlayer) {
      const target = count >= 3 ? hattricks : count === 2 ? doubles : undefined

      const before = target?.get(key)

      target?.set(key, {
        row: { ...(before?.row ?? { id: key, ...scorerLine(scorer) }), times: (before?.row.times ?? 0) + 1 },
        sort: before?.sort ?? scorerSortName(scorer),
      })
    }
  }

  const inOrder = (people: Map<string, { row: MultiGoalScorer; sort: string }>) =>
    [...people.values()]
      .sort(
        (a, b) =>
          b.row.times - a.row.times ||
          a.sort.localeCompare(b.sort, 'nl') ||
          (a.row.givenName ?? '').localeCompare(b.row.givenName ?? '', 'nl'),
      )
      .map(({ row }) => row)

  return {
    doubles: inOrder(doubles),
    goalsFor: goals.filter((goal) => goal.ours).length,
    hattricks: inOrder(hattricks),
    known: known.length,
    ownGoalsAgainst: goals.filter((goal) => !goal.ours && goal.ownGoal).length,
    ownGoalsFor: goals.filter((goal) => goal.ours && goal.ownGoal).length,
    penalties: goals.filter((goal) => goal.ours && goal.penalty).length,
    played: counted.length,
  }
}

function addToRow(row: FlowRow, result: MatchResult, pointsPerWin: PointsPerWin) {
  row.matches += 1

  if (result === 'win') {
    row.won += 1
    row.points += pointsPerWin
  } else if (result === 'draw') {
    row.drawn += 1
    row.points += 1
  } else {
    row.lost += 1
  }
}

/** The item with the highest score, and the last of them when some are level. */
function best<T>(items: T[], score: (item: T) => number): T | undefined {
  return items.reduce<T | undefined>(
    (top, item) => (top === undefined || score(item) >= score(top) ? item : top),
    undefined,
  )
}

/**
 * The goals of a match in the order of the clock, in groups of goals in the same minute. The
 * order of the goals in the data is the order of the Wikipedia page, with the goals of the home
 * club and the away club in separate fields, so it is not the order of the play. A goal in the
 * stoppage time of a half is after one in the minute itself (45 is before 45+1). Goals in one
 * group have no known order between them.
 */
function goalGroups(goals: ScorerGoal[]): ScorerGoal[][] {
  const clock = (goal: ScorerGoal) => [goal.minute ?? 0, goal.stoppageMinutes ?? 0] as const
  const sorted = [...goals].sort((a, b) => clock(a)[0] - clock(b)[0] || clock(a)[1] - clock(b)[1])
  const groups: ScorerGoal[][] = []

  for (const goal of sorted) {
    const last = groups.at(-1)

    if (last?.[0] !== undefined && clock(last[0]).join() === clock(goal).join()) {
      last.push(goal)
    } else {
      groups.push([goal])
    }
  }

  return groups
}

export const attendanceStep = 5000

/** The share of the home matches of a season we need a number of before it has an average. */
const knownShare = 3 / 4

/** The chart of the average attendance of each season: its rows and its scale. */
export type AttendanceBySeason = Pick<Attendance, 'max' | 'ticks'> & { rows: SeasonCrowd[] }

/**
 * What the card Toeschouwers of all seasons shows: the match with the most visitors, home,
 * away or on neutral ground, and the home match with the most, and the average at home. A
 * match without a number, or
 * one without an audience, counts for nothing, so `known` is the number of matches the figures
 * come from.
 */
export type AttendanceRecords<T extends AttendanceMatch = PublicMatch> = {
  /** The average at the home matches with a number, or undefined without one. */
  average: number | undefined
  /** The home matches with a number, so the ones the average comes from. */
  homeKnown: number
  /** The played matches the choice counts, with a number. */
  known: number
  /** The match with the most visitors, or undefined without a number. */
  mostEver: T | undefined
  /** The home match with the most visitors, or undefined without a number. */
  mostHome: T | undefined
  /** The played matches the choice counts. */
  played: number
  /** The played matches without a number: a match without an audience has one, 0. */
  unknown: number
}

/** A streak across seasons: how many matches in a row, and the seasons it ran over. */
export type RecordStreak = {
  length: number
  /** The season it began in and the one it ended in, the same for a streak in one season. */
  seasons: { from: string; to: string }
}

/** The visitors of one season in the chart of all seasons. */
export type SeasonCrowd = {
  /** The average at the home matches with an audience, or undefined without a point. */
  average: number | undefined
  /** The played home matches of the choice that had no audience: their number is 0. */
  crowdless: number
  /** The played home matches the choice counts. */
  played: number
  season: string
  /** Whether we know too few of the numbers of those matches (see `attendanceBySeasonOf`). */
  tooFew: boolean
}

/** What the card Records of all seasons shows, and what it is based on. */
export type SeasonRecords = {
  /** The played matches with a score that the choice counts. */
  played: number
  /** How many matches a shoot-out decided, and how many of those we won. */
  shootOuts: { total: number; won: number }
  /** The longest streak without a loss, or undefined without a played match. */
  unbeaten: RecordStreak | undefined
  /** The longest streak without a win, or undefined without a played match. */
  winless: RecordStreak | undefined
}

/** A series of wins in a row for the card Zegereeksen (see `winStreaksOf`). */
export type WinStreak = {
  /** The wins of the series, the oldest first: at least two. */
  matches: (AllMatch & LeagueMatch)[]
  /** Whether the series ends with the latest played match of the choice, so it still runs. */
  running: boolean
}

/**
 * The average attendance at our home matches in each season, for the chart of all seasons, the
 * oldest first: every season of the matches given, also one the choice counts no home match of.
 * A season has an average when we know the number of at least `knownShare` of its played home
 * matches, because with fewer the average says more about the matches we happen to know than
 * about the season. A match without an audience has a number, 0, so it is known, and like in
 * `attendanceOf` it is no part of the average: a season of which every known match had none
 * has no average, and is not one we know too little of.
 */
export function attendanceBySeasonOf(
  matches: readonly (AttendanceMatch & Pick<AllMatch, 'season'>)[],
  choice: CompetitionChoice = 'all',
): AttendanceBySeason {
  const seasons = [...new Set(matches.map((match) => match.season))].toSorted()
  const rows = seasons.map((season): SeasonCrowd => {
    const home = matches.filter(
      (match) =>
        match.season === season && isAtHome(match) && match.status === 'played' && matchCountsFor(match, choice),
    )
    const numbers = home.flatMap((match) => (match.attendance === null ? [] : [match.attendance]))
    const crowds = numbers.filter((number) => number > 0)
    const tooFew = numbers.length < home.length * knownShare

    return {
      average:
        tooFew || crowds.length === 0
          ? undefined
          : Math.round(crowds.reduce((sum, number) => sum + number, 0) / crowds.length),
      crowdless: numbers.length - crowds.length,
      played: home.length,
      season,
      tooFew,
    }
  })

  return { rows, ...attendanceScaleOf(Math.max(0, ...rows.map((row) => row.average ?? 0))) }
}

/**
 * The home matches of a season, in the order given, with their number of visitors: the league
 * only for the choice `league`, the cup and the play-offs as well for `all`. An away match
 * never counts, because that audience is the other club's, and neither does a match on neutral
 * ground (#1855), whose audience is nobody's, or a cancelled match.
 * A match still to be played keeps its place without a number. The average and the largest
 * only count numbers above 0: a match without an audience is not a number, and nor is an
 * unknown one. The scale reaches the largest number (see `attendanceScaleOf`).
 */
export function attendanceOf<T extends AttendanceMatch = PublicMatch>(
  matches: readonly T[],
  choice: CompetitionChoice = 'all',
): Attendance<T> {
  const slots = matches
    .filter((match) => isAtHome(match) && match.status !== 'cancelled' && matchCountsFor(match, choice))
    .map((match) => ({ attendance: match.status === 'played' ? match.attendance : null, match }))
  const counted = slots.filter((slot) => (slot.attendance ?? 0) > 0)
  const largest = Math.max(0, ...counted.map((slot) => slot.attendance ?? 0))

  return {
    average:
      counted.length === 0
        ? undefined
        : Math.round(counted.reduce((sum, slot) => sum + (slot.attendance ?? 0), 0) / counted.length),
    highest: counted.find((slot) => slot.attendance === largest),
    known: counted.length,
    slots,
    ...attendanceScaleOf(largest),
  }
}

/**
 * The attendance records of the played matches the choice counts. Of two matches with the same
 * number, the first one played stays the record.
 */
export function attendanceRecordsOf<T extends AttendanceMatch = PublicMatch>(
  matches: readonly T[],
  choice: CompetitionChoice = 'all',
): AttendanceRecords<T> {
  const played = matches.filter((match) => match.status === 'played' && matchCountsFor(match, choice))
  const counted = played.filter((match) => (match.attendance ?? 0) > 0)
  const home = counted.filter(isAtHome)
  const most = (list: T[]) =>
    list.reduce<T | undefined>(
      (top, match) => (top === undefined || (match.attendance ?? 0) > (top.attendance ?? 0) ? match : top),
      undefined,
    )

  return {
    average:
      home.length === 0
        ? undefined
        : Math.round(home.reduce((sum, match) => sum + (match.attendance ?? 0), 0) / home.length),
    homeKnown: home.length,
    known: counted.length,
    mostEver: most(counted),
    mostHome: most(home),
    played: played.length,
    unknown: played.filter((match) => match.attendance === null).length,
  }
}

/**
 * The records of all seasons for the card Records, from the played matches with a score that
 * the choice counts (see `playedMatchesOf`): the longest run without a loss and without a win,
 * each with its seasons, and how often a shoot-out decided a match, and how often we won it.
 * The biggest win and loss and the match with the most goals come from `extremesOf`.
 */
export function recordsOf(matches: readonly AllMatch[], choice: CompetitionChoice = 'all'): SeasonRecords {
  const played = playedMatchesOf(matches, choice)
  const shootOuts = played.filter((match) => match.penaltiesFor !== null && match.penaltiesAgainst !== null)

  return {
    played: played.length,
    shootOuts: { total: shootOuts.length, won: shootOuts.filter((match) => resultOf(match) === 'win').length },
    unbeaten: longestStreak(played, (match) => resultOf(match) !== 'loss'),
    winless: longestStreak(played, (match) => resultOf(match) !== 'win'),
  }
}

/**
 * The series of wins for the card Zegereeksen of Historie (#2013): the record of wins in a row
 * with its nearest rival. They are every series as long as the longest, and when the longest
 * stands alone, also every series of the length after it. A series is at least two wins in a
 * row of the played matches with a score that the choice counts (see `playedMatchesOf`), in the
 * order they were played. A win is what `resultOf` calls one, so a shoot-out won counts, as in
 * `recordsOf` and `streaksOf`; a match without a score counts for nothing, so it breaks no
 * series either. The longest come first, and series of the same length the newest first. Unlike
 * `recordsOf`, which keeps the earlier of two runs of the same length, this gives them all.
 * Without two wins in a row the list is empty.
 */
export function winStreaksOf(matches: readonly AllMatch[], choice: CompetitionChoice = 'all'): WinStreak[] {
  const played = playedMatchesOf(matches, choice)
  const series: (AllMatch & LeagueMatch)[][] = []
  let current: (AllMatch & LeagueMatch)[] = []

  for (const match of [...played, undefined]) {
    if (match !== undefined && resultOf(match) === 'win') {
      current.push(match)
      continue
    }

    if (current.length >= 2) {
      series.push(current)
    }

    current = []
  }

  const lengths = [...new Set(series.map((wins) => wins.length))].toSorted((a, b) => b - a)
  const [longest = 0, next = 0] = lengths
  const shortest = series.filter((wins) => wins.length === longest).length === 1 ? next : longest
  const last = played.at(-1)

  return series
    .filter((wins) => wins.length >= shortest)
    .toReversed()
    .toSorted((a, b) => b.length - a.length)
    .map((wins) => ({ matches: wins, running: wins.at(-1) === last }))
}

/**
 * The scale of a chart of visitors that reaches `largest`: the top (`max`) and the numbers at
 * the side (`ticks`). It takes the smallest step, a multiple of `attendanceStep`, with which
 * three numbers reach `largest`: the chart is too low for more. Without a number above 0 both
 * are empty.
 */
function attendanceScaleOf(largest: number) {
  const step = Math.ceil(largest / (3 * attendanceStep)) * attendanceStep
  const count = step === 0 ? 0 : Math.ceil(largest / step)

  return { max: count * step, ticks: Array.from({ length: count }, (_, index) => (index + 1) * step) }
}

/**
 * The longest run of matches in a row that meet `counts`, with the seasons of its first and its
 * last match. The matches are in the order they were played. Of two runs of the same length the
 * earlier one stays, so the record belongs to the one who set it.
 */
function longestStreak(
  played: readonly (AllMatch & LeagueMatch)[],
  counts: (match: LeagueMatch) => boolean,
): RecordStreak | undefined {
  let best: RecordStreak | undefined
  let length = 0
  let from = ''

  for (const match of played) {
    if (!counts(match)) {
      length = 0
      continue
    }

    if (length === 0) {
      from = match.season
    }

    length += 1

    if (best === undefined || length > best.length) {
      best = { length, seasons: { from, to: match.season } }
    }
  }

  return best
}
