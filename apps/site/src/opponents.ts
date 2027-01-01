import type { StandingsCompetition } from '@fansite/db/schema'
import type { FormResult, PageShortcutsItem } from '@fansite/design-system'

import { listClubNamePeriods, type NamePeriodLine } from '@fansite/db/club-name-periods'
import { normaliseClubName } from '@fansite/db/clubs'
import {
  findClubBySlug,
  findStadiumPlace,
  listAllSquadPages,
  listAllWikipediaPages,
  listClubLastWins,
  listClubMatches,
  listClubNews,
  listClubRecords,
  listSquadPersonIds,
  listStandingsPlaces,
  type PublicClubLastWin,
  type PublicClubMatch,
  type PublicClubRecord,
  type PublicSeasonWikipediaPage,
} from '@fansite/db/queries'
import { pointsPerWinIn, seasonOf } from '@fansite/db/season'
import { listClubStadiumLines, type StadiumLine } from '@fansite/db/stadiums'
import { isAtHome, isAway, type MatchPlace } from '@fansite/db/venue'

import { cacheFor, cacheForKey } from './cache'
import { clubKeysOf } from './club-keys'
import {
  type CompetitionChoice,
  competitionMembers,
  competitionParam,
  competitionValues,
  competitionWords,
  countsFor,
} from './competition'
import { getDatabase } from './database'
import { reasonOf } from './errors'
import { ownListPeriods, stadiumPeriods } from './match-format'
import { compareResults, letterOf, resultOf, type Scored } from './match-result'
import { type Attendance, attendanceOf, type FinalPlace, getFinalPlaces, programmeOf } from './matches'
import { scoreCountsCard } from './matchShortcuts'
import { logFailedPart } from './part-failure'

/**
 * The opponents of sc Heerenveen under Wedstrijden: the list of the clubs and the page of each
 * club with the record against it, for the matches of every season we have. The data is the
 * clubs of `packages/db` (one club is one article of the Dutch Wikipedia, with a fixed slug in
 * the address). This module has the tallies, which need no database, and the cached readings.
 */

/**
 * The record against one club: all the played matches, those at home and those away, and the
 * biggest win and the biggest loss, which are undefined when there is none (a record of draws
 * has neither).
 */
export type ClubSummary = {
  away: Tally
  biggestLoss: Meeting | undefined
  biggestWin: Meeting | undefined
  home: Tally
  /** The matches on neutral ground: in neither `home` nor `away`, and in `total`. */
  neutral: Tally
  total: Tally
}

/** What of a match says whether it counts in a record, and when it was played. */
export type CountableMatch = Pick<
  PublicClubMatch,
  | 'competition'
  | 'dataSource'
  | 'editorEntered'
  | 'goalsAgainst'
  | 'goalsFor'
  | 'id'
  | 'kickoffAt'
  | 'matchDate'
  | 'penaltiesAgainst'
  | 'penaltiesFor'
  | 'previousSources'
  | 'season'
  | 'status'
>

/** A match that counts in a record, of whatever source it was read. */
export type Counted<T extends CountableMatch = CountableMatch> = T & { goalsAgainst: number; goalsFor: number }

/** A match that was played and has a score, so one that counts in a record. */
export type Meeting = PublicClubMatch & { goalsAgainst: number; goalsFor: number }

/** The results of the played matches against a club, or one side of them. */
export type Tally = {
  drawn: number
  goalsAgainst: number
  goalsFor: number
  lost: number
  played: number
  won: number
}

export { clubKeysOf }

/** The address of the page Tegenstanders; the page of a club is this and `/<slug>`. */
export const opponentsPath = '/tegenstanders'

/** How long the readings are kept: a new result shows within five minutes of the import. */
const period = 5 * 60 * 1000

const emptyTally = (): Tally => ({ drawn: 0, goalsAgainst: 0, goalsFor: 0, lost: 0, played: 0, won: 0 })

/**
 * The matches that count in a record, for the choice: those of the Eredivisie alone for
 * `league`, and those of the KNVB Beker as well for `all`. Only a match that was played and has
 * a score counts, and the score is the one after extra time, so a cup tie that a shoot-out
 * decided after a level score is a draw. The order stays as given.
 */
export function meetingsOf<T extends CountableMatch>(matches: readonly T[], choice: CompetitionChoice): Counted<T>[] {
  return matches.filter(
    (match): match is Counted<T> =>
      countsFor(match.competition, choice) &&
      match.status === 'played' &&
      match.goalsFor !== null &&
      match.goalsAgainst !== null,
  )
}

/**
 * What a page of a club says when no match counts for the choice. A club can have matches
 * whose result we don't know (`result_unknown`, issue 2667): then we did play it.
 */
export function noMeetingsSentence(matches: readonly PublicClubMatch[], choice: CompetitionChoice) {
  const unknown = matches.filter(
    (match) => countsFor(match.competition, choice) && match.status === 'result_unknown',
  ).length
  const words = competitionWords(
    choice,
    matches.map((match) => match.competition),
  )

  if (unknown === 0) {
    return choice === 'all'
      ? 'We hebben nog niet tegen deze club gespeeld.'
      : `In ${words} hebben we nog niet tegen deze club gespeeld.`
  }

  const ending = `tegen deze club, maar we kennen de ${unknown === 1 ? 'uitslag' : 'uitslagen'} niet.`

  return choice === 'all' ? `We speelden ${ending}` : `In ${words} speelden we ${ending}`
}

/**
 * How much the page of a club needs before a figure takes a shape (the rule "first a lower
 * limit, then a form" of the page Gegevens tonen). With fewer played matches than
 * `figuresMinimum` the record is a sentence and there is no card Uitslagen geteld; with fewer
 * known crowds the card Toeschouwers says each of them in a sentence. The line of a running
 * average needs `ringMinimum` matches. The played matches are those of the choice of
 * competition.
 */
