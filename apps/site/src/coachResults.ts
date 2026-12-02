import type { PublicStaff } from '@fansite/db/queries'

import { pointsPerWinIn, seasonOf } from '@fansite/db/season'
import { rangeOf } from '@fansite/db/staff'
import { formatNumber } from '@fansite/design-system/number'

import { type CompetitionChoice, countsFor } from './competition'
import { formatStaffDate } from './match-format'
import { resultOf } from './match-result'

/** A head coach with the matches in his period, for one row of the card. */
export type CoachResult = {
  drawn: number
  /** The first day of the period (`2019-01-01`), which the card sorts on. */
  from: string
  /** Whether one of the matches counted is of a season that gave two points for a win. */
  includesTwoPointSeasons: boolean
  interim: boolean
  lost: number
  name: string
  /** The period as the card writes it, such as `jan 2019 – nu`. */
  period: string
  /** The matches played, with a result. */
  played: number
  /** The points per match as the Dutch write it, with two decimals and a comma: `1,85`. */
  pointsPerMatch: string
  won: number
}

/**
 * What the count needs of a match: the season, the day, the competition and the score, ours
 * first.
 */
export type DatedMatch = {
  competition: string
  goalsAgainst: null | number
  goalsFor: null | number
  matchDate: string
  penaltiesAgainst: null | number
  penaltiesFor: null | number
  season: string
  status: string
}

/**
 * The first day of a date of the staff, the way `staff` reads a date it knows to the month or
 * the year only. The days of a period run from the first day of its start to the first day of
 * its end, both included; a period that has not ended runs on without an end.
 */
const firstDay = (date: string, precision: PublicStaff['startPrecision']) => rangeOf(date, precision).from

/** A date of a period without the day: `jan 2019`, or `2019` when only the year is known. */
const monthOf = (date: string, precision: PublicStaff['startPrecision']) =>
  formatStaffDate({ date, precision: precision === 'year' ? 'year' : 'month' })

/**
 * The results of each head coach with at least one played match in our data, the newest coach
 * first. A match counts for the coach whose period holds its day (see `firstDay`), when it was
 * played and has a score, in the Eredivisie alone for the choice `league` and in every
 * competition for `all`. A day that two periods hold, because a date known to the month or
 * year only reaches into the next period, counts for the coach who began first: the vague date
 * is the one that is less sure. A coach without a match is not in the list, so the coaches of
 * before our matches (2010/11) are not either. `coaches` are in the order they began. A win
 * counts 3 points in every season, also one that gave 2, because the card compares coaches of
 * different seasons; `includesTwoPointSeasons` says that a match of such a season is counted.
 */
export function coachResultsOf(
  coaches: readonly PublicStaff[],
  matches: readonly DatedMatch[],
  choice: CompetitionChoice,
): CoachResult[] {
  const periods = coaches.map((coach) => ({
    coach,
    from: firstDay(coach.startDate, coach.startPrecision),
    until:
      coach.endDate === null || coach.endPrecision === null ? undefined : firstDay(coach.endDate, coach.endPrecision),
  }))
  const counts = periods.map(() => ({ drawn: 0, includesTwoPointSeasons: false, lost: 0, won: 0 }))

  for (const match of matches) {
    if (
      match.status !== 'played' ||
      match.goalsFor === null ||
      match.goalsAgainst === null ||
      !countsFor(match.competition, choice)
    ) {
      continue
    }

    const index = periods.findIndex(
      ({ from, until }) => from <= match.matchDate && (until === undefined || match.matchDate <= until),
    )
    const count = counts[index]

    if (count === undefined) {
      continue
    }

    count.includesTwoPointSeasons ||= pointsPerWinIn(match.season) === 2

    const result = resultOf({ ...match, goalsAgainst: match.goalsAgainst, goalsFor: match.goalsFor })

    if (result === 'win') {
      count.won++
    } else if (result === 'draw') {
      count.drawn++
    } else {
      count.lost++
    }
  }

  return periods
    .flatMap(({ coach, from }, index) => {
      const { drawn, includesTwoPointSeasons, lost, won } = counts[index] ?? {
        drawn: 0,
        includesTwoPointSeasons: false,
        lost: 0,
        won: 0,
      }
      const played = won + drawn + lost

      return played === 0
        ? []
        : [
            {
              drawn,
              from,
              includesTwoPointSeasons,
              interim: coach.interim,
              lost,
              name: coach.name,
              period: periodOf(coach),
              played,
              pointsPerMatch: formatNumber((3 * won + drawn) / played, 2),
              won,
            },
          ]
    })
    .toReversed()
}

/**
 * The season of the first played match with a score: where the card says it starts counting.
 * Undefined when there is none.
 */
export function firstSeasonOf(matches: readonly DatedMatch[]) {
  const first = matches
    .filter((match) => match.status === 'played' && match.goalsFor !== null)
    .map((match) => match.matchDate)
    .toSorted()
    .at(0)

  return first === undefined ? undefined : seasonOf(new Date(`${first}T12:00:00Z`))
}

/** The period as the card writes it: `jan 2019 – nu`, `okt 2015 – jun 2016`, `2014 – 2015`. */
export function periodOf(coach: PublicStaff) {
  const end = coach.endDate === null || coach.endPrecision === null ? 'nu' : monthOf(coach.endDate, coach.endPrecision)

  return `${monthOf(coach.startDate, coach.startPrecision)} – ${end}`
}

/** The line under a name: the period, with "interim" in front where the coach stood in. */
export const periodLineOf = ({ interim, period }: Pick<CoachResult, 'interim' | 'period'>) =>
  interim ? `interim \u00b7 ${period}` : period
