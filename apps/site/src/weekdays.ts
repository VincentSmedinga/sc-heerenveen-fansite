import type { PublicMatch } from '@fansite/db/queries'
import type { PointsPerWin } from '@fansite/db/season'

import { type CompetitionChoice, countsFor } from './competition'
import { resultOf } from './match-result'
import { playedMatchesOf } from './matches'

/** The days of the week in the order of the table, from Monday to Sunday. */
export const weekdayNames = ['Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag', 'Zondag'] as const

/** What sc Heerenveen did on one day of the week: the played matches that are counted. */
export type WeekdayRow = {
  /** The name of the day, one of `weekdayNames`. */
  day: (typeof weekdayNames)[number]
  drawn: number
  lost: number
  played: number
  /** The points: a win as the card counts it (see `weekdaysOf`) and 1 for a draw. */
  points: number
  /** The points per match; there is at least one match on a day with a row. */
  pointsPerMatch: number
  won: number
}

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
  const rows = weekdayNames.flatMap((day, index): WeekdayRow[] => {
    const results = played.filter((match) => dayIndexOf(match.matchDate) === index).map(resultOf)

    if (results.length === 0) {
      return []
    }

    const won = results.filter((result) => result === 'win').length
    const drawn = results.filter((result) => result === 'draw').length
    const points = won * pointsPerWin + drawn

    return [
      {
        day,
        drawn,
        lost: results.length - won - drawn,
        played: results.length,
        points,
        pointsPerMatch: points / results.length,
        won,
      },
    ]
  })

  return {
    leagueOnly: played.every((match) => countsFor(match.competition, 'league')),
    played: played.length,
    rows,
    undated: played.length - rows.reduce((sum, row) => sum + row.played, 0),
  }
}