export const figuresMinimum = 4
export const ringMinimum = 8

/** How many played matches the card Wedstrijden of a club shows on a page. */
export const meetingsPerPage = 10

/** How many pages the played matches take: at least one, so a club with none has a page. */
export const meetingPageCount = (meetings: readonly unknown[]) =>
  Math.max(1, Math.ceil(meetings.length / meetingsPerPage))

/** The played matches of one page (counting from 1), in the order given: the newest first. */
export const meetingsOnPage = <T>(meetings: readonly T[], page: number) =>
  meetings.slice((page - 1) * meetingsPerPage, page * meetingsPerPage)

/** The id of the heading of the card "De plek van <club> en de onze". */
export const clubPlacesId = 'plek-in-de-competitie'

/**
 * The links in the bar "Op deze pagina:" of the page of a club: one to each card the page has,
 * in the order of a narrow screen, which is the screen the bar is for. The ids are those of
 * the headings in `OpponentViews.tsx` (a test checks it). The card Wedstrijden is there with a
 * match to show; the cards of the sidebar follow the page (see `ClubPage`): the figures need a
 * played match and Uitslagen geteld needs `figuresMinimum` of them, the timeline needs
 * `hasTimeline`, Doelpuntenmakers needs `hasClubScorers`, and Stadion needs a stadium,
 * Toeschouwers needs a known number at a home match (`hasClubAttendance`, between the places
 * and Doelpuntenmakers), and Nieuws needs a headline that names the club
 * (between the figures and Stadion). `since` is the first season we have, as on the card.
 */
export function clubShortcutsOf({
  hasAttendance = false,
  hasNews = false,
  hasPlaces = false,
  hasStadium,
  matches,
  played,
  since,
  upcoming,
}: {
  hasAttendance?: boolean
  hasNews?: boolean
  hasPlaces?: boolean
  hasStadium: boolean
  matches: readonly PublicClubMatch[]
  played: number
  since: string
  upcoming: number
}): PageShortcutsItem[] {
  const firstYear = startYearOf(since)

  return [
    ...(played + upcoming > 0 ? [{ href: '#wedstrijden', label: 'Wedstrijden' }] : []),
    ...(played > 0
      ? [
          { href: '#onze-uitslagen', label: 'Onze uitslagen' },
          ...(hasTimeline(matches) && Number.isFinite(firstYear)
            ? [{ href: '#resultaten-sinds', label: `Resultaten sinds ${firstYear}` }]
            : []),
          ...(played >= figuresMinimum ? [{ href: `#${scoreCountsCard.id}`, label: scoreCountsCard.name }] : []),
          ...(hasPlaces ? [{ href: `#${clubPlacesId}`, label: 'Plek in de competitie' }] : []),
          ...(hasAttendance ? [{ href: `#${clubAttendanceId}`, label: 'Toeschouwers' }] : []),
          ...(hasClubScorers(matches) ? [{ href: '#doelpuntenmakers', label: 'Doelpuntenmakers' }] : []),
        ]
      : []),
    ...(hasNews ? [{ href: '#nieuws', label: 'Nieuws' }] : []),
    ...(hasStadium ? [{ href: '#stadion', label: 'Stadion' }] : []),
  ]
}

/**
 * The links in the bar "Op deze pagina:" of the page Tegenstanders, in the order of the cards
 * on a phone: the list, the two rankings, and Laatste zege when the page has the card
 * (it needs the clubs of the Eredivisie, see `LastWinCard`). The ids are those of the headings
 * in `OpponentViews.tsx` (a test checks it).
 */
export function opponentsShortcutsOf(hasLastWin: boolean): PageShortcutsItem[] {
  return [
    { href: '#alle-tegenstanders', label: 'Alle tegenstanders' },
    { href: '#het-makkelijkst', label: 'Het makkelijkst' },
    { href: '#het-moeilijkst', label: 'Het moeilijkst' },
    ...(hasLastWin ? [{ href: '#laatste-zege', label: 'Laatste zege' }] : []),
  ]
}

/** The id of the card "Toeschouwers tegen <club>", for the bar "Op deze pagina". */
export const clubAttendanceId = 'toeschouwers'

/** The visitors at the home matches against a club, oldest first, and the axis labels. */
export type ClubAttendance = Attendance<PublicClubMatch> & {
  /**
   * A season number under the chart, at the middle of the matches of that season. Each is
   * `optional`: the chart leaves some out where it is too narrow for all of them.
   */
  labels: { at: number; optional: true; text: string }[]
}

/** Whether the page of a club has the card Toeschouwers: a home match has a known number. */
export const hasClubAttendance = ({ slots }: ClubAttendance) => slots.some((slot) => slot.attendance !== null)

/** Every how many seasons the chart of the visitors names a season under its bars. */
const attendanceLabelEvery = 5

/**
 * The visitors at our home matches against a club, for the card "Toeschouwers tegen <club>":
 * the played matches at home that the choice counts, the oldest first, so the chart reads from
 * the first season to the last, counted by `attendanceOf` as the card of Rondom counts them.
 * A match that is still to come has no place: only a played match has an audience. `labels`
 * name the first season and then every fifth by the year it began, at the middle of its
 * matches; on a narrow chart `BarChart` shows fewer of them, always with the first.
 */
