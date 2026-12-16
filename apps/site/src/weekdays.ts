import type { PublicMatch } from '@fansite/db/queries'
import type { PointsPerWin } from '@fansite/db/season'

import { type CompetitionChoice, countsFor } from './competition'
import { resultOf } from './match-result'
import { type LeagueMatch, playedMatchesOf } from './matches'

/** The days of the week in the order of the table, from Monday to Sunday. */
export const weekdayNames = ['Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag', 'Zondag'] as const

/** What sc Heerenveen did in the matches that started in one hour of the day. */
export type KickoffHourRow = Tally & {
  /** The hour of the kick-off in Dutch time, from 0 to 23: 14 holds 14:00 to 14:59. */
  hour: number
}

/** What sc Heerenveen did in a group of played matches. */
export type Tally = {
  drawn: number
  lost: number
  played: number
  /** The points: a win as the card counts it (see `weekdaysOf`) and 1 for a draw. */
  points: number
  /** The points per match; there is at least one match in a row. */
  pointsPerMatch: number
  won: number
}

/** The name of a day of the week, one of `weekdayNames`. */
export type WeekdayName = (typeof weekdayNames)[number]

/** What sc Heerenveen did on one day of the week. */
export type WeekdayRow = Tally & { day: WeekdayName }

/** The played matches counted per day of the week. */
export type Weekdays = {
  /**
   * Whether every counted match is a match of the Eredivisie. Only then are the points the
   * points of the table: a cup tie gives none.
   */
  leagueOnly: boolean
  /** The played matches with a score that the choice counts, with or without a known day. */
  played: number
  /** A row for each day with a match, from Monday to Sunday. */
  rows: WeekdayRow[]
  /** The counted matches whose date we can't read, so they are in no row. */
  undated: number
}

const isoDay = /^(\d{4})-(\d{2})-(\d{2})$/

/**
 * The index of the day of a match in `weekdayNames`, from its date, or undefined when the date
 * is no day of the calendar. The date is a calendar day (`2026-10-24`), so the day is read
 * from it in UTC: the kick-off, the time zone of the server and that of the visitor play no
 * part, and an evening match stays on its day.
 */
const dayIndexOf = (matchDate: string) => {
  const parts = isoDay.exec(matchDate)

  if (parts === null) {
    return undefined
  }

  const [year, month, day] = [Number(parts[1]), Number(parts[2]), Number(parts[3])]
  const date = new Date(Date.UTC(year, month - 1, day))

  // A date such as 2026-02-31 rolls over to March, which is no day of the calendar.
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return undefined
  }

  // Sunday is 0 for a date and the last day of the table.
  return (date.getUTCDay() + 6) % 7
}

/** The name of the day of a match, from its date (see `dayIndexOf`). */
export function weekdayOf(matchDate: string): undefined | WeekdayName {
  const index = dayIndexOf(matchDate)

  return index === undefined ? undefined : weekdayNames[index]
}

const hourFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Amsterdam' })

/**
 * The hours that are worked out: the card asks for the hour of a match once for each table it
 * builds, and over all seasons that is many times for the same kick-off.
 */
const knownHours = new WeakMap<Date, number>()

/**
 * The hour of the kick-off of a match in Dutch time, in summer and in winter, or undefined when
 * we don't know the kick-off. A kick-off at 14:00, 14:30 or 14:59 is in hour 14.
 */
export const kickoffHourOf = ({ kickoffAt }: Pick<PublicMatch, 'kickoffAt'>) => {
  if (kickoffAt === null) {
    return undefined
  }

  const hour = knownHours.get(kickoffAt) ?? Number(hourFormat.format(kickoffAt))

  knownHours.set(kickoffAt, hour)

  return hour
}

/**
 * The played matches with a score that the choice counts (see `playedMatchesOf`), counted per
 * hour of the kick-off in Dutch time (`kickoffHourOf`): a row for each hour in which a match
 * started, from the earliest to the latest. A match without a known kick-off is in no row. The
 * points are counted as `weekdaysOf` counts them.
 */
export function kickoffHoursOf(
  matches: PublicMatch[],
  choice: CompetitionChoice = 'all',
  pointsPerWin: PointsPerWin = 3,
): KickoffHourRow[] {
  const played = playedMatchesOf(matches, choice)
  const hours = [...new Set(played.flatMap((match) => kickoffHourOf(match) ?? []))].toSorted((a, b) => a - b)

  return hours.map((hour) => {
    const inHour = played.filter((match) => kickoffHourOf(match) === hour)

    return { hour, ...tallyOf(inHour, pointsPerWin) }
  })
}

/**
 * The played matches with a score that the choice counts (see `playedMatchesOf`), counted per
 * day of the week: a row for each day with a match, in the fixed order from Monday to Sunday,
 * and none for a day without. The day comes from the date of the match (`dayIndexOf`). A match
 * whose date can't be read is in no row, and `undated` counts it. A win counts `pointsPerWin`
 * points and a draw 1, as `homeAwayOf` does.
 */
export function weekdaysOf(
  matches: PublicMatch[],
  choice: CompetitionChoice = 'all',
  pointsPerWin: PointsPerWin = 3,
): Weekdays {
  const played = playedMatchesOf(matches, choice)
  const rows = weekdayNames.flatMap((day): WeekdayRow[] => {
    const onDay = played.filter((match) => weekdayOf(match.matchDate) === day)

    return onDay.length === 0 ? [] : [{ day, ...tallyOf(onDay, pointsPerWin) }]
  })

  return {
    leagueOnly: played.every((match) => countsFor(match.competition, 'league')),
    played: played.length,
    rows,
    undated: played.length - rows.reduce((sum, row) => sum + row.played, 0),
  }
}

/** The count of these matches, which are all played and have a score, and are one or more. */
function tallyOf(matches: LeagueMatch[], pointsPerWin: PointsPerWin): Tally {
  const results = matches.map(resultOf)
  const won = results.filter((result) => result === 'win').length
  const drawn = results.filter((result) => result === 'draw').length
  const points = won * pointsPerWin + drawn

  return {
    drawn,
    lost: results.length - won - drawn,
    played: results.length,
    points,
    pointsPerMatch: points / results.length,
    won,
  }
}
