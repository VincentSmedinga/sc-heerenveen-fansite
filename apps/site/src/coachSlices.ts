import type { PublicStaff } from '@fansite/db/queries'

import { rangeOf } from '@fansite/db/staff'
import { capitaliseName } from '@fansite/shared/player-name'
import { splitStoredName } from '@fansite/shared/player-name'

/**
 * One head coach as a stretch of the chart Onze plek per seizoen, before it has a row for its
 * name (see `nameRowsOf`).
 */
export type CoachSlice = {
  /** An interim coach: a slice of its own tint, with its name in italics. */
  apart: boolean
  /** Where the slice begins, in places from the start of the chart (see `placeOnChart`). */
  from: number
  /** The surname, which is what the chart shows: `Veldman`, `Van Persie`, `De Haan`. */
  name: string
  /** Where the slice ends, in places from the start of the chart. */
  to: number
}

const day = 86_400_000

/**
 * Where a moment is on the chart, in places from its start: the chart has a place for each
 * season from `firstYear` on (the year in which the first season starts), a season runs from
 * 1 July to 30 June, and a moment inside a season is that part of the way into its place, so 1
 * October 1992 is a quarter into 1992/93 and lies at 2.25 on a chart that starts in 1990/91.
 */
export function placeOnChart(moment: Date, firstYear: number) {
  const year = moment.getUTCMonth() >= 6 ? moment.getUTCFullYear() : moment.getUTCFullYear() - 1
  const start = Date.UTC(year, 6, 1)
  const end = Date.UTC(year + 1, 6, 1)

  return year - firstYear + (moment.getTime() - start) / (end - start)
}

/** The moment a date of the staff starts: the first day it can be, at the start of that day. */
const startOf = (date: string, precision: PublicStaff['startPrecision']) =>
  new Date(`${rangeOf(date, precision).from}T00:00:00Z`)

/**
 * The head coaches as stretches of the chart, the oldest first, for a chart that has a place
 * for each season from `firstSeason` (`1990/91`) on. Each coach with a period has one, also a
 * coach without a match in our data, because the periods come from the staff table.
 *
 * The boundary between two coaches is where the earlier one ended; where that is not known, it
 * is where the next one began. A period that began on a month or a year therefore never
 * overlaps the one before, and a gap of a few days closes. The first slice begins where the
 * first period begins and the last runs to `now`. A boundary never lies before the one before
 * it, so a period that ended before it began is a slice without length, which the chart does
 * not draw. `coaches` are in the order they began; with none there are no slices.
 */
export function coachSlicesOf(coaches: readonly PublicStaff[], firstSeason: string, now: Date): CoachSlice[] {
  const firstYear = Number(firstSeason.slice(0, 4))
  const ordered = coaches.toSorted(
    (a, b) => startOf(a.startDate, a.startPrecision).getTime() - startOf(b.startDate, b.startPrecision).getTime(),
  )
  let from =
    ordered[0] === undefined ? 0 : placeOnChart(startOf(ordered[0].startDate, ordered[0].startPrecision), firstYear)

  return ordered.map((coach, index) => {
    const next = ordered[index + 1]
    const boundary = next === undefined ? now : (endOf(coach) ?? startOf(next.startDate, next.startPrecision))
    const to = Math.max(from, placeOnChart(boundary, firstYear))
    const slice = { apart: coach.interim, from, name: surnameOf(coach.name), to }

    from = to

    return slice
  })
}

/**
 * The moment a period has ended: the end of its last day when that is known to the day, and the
 * start of the month or the year when it is only known to that (the coach left in that month,
 * so the earlier it is put, the less it reaches into the next period).
 */
function endOf(coach: PublicStaff) {
  if (coach.endDate === null || coach.endPrecision === null) {
    return undefined
  }

  const first = new Date(`${rangeOf(coach.endDate, coach.endPrecision).from}T00:00:00Z`)

  return coach.endPrecision === 'day' ? new Date(first.getTime() + day) : first
}

/** The surname of a coach as the chart shows it, with a capital: `De Haan`. */
export const surnameOf = (name: string) => capitaliseName(splitStoredName(name).surname)