export function clubAttendanceOf(matches: readonly PublicClubMatch[], choice: CompetitionChoice): ClubAttendance {
  const attendance = attendanceOf(matches.filter((match) => match.status === 'played').toReversed(), choice)
  const labels: ClubAttendance['labels'] = []
  let seasons = 0

  attendance.slots.forEach((slot, index, slots) => {
    if (index > 0 && slots[index - 1]?.match.season === slot.match.season) {
      return
    }

    const end = slots.findIndex((other, at) => at >= index && other.match.season !== slot.match.season)

    if (seasons % attendanceLabelEvery === 0) {
      labels.push({
        at: (index + (end === -1 ? slots.length : end)) / 2,
        optional: true,
        text: String(startYearOf(slot.match.season)),
      })
    }

    seasons += 1
  })

  return { ...attendance, labels }
}

/**
 * How many played matches with a result we need against a club before its page has the card
 * Doelpuntenmakers: with fewer the list says little, and a card with one name is mostly empty.
 */
export const clubScorersMinimum = 5

/**
 * Whether the page of a club has the card Doelpuntenmakers: we played it at least
 * `clubScorersMinimum` times, in all competitions together. It doesn't depend on the choice,
 * so the card doesn't vanish when the visitor switches to the Eredivisie; the list in it does
 * follow the choice.
 */
export const hasClubScorers = (matches: readonly PublicClubMatch[]) =>
  meetingsOf(matches, 'all').length >= clubScorersMinimum

/**
 * The address of the page with every player who scored against a club (#727), without a choice
 * of competition: the page of the club with one word behind it.
 */
export const clubScorersAddress = (slug: string) => `${opponentsPath}/${slug}/doelpuntenmakers`

/** The address of the page with every score against a club (see `hasScoreList`). */
export const clubScoresAddress = (slug: string) => `${opponentsPath}/${slug}/uitslagen`

/**
 * Our matches against a club up to and including `current`, in all competitions, the newest
 * first: those that count (`meetingsOf`), and whether an earlier one was played without a known
 * result. `current` is added from the page itself, so a result that the cached list of the club
 * does not have yet counts as well. A later match never counts, so the page of an old match
 * does not change.
 */
export function meetingsUpTo(matches: readonly CountableMatch[], current: CountableMatch) {
  const earlier = matches.filter((match) => match.id !== current.id && byPlayedOrder(match, current) < 0)

  return {
    meetings: meetingsOf([current, ...earlier.toSorted((a, b) => byPlayedOrder(b, a))], 'all'),
    unknown: earlier.some((match) => match.status === 'result_unknown'),
  }
}

/** What a list of meetings comes to: how many were won, drawn and lost, and the goals. */
export function tallyOf(meetings: readonly Scored[]): Tally {
  const tally = emptyTally()

  for (const meeting of meetings) {
    const { goalsAgainst, goalsFor } = meeting

    tally.played += 1
    tally.goalsFor += goalsFor
    tally.goalsAgainst += goalsAgainst

    const result = resultOf(meeting)

    if (result === 'win') {
      tally.won += 1
    } else if (result === 'draw') {
      tally.drawn += 1
    } else {
      tally.lost += 1
    }
  }

  return tally
}

/** The season of which we have only a few of the league matches. */
export const incompleteSeason = '1991/92'

/**
 * Whether our count against a club can be too low: the club was in the Eerste divisie of
 * `incompleteSeason`, and we don't have both of the league matches against it of that season.
 * `table` are the rows of the league tables and `keys` the names of the club (`clubKeysOf`).
 * It follows from the data, so it is over once the season is complete.
 */
export function missesMeetings(
  table: readonly { club: string; competition: StandingsCompetition; season: string }[],
  keys: ReadonlySet<string>,
  matches: readonly CountableMatch[],
) {
  const inTable = table.some(
    (row) =>
      row.season === incompleteSeason && row.competition === 'Eerste divisie' && keys.has(normaliseClubName(row.club)),
  )
  const counted = meetingsOf(matches, 'all').filter(
    (match) => match.season === incompleteSeason && match.competition === 'Eerste divisie',
  )

  return inTable && counted.length < 2
}

/**
 * The matches against a club that are still to come, for the choice: those of the Eredivisie
 * alone for `league`, all of them for `all`. What is to come is what Programma has (see
 * `programmeOf`), the postponed matches included, and the order is the one of Programma too:
 * by the day and the kick-off, the next one first. The matches are given newest first, as the
 * query has them, so they are turned round.
 */
export function upcomingOf(matches: readonly PublicClubMatch[], choice: CompetitionChoice, now: Date) {
  return programmeOf(matches.filter((match) => countsFor(match.competition, choice)).toReversed(), now)
}

/** How many of the latest meetings the row Laatste wedstrijden shows, and needs. */
const lastCount = 5

/**
 * The results of the latest five meetings from the side of sc Heerenveen, as `W`, `G` and `V`
 * by the score `tallyOf` counts, the oldest first and the newest last, as a `MarkRow` has
 * them. The meetings are given newest first. With fewer than five there is no row: it is
 * undefined, because a row that is half empty reads as a gap.
 */
export function lastResultsOf(meetings: readonly Meeting[]): FormResult[] | undefined {
  if (meetings.length < lastCount) {
    return undefined
  }

  return meetings
    .slice(0, lastCount)
    .map((meeting) => letterOf(meeting))
    .reverse()
}

/** The places of a season on the axis of the card Resultaten sinds: two matches. */
export const timelinePerYear = 2

/** The most matches the line of that card averages over: four seasons of two matches. */
export const timelineWindow = 8

/**
 * How many played matches in the Eredivisie we need against a club before its page has the card
 * Resultaten sinds. It is fewer than the window of the line: a card with fewer matches has bars
 * and no line.
 */
export const timelineMinimum = 4

