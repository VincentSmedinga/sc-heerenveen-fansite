// The words for a moment on the dashboard of the admin (issue 3062), by the Dutch calendar.
import { formatTime } from '@fansite/shared/time'

import { dayOf } from '#src/news'

const day = 24 * 60 * 60 * 1000

const dayMonth = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const dayMonthYear = new Intl.DateTimeFormat('nl-NL', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
  year: 'numeric',
})

/** How many days `day` is after `today`, both as `2027-01-01`. */
const daysAfter = (today: string, then: string) => Math.round((Date.parse(then) - Date.parse(today)) / day)

/** `vandaag`, `gisteren`, `morgen` or the date, with the year when it is not this year. */
export function dayWord(date: string, now: Date) {
  const today = dayOf(now)
  const words: Record<number, string> = { [-1]: 'gisteren', [0]: 'vandaag', [1]: 'morgen' }
  const format = date.slice(0, 4) === today.slice(0, 4) ? dayMonth : dayMonthYear

  return words[daysAfter(today, date)] ?? format.format(new Date(`${date}T00:00:00Z`))
}

/** "sinds gisteren 14:10". */
export const sinceMoment = (moment: Date, now: Date) => `sinds ${dayWord(dayOf(moment), now)} ${formatTime(moment)}`

/** "van gisteren". */
export const fromMoment = (moment: Date, now: Date) => `van ${dayWord(dayOf(moment), now)}`

/** How old the oldest is, in calendar days: "oudste 2 dagen". */
export function oldestMoment(moment: Date, now: Date) {
  const days = daysAfter(dayOf(moment), dayOf(now))

  return days === 0 ? 'oudste van vandaag' : `oudste ${days} ${days === 1 ? 'dag' : 'dagen'}`
}

/** When a match begins: "morgen 16:45", or the day alone without a kick-off. */
export const kickoffMoment = (matchDate: null | string, kickoffAt: Date | null, now: Date) =>
  kickoffAt === null
    ? matchDate === null
      ? undefined
      : dayWord(matchDate, now)
    : `${dayWord(dayOf(kickoffAt), now)} ${formatTime(kickoffAt)}`
