import type { PublicSeasonStaff, PublicStaff } from '@fansite/db/queries'
import type { DatePrecision } from '@fansite/db/schema'

import { type NameParts, splitPersonName } from './player-name'

/** A function and the people who had it. */
export type StaffGroup = { key: string; label: string; people: StaffPerson[] }

/** A line of the card Staf: the name, and for a head coach of a season with more, when. */
export type StaffPerson = NameParts & {
  key: string
  /** The quiet line under the name, such as `vanaf 15 mrt, interim`. */
  period?: string | undefined
}

const dayFormat = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const monthFormat = new Intl.DateTimeFormat('nl-NL', { month: 'short', timeZone: 'UTC' })

/**
 * When a head coach of a season with more than one had the job, as far as that is within the
 * season: `tot 14 mrt` for one who left before 30 June, `vanaf 15 mrt` for one who began after
 * 1 July, `1 sep tot 3 feb` for both, and ", interim" behind it for one who stood in.
 * Undefined when there is nothing to say.
 */
export function coachPeriod(coach: PublicStaff, season: string) {
  const year = Number(season.slice(0, 4))
  const from = coach.startDate > `${year}-07-01` ? dateText(coach.startDate, coach.startPrecision) : undefined
  const to =
    coach.endDate !== null && coach.endPrecision !== null && coach.endDate < `${year + 1}-06-30`
      ? dateText(coach.endDate, coach.endPrecision)
      : undefined
  const period =
    from !== undefined && to !== undefined
      ? `${from} tot ${to}`
      : from !== undefined
        ? `vanaf ${from}`
        : to !== undefined
          ? `tot ${to}`
          : undefined
  const words = [period, coach.interim ? 'interim' : undefined].filter((word) => word !== undefined)

  return words.length === 0 ? undefined : words.join(', ')
}

/**
 * The functions of the card Staf: the head coaches first, from our own periods and in the order
 * they began, then the other functions in the order of the rows (see `listSeasonStaff`). The
 * name of a function is in the singular for one person and in the plural for more. An only head
 * coach has the name alone. Empty when the season has nobody: then there is no card.
 */
export function staffGroups(
  coaches: readonly PublicStaff[],
  staff: readonly PublicSeasonStaff[],
  season: string,
): StaffGroup[] {
  const head: StaffGroup = {
    key: 'hoofdtrainers',
    label: coaches.length === 1 ? 'Hoofdtrainer' : 'Hoofdtrainers',
    people: coaches.map((coach) => ({
      ...splitPersonName(coach.name),
      key: `${coach.name}-${coach.startDate}`,
      period: coaches.length === 1 ? undefined : coachPeriod(coach, season),
    })),
  }
  const functions = new Map<number, PublicSeasonStaff[]>()

  for (const row of staff) {
    functions.set(row.functionId, [...(functions.get(row.functionId) ?? []), row])
  }

  const others = [...functions.values()].map((rows) => ({
    key: String(rows[0]!.functionId),
    label: rows.length === 1 ? rows[0]!.singular : rows[0]!.plural,
    people: rows.map((row) => ({ ...splitPersonName(row.name), key: row.name })),
  }))

  return [head, ...others].filter((group) => group.people.length > 0)
}

/** A date without its year: the day, the month alone, or nothing for a year. */
function dateText(date: string, precision: DatePrecision) {
  if (precision === 'year') {
    return undefined
  }

  return (precision === 'day' ? dayFormat : monthFormat).format(new Date(`${date}T12:00:00Z`))
}