/** The year a season starts in, `2025/26` being 2025. */
export const startYearOf = (season: string) => Number(season.slice(0, 4))

/**
 * The place of every played match of the Eredivisie against a club on the axis of the card
 * Resultaten sinds, for the choice `league` whatever the visitor chose. The axis starts with
 * the season that starts in `firstYear`: the first season we have matches of, for any club.
 * There are two places for each season up to and including the season of `now` (a season
 * starts on 1 July): the first match of the season on the day, then the second.
 * A place is a result from the side of sc Heerenveen, or `null` when the match was not played,
 * there was none (the club, or we, played in another division) or it is a third match, which
 * the chart cannot show.
 * A match from before that season has no place.
 * The matches may be in any order.
 */
export function timelineOf(matches: readonly PublicClubMatch[], now: Date, firstYear: number): (FormResult | null)[] {
  const lastYear = startYearOf(seasonOf(now))
  const places: (FormResult | null)[] = Array.from(
    { length: Math.max(0, lastYear - firstYear + 1) * timelinePerYear },
    () => null,
  )
  const bySeason = new Map<number, Meeting[]>()

  for (const meeting of meetingsOf(matches, 'league')) {
    const year = startYearOf(meeting.season)

    if (year >= firstYear && year <= lastYear) {
      bySeason.set(year, [...(bySeason.get(year) ?? []), meeting])
    }
  }

  for (const [year, meetings] of bySeason) {
    meetings
      .toSorted((a, b) => a.matchDate.localeCompare(b.matchDate) || a.id - b.id)
      .slice(0, timelinePerYear)
      .forEach((meeting, index) => {
        places[(year - firstYear) * timelinePerYear + index] = letterOf(meeting)
      })
  }

  return places
}

/**
 * Whether the page of a club has the card Resultaten sinds: we played it at least
 * `timelineMinimum` times in the Eredivisie. It doesn't depend on the choice of the page.
 */
export const hasTimeline = (matches: readonly PublicClubMatch[]) =>
  meetingsOf(matches, 'league').length >= timelineMinimum

const difference = (meeting: Meeting) => meeting.goalsFor - meeting.goalsAgainst

/**
 * A name of the own list of names of a club, with when it held and the note the editors wrote
 * with it (see `ownListPeriods`).
 */
export type ClubNameView = { name: string; note?: string | undefined; period?: string | undefined }

/**
 * The names of the own list of a club with their periods and notes, in the order of the list.
 * A club without a list, or with one name, has none: one name says nothing about a change.
 */
export function clubNameViewsOf(own: readonly NamePeriodLine[]): ClubNameView[] {
  if (own.length < 2) {
    return []
  }

  const periods = ownListPeriods(own)

  return own.map((line, index) => ({ name: line.name, note: line.note ?? undefined, period: periods[index] }))
}

/**
 * The text for "Eerder: …" under the name of a club: the names of its own list before the name
 * it has now, each with its period, such as "FC Zwolle t/m 2011/12". The last name of the list
 * is the name of now when it is the name in the heading (`heading`, whatever the capitals,
 * accents and punctuation); when it is another name, the heading comes from the import and
 * every name of the list is earlier. A club without a list, or with one name, has no line.
 */
export function earlierNames(own: readonly NamePeriodLine[], heading: string): string | undefined {
  const views = clubNameViewsOf(own)
  const last = views.at(-1)
  const earlier = last !== undefined && sameName(last.name, heading) ? views.slice(0, -1) : views

  return earlier.length === 0
    ? undefined
    : earlier.map((view) => (view.period === undefined ? view.name : `${view.name} ${view.period}`)).join(', ')
}

/**
 * The record of the meetings, newest first: the total, at home, away and on neutral ground (a
 * match there is in neither home nor away, #1855), and the biggest win
 * and the biggest loss, by the difference in goals and then the number of goals (see
 * `compareResults`). When two are equal, the later one wins, as on the card Uitschieters. A win
 * needs a difference in our favour and a loss one against us.
 */
export function summaryOf(meetings: readonly Meeting[]): ClubSummary {
  // The meetings run from new to old, so of two equal results the newer one keeps its place.
  const win = meetings.reduce<Meeting | undefined>(
    (top, meeting) => (top === undefined || compareResults(meeting, top) < 0 ? meeting : top),
    undefined,
  )
  const loss = meetings.reduce<Meeting | undefined>(
    (top, meeting) => (top === undefined || compareResults(meeting, top) > 0 ? meeting : top),
    undefined,
  )

  return {
    away: tallyOf(meetings.filter(isAway)),
    biggestLoss: loss !== undefined && difference(loss) < 0 ? loss : undefined,
    biggestWin: win !== undefined && difference(win) > 0 ? win : undefined,
    home: tallyOf(meetings.filter(isAtHome)),
    neutral: tallyOf(meetings.filter((meeting) => meeting.neutral)),
    total: tallyOf(meetings),
  }
}

/** Whether two spellings are one name for the importer: capitals and dots do not count. */
const sameName = (a: string, b: string) => normaliseClubName(a) === normaliseClubName(b)

/**
 * A name of the stadium of a club, as Wikipedia wrote it, with the first and the last season
 * (such as "2019/20") of the league matches in which we saw that name. A season is all we know:
 * we visit a club once a season, so the matches say nothing about the day the name changed.
 */
export type Stadium = { firstSeason: string; lastSeason: string; name: string }

/**
 * A line of the card with the stadium of a club: the name, a note that the editors wrote with
 * it, and what it says about the time (see `stadiumPeriods` and `ownListPeriods`).
 */
export type StadiumView = { name: string; note?: string | undefined; period?: string | undefined }

/**
 * The lines of the card with the stadium of a club. A club with home grounds shows its grounds,
 * each with the names its stadium had while the club played there, with the notes of the
 * editors, and nothing of the matches; a club without them shows the names of the matches
 * (`stadiumsOf`).
 */
export function stadiumViewsOf(own: readonly StadiumLine[], matches: readonly PublicClubMatch[]): StadiumView[] {
  if (own.length > 0) {
    const periods = ownListPeriods(own)

    return own.map((line, index) => ({ name: line.name, note: line.note ?? undefined, period: periods[index] }))
  }

  const stadiums = stadiumsOf(matches)
  const periods = stadiumPeriods(stadiums)

  return stadiums.map((stadium, index) => ({ name: stadium.name, period: periods[index] }))
}

/**
 * The key by which two spellings of a stadium count as one name: capitals, the amount of
 * spaces and a hyphen or dash instead of a space make no difference. Nothing else does, so
 * "Stadion Galgenwaard" and "Galgenwaard" stay two names.
 */
const stadiumKey = (name: string) =>
  name
    .normalize('NFC')
    .toLowerCase()
    .replaceAll(/[\s‐-―-]+/g, ' ')
    .trim()

/** The order the matches were played in: the day, then the kick-off, then the import order. */
const byPlayedOrder = (
  a: Pick<PublicClubMatch, 'id' | 'kickoffAt' | 'matchDate'>,
  b: Pick<PublicClubMatch, 'id' | 'kickoffAt' | 'matchDate'>,
) =>
  a.matchDate.localeCompare(b.matchDate) || (a.kickoffAt?.getTime() ?? 0) - (b.kickoffAt?.getTime() ?? 0) || a.id - b.id

/**
 * The names of the stadium of a club in the order we saw them, each with the first and the last
 * season of the matches that had it. The names come from the Eredivisie matches that were
 * played away, where sc Heerenveen visited the club: the stadium of a match is then the one of
 * the club. A cup tie or a play-off can be at a neutral ground, so those do not count (a match
 * with the mark `neutral` is not away, #1855, and `isAway` leaves it out). A match
 * that was stopped counts for where it began, as the match does, so it gives the club's
 * stadium. A match without a stadium is left out.
 *
 * Spellings that only differ in capitals, spaces or hyphens are one name, written as the first
 * match of it wrote it. A name that returns after another is a line of its own, because the
 * list is the order in which we saw them. A club that we never visited gives an empty list.
 */
export function stadiumsOf(matches: readonly PublicClubMatch[]): Stadium[] {
  const stadiums: (Stadium & { key: string })[] = []

  for (const { season, stadium } of meetingsOf(matches, 'league').filter(isAway).toSorted(byPlayedOrder)) {
    const name = stadium?.trim() ?? ''

    if (name === '') {
      continue
    }

    const key = stadiumKey(name)
    const last = stadiums.at(-1)

    if (last?.key === key) {
      last.lastSeason = season
    } else {
      stadiums.push({ firstSeason: season, key, lastSeason: season, name })
    }
  }

  return stadiums.map(({ firstSeason, lastSeason, name }) => ({ firstSeason, lastSeason, name }))
}

/**
 * The points against a club over all seasons: 3 for a win and 1 for a draw, in the cup too, and
 * in a season until 1994/95 as well.
 */
export const pointsOf = (record: { drawn: number; won: number }) => record.won * 3 + record.drawn

/** Whether one of these records counts a match of a season that gave two points for a win. */
export const recordsCountTwoPointSeason = (records: readonly PublicClubRecord[]) =>
  records.some((record) => record.firstPlayedSeason !== null && pointsPerWinIn(record.firstPlayedSeason) === 2)

/**
 * How many played matches a club needs, within the choice of competition, for the lists of the
 * average points. We played most clubs far fewer times in the cup, the play-offs and Europe
 * than in the league, so those choices ask for less. Home and away count the same number as
 * both together.
 */
export const topPointsMinimum: Record<CompetitionChoice, number> = {
  all: 5,
  cup: 3,
  europe: 2,
  league: 5,
  playoffs: 2,
}

/** The goals for minus the goals against. */
export const goalDifference = (record: { goalsAgainst: number; goalsFor: number }) =>
  record.goalsFor - record.goalsAgainst

/** The points not taken: 3 for each played match, minus the points. */
const pointsLost = (record: { drawn: number; played: number; won: number }) => record.played * 3 - pointsOf(record)

/**
 * The order of two clubs with the same points, or the same points per match, as the KNVB
 * orders a table during the season (article 17, without the results between the two, which an
 * opponent of one club has none of): the fewest points lost, then the best goal difference,
 * then the most goals for. Negative when `a` did better, and 0 when nothing but the name tells
 * them apart.
 */
const compareTies = (a: PublicClubRecord, b: PublicClubRecord) =>
  pointsLost(a) - pointsLost(b) || goalDifference(b) - goalDifference(a) || b.goalsFor - a.goalsFor

/**
 * The cards Het makkelijkst and Het moeilijkst: the most points per match first, then the
 * order of `compareTies`. It compares points and matches without dividing, so 7 out of 3 is not
 * the same as 2,33 rounded.
 */
const compareAverages = (a: PublicClubRecord, b: PublicClubRecord) =>
  pointsOf(b) * a.played - pointsOf(a) * b.played || compareTies(a, b)

/** The names of two clubs from A to Z. */
const compareNames = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'nl')

/**
 * What the column Punten of the list sorts each record on, in the order of `records`: a number
 * that is higher for more points, and with the same points for the better of `compareTies`.
 * Records that only their name tells apart get the same number, so the table keeps them in the
 * order it was given, from A to Z, whichever way it sorts.
 */
export function pointsSortValues(records: readonly PublicClubRecord[]) {
  const compare = (a: PublicClubRecord, b: PublicClubRecord) => pointsOf(a) - pointsOf(b) || compareTies(b, a)
  const worstFirst = records.toSorted(compare)

  return records.map((record) => worstFirst.findIndex((other) => compare(other, record) === 0))
}

/**
 * The first places of the clubs that have enough played matches for `choice`, in the order of
 * `compare` and then by name. `clubs` is how many have enough, `played` is the number of
 * matches of all of them, not only of those shown, and `includesTwoPointSeasons` whether one of
 * those matches is of a season that gave two points for a win.
 */
function rankingOf(
  records: readonly PublicClubRecord[],
  choice: CompetitionChoice,
  compare: (a: PublicClubRecord, b: PublicClubRecord) => number,
  length: number,
) {
  const counting = records.filter((record) => record.played >= topPointsMinimum[choice])

  const places: PointsPlace[] = counting
    .toSorted((a, b) => compare(a, b) || compareNames(a, b))
    .slice(0, length)
    .map((record, index) => ({
      name: record.name,
      place: index + 1,
      played: record.played,
      points: pointsOf(record),
      slug: record.slug,
    }))

  return {
    clubs: counting.length,
    includesTwoPointSeasons: recordsCountTwoPointSeason(counting),
    places,
    played: counting.reduce((sum, record) => sum + record.played, 0),
  }
}

/** How many places the card Het makkelijkst shows. */
export const topPointsPlaces = 5

/** A place in the top of the average points per match: the club, its figures, its place. */
export type PointsPlace = { name: string; place: number; played: number; points: number; slug: string }

/**
 * The top 5 of the clubs against which sc Heerenveen took the most points per match, from the
 * records the page already has, so for the choice of the page. The points are the ones of the
 * column Punten (`pointsOf`) and the average is those points per played match. Only a club with
 * at least the `topPointsMinimum` of `choice` in played matches counts, because a club we
 * hardly met would otherwise be on top. The order is that of `compareAverages`, then the name,
 * and every club has a place of its own. With fewer than five clubs that count, it has a place
 * for each of them.
 */
export const topPointsOf = (records: readonly PublicClubRecord[], choice: CompetitionChoice) =>
  rankingOf(records, choice, compareAverages, topPointsPlaces)

/** How many places the card Het moeilijkst shows. */
export const hardestPlaces = 5

/**
 * Where sc Heerenveen played the matches that a card counts: `all`, at home (`home`) or away
 * (`away`). A match on neutral ground is in `all` only (#1855). The cards Het makkelijkst and
 * Het moeilijkst let a visitor choose.
 */
export type Venue = 'all' | 'away' | 'home'

export const venues = ['all', 'home', 'away'] as const

/** The name of the query parameter of the choice Alle, Thuis or Uit on the page of a club. */
export const venueParam = 'waar'

/** The value of each venue in the address; Alle has no parameter. */
const venueValues = { away: 'uit', home: 'thuis' } as const

/**
 * The venue an address asks for with `?waar=`: `thuis` is home and `uit` is away. No parameter
 * and anything else, such as an unknown value or one given twice, is Alle, so a wrong link
 * shows the card as it opens.
 */
export function parseVenue(value: string | string[] | undefined): Venue {
  return value === venueValues.home ? 'home' : value === venueValues.away ? 'away' : 'all'
}

/** The matches played at home or away; all of them for Alle. The order stays as given. */
export const venueMatchesOf = <T extends MatchPlace>(matches: readonly T[], venue: Venue) =>
  venue === 'all' ? [...matches] : matches.filter(venue === 'home' ? isAtHome : isAway)

/**
 * Whether the card has a choice of venue: the matches have both a home match and an away match,
 * whatever their status, since otherwise the choice would do nothing.
 */
export const hasBothVenues = (matches: readonly MatchPlace[]) => matches.some(isAtHome) && matches.some(isAway)

/**
 * The query of the page of a club, without the question mark: the competition, the venue and
 * the page, in that order, each only when it is not the one the page opens with.
 */
export function clubQuery(competition: CompetitionChoice, venue: Venue, page: number) {
  const parameters = new URLSearchParams()

  if (competition !== 'all') {
    parameters.set(competitionParam, competitionValues[competition])
  }
  if (venue !== 'all') {
    parameters.set(venueParam, venueValues[venue])
  }
  if (page > 1) {
    parameters.set('pagina', String(page))
  }

  return parameters.toString()
}

/**
 * The 5 clubs against which sc Heerenveen took the fewest points per match, for the card Het
 * moeilijkst under the top 5. It counts the same clubs (`topPointsMinimum` of `choice`) and
 * the same points, in the order of `compareAverages` the other way round: the lowest average,
 * then the most points lost, the worst goal difference and the fewest goals for. The name still
 * runs from A to Z. With fewer than five clubs that count, it has a place for each of them, so
 * a club can be in this list and in the top 5.
 */
export const hardestOf = (records: readonly PublicClubRecord[], choice: CompetitionChoice) =>
  rankingOf(records, choice, (a, b) => compareAverages(b, a), hardestPlaces)

/** The seasons of the meetings, the newest first, each once. */
export const seasonsOf = (matches: readonly PublicClubMatch[]) =>
  [...new Set(matches.map((match) => match.season))].sort().reverse()

const clubRecords = cacheForKey(period, (key) => {
  const [choice, venue] = key.split(':') as [CompetitionChoice, Venue]
  const only = competitionMembers(choice)

  return listClubRecords(getDatabase().db, {
    ...(only === undefined ? {} : { competition: only }),
    ...(venue === 'all' ? {} : { venue }),
  })
})

/** The club and every match against it, whatever the competition. */
export type ClubPage = {
  club: NonNullable<Awaited<ReturnType<typeof findClubBySlug>>>
  matches: PublicClubMatch[]
  /** The own list of names of the club, which is empty for a club that has none. */
  names: NamePeriodLine[]
  /** The grounds of the club with their names; empty for a club without home grounds. */
  stadiums: StadiumLine[]
}

/**
 * Every club with the record against it, A to Z, for the matches the choice counts. A club
 * without a match of that choice, such as one we only met in the cup with the choice `league`,
 * is not in it. With `venue` only the matches at home or away count. The five choices and
 * three venues are the only keys, so the cache never grows.
 */
export function getClubRecords(choice: CompetitionChoice, venue: Venue = 'all'): Promise<PublicClubRecord[]> {
  return clubRecords(`${choice}:${venue}`)
}

const clubPages = cacheForKey(period, async (slug): Promise<ClubPage | undefined> => {
  const { db } = getDatabase()
  const club = await findClubBySlug(db, slug)

  return club === undefined
    ? undefined
    : {
        club,
        matches: await listClubMatches(db, club.id),
        names: await listClubNamePeriods(db, club.id),
        stadiums: await listClubStadiumLines(db, club.id),
      }
})

/**
 * The place of a stadium (`Groningen`), kept as the page of the club is. The ids come from the
 * programme and not from a visitor, so the cache stays small.
 */
export const getStadiumPlace = cacheForKey(period, (id) => findStadiumPlace(getDatabase().db, Number(id)))

/**
 * One season of the card "De plek van <club> en de onze": both places in the league of that
 * season, which is the Eredivisie unless `competition` says otherwise.
 */
export type ClubPlace = { competition: StandingsCompetition; ours: number; season: string; theirs: number }

/**
 * The seasons in which both sc Heerenveen and the club are in the table of the same league, the
 * newest first, with the two places. `ours` are the places of every season (`getFinalPlaces`),
 * `table` the rows of every club (`listStandingsPlaces`) and `keys` the names of the club
 * (`clubKeysOf`). The season that is going on is left out: its table is not final, and these
 * are the places a season ended in. A season in which the club is not in the table, or we are
 * not, is not in the list.
 */
export function clubPlacesOf(
  ours: readonly FinalPlace[],
  table: readonly { club: string; competition: StandingsCompetition; position: number; season: string }[],
  keys: ReadonlySet<string>,
): ClubPlace[] {
  const places: ClubPlace[] = []

  for (const { now, row, season } of ours) {
    const theirs = table.find((candidate) => candidate.season === season && keys.has(normaliseClubName(candidate.club)))

    if (!now && row !== undefined && theirs !== undefined) {
      places.push({ competition: row.competition, ours: row.position, season, theirs: theirs.position })
    }
  }

  return places.reverse()
}

const standingsPlaces = cacheFor(period, () => listStandingsPlaces(getDatabase().db))

/** The places of every club in every league table, kept for five minutes. */
export const getStandingsPlaces = () => standingsPlaces()

/**
 * The address of the page of the club with that slug, or undefined when it has no page. A read
 * that fails gives no link either, so the page that asks still comes.
 */
export async function clubPageAddress(slug: string): Promise<string | undefined> {
  try {
    return (await isClubSlug(slug)) ? `${opponentsPath}/${slug}` : undefined
  } catch (error) {
    logFailedPart(`Could not read the clubs for ${opponentsPath}/${slug}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * Every club we played, with its name, its other spellings and the day of our last win against
 * it (see `listClubLastWins`). The card Opvallende uitslagen takes the names from it.
 */
export const getClubLastWins = cacheFor(period, () => listClubLastWins(getDatabase().db))

/** One club on the card "Laatste zege": the last win, and how long ago. */
export type LastWinPlace = {
  /** Calendar days from the day of the win to today, or null for a club we never beat. */
  days: null | number
  /** The day of the last win, as `2019-04-21`, or null for a club we never beat. */
  lastWin: null | string
  name: string
  /** The address part of the page of the club, or null for a club that has no page. */
  slug: null | string
}

/** How many clubs besides sc Heerenveen the card "Laatste zege" needs. */
export const lastWinMinimum = 2

const oursKey = normaliseClubName('sc Heerenveen')

/** The whole days from one calendar day (`2019-04-21`) to another, in the order given. */
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)

/**
 * The club with that address part and its matches, or undefined for a slug that no club has.
 * The slug is checked against the clubs that have a match before it is used as a key, because
 * a visitor can make up any address and the cache keeps an entry for every key it is asked for.
 */
export async function getClubPage(slug: string): Promise<ClubPage | undefined> {
  const known = await getClubRecords('all')

  return known.some((record) => record.slug === slug) ? clubPages(slug) : undefined
}

/**
 * The places of the card "Laatste zege" for each choice of Alle, Thuis and Uit: the
 * table and the last wins are cached. All three have the same clubs, so there is a card for
 * all or for none.
 */
export async function getLastWinPlaces(today: string): Promise<Record<Venue, LastWinPlace[]> | undefined> {
  const [table, clubs] = await Promise.all([standingsPlaces(), getClubLastWins()])
  const all = lastWinsOf(table, clubs, today, 'all')

  if (all === undefined) {
    return undefined
  }

  return {
    all,
    away: lastWinsOf(table, clubs, today, 'away') ?? [],
    home: lastWinsOf(table, clubs, today, 'home') ?? [],
  }
}

/** The key of `PublicClubLastWin` that holds the last win for each venue. */
const lastWinKeys = { all: 'lastWin', away: 'lastWinAway', home: 'lastWinHome' } as const

/**
 * The clubs of the newest season in the table, without sc Heerenveen, for the card "Laatste
 * zege": the day of our last win in the Eredivisie against each (`clubs`, see
 * `listClubLastWins`), and the calendar days from it to `today`, a day in Dutch time such as
 * `2026-11-12` (see `dutchDay`). The longest wait is first, and clubs with the same day are in
 * the order of their names. A club we never beat is last, with no day. A club of the table that
 * has no page of its own, because we never played it or the table spells it another way, is
 * there as well, as a club we never beat and without a link. With fewer than
 * `lastWinMinimum` clubs, or no table, the result is undefined: no card. The days are not kept
 * anywhere, so they are right after midnight. `venue` is the choice Alle, Thuis or Uit: with
 * Thuis only the last win at home counts, with Uit only the last win away.
 */
export function lastWinsOf(
  table: readonly { club: string; season: string }[],
  clubs: readonly (Partial<Pick<PublicClubLastWin, 'lastWinAway' | 'lastWinHome'>> &
    Pick<PublicClubLastWin, 'lastWin' | 'name' | 'otherNames' | 'slug'>)[],
  today: string,
  venue: Venue = 'all',
): LastWinPlace[] | undefined {
  const newest = table.reduce((latest, row) => (row.season > latest ? row.season : latest), '')
  const places: LastWinPlace[] = []
  const unlinked = new Set<string>()

  for (const row of table) {
    const key = normaliseClubName(row.club)
    const club = clubs.find((candidate) =>
      [candidate.name, ...candidate.otherNames].some((name) => normaliseClubName(name) === key),
    )

    if (row.season !== newest || key === oursKey) {
      continue
    }

    if (club === undefined) {
      if (!unlinked.has(key)) {
        unlinked.add(key)
        places.push({ days: null, lastWin: null, name: row.club, slug: null })
      }
    } else if (!places.some((place) => place.slug === club.slug)) {
      const lastWin = club[lastWinKeys[venue]] ?? null

      places.push({
        days: lastWin === null ? null : daysBetween(lastWin, today),
        lastWin,
        name: club.name,
        slug: club.slug,
      })
    }
  }

  if (places.length < lastWinMinimum) {
    return undefined
  }

  return places.toSorted((a, b) => {
    if (a.lastWin === null || b.lastWin === null) {
      return (a.lastWin === null ? 1 : 0) - (b.lastWin === null ? 1 : 0) || a.name.localeCompare(b.name, 'nl')
    }

    return a.lastWin.localeCompare(b.lastWin) || a.name.localeCompare(b.name, 'nl')
  })
}

/** How many headlines the card "Nieuws over <club>" shows at most. */
export const clubNewsLimit = 5

/** A headline for the card "Nieuws over <club>": what the news cards show of an item. */
export type ClubHeadline = Awaited<ReturnType<typeof listClubNews>>[number]

/**
 * The names under which a headline can name the club, as `item_clubs` has them: the name now,
 * the other spellings, the names of its own list and the name of every match against it. Each
 * is given once as written (the database compares without capitals and accents).
 */
export function clubNamesOf(page: Pick<ClubPage, 'club' | 'matches' | 'names'>): string[] {
  return [
    ...new Set([
      page.club.name,
      ...page.club.otherNames,
      ...page.names.map((line) => line.name),
      ...page.matches.map((match) => match.opponent),
    ]),
  ]
}

const clubNews = cacheForKey(period, (slug) => getClubPage(slug).then((page) => page && readClubNews(page)))

/**
 * The newest headlines that name the club, at most `clubNewsLimit`, newest first (see
 * `listClubNews`); empty when no headline names it. Cached for five minutes per club, like the
 * page itself; `page` must be a page that `getClubPage` gave, so the key is a known slug.
 */
export async function getClubNews(page: ClubPage): Promise<ClubHeadline[]> {
  return (await clubNews(page.club.slug)) ?? []
}

/**
 * The places of a club and ours per season (see `clubPlacesOf`). Our places are the ones of the
 * card "Onze plek per seizoen" (`getFinalPlaces`), so there is no second question for them.
 */
export async function getClubPlaces(page: ClubPage): Promise<ClubPlace[]> {
  const [ours, table] = await Promise.all([getFinalPlaces(), standingsPlaces()])

  return clubPlacesOf(ours, table, clubKeysOf(page))
}

/** Whether a club has that slug, for the sitemap and the visit counter. */
export async function isClubSlug(slug: string) {
  return (await getClubRecords('all')).some((record) => record.slug === slug)
}

function readClubNews(page: ClubPage) {
  return listClubNews(getDatabase().db, { limit: clubNewsLimit, names: clubNamesOf(page), until: new Date() })
}

const sourcePages = cacheFor(period, () => listAllWikipediaPages(getDatabase().db))

/** The Wikipedia pages of every season, for the credit of a page that counts across seasons. */
export function getSourcePages(): Promise<PublicSeasonWikipediaPage[]> {
  return sourcePages()
}

const squadSourcePages = cacheFor(period, () => listAllSquadPages(getDatabase().db))

/** A page of a squad as `getSquadSourcePages` gives it. */
export type SquadSourcePage = { readAt: Date; season: string; title: string }

/** The Wikipedia pages of the squads of every season, for the credit that counts them. */
export function getSquadSourcePages(): Promise<SquadSourcePage[]> {
  return squadSourcePages()
}

/** The ids of the persons in the squad of this season, for the scorers of the preview. */
export const getSquadPersonIds = cacheFor(5 * 60 * 1000, async () =>
  listSquadPersonIds(getDatabase().db, seasonOf(new Date())),
)
