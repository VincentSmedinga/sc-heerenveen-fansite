import type { Match } from '@fansite/db/schema'

// How the admin names a match in a line: the clubs in the order of the match, and the short
// day with the kick-off. The list of the matches and the card Aan de beurt share them.

/** The clubs in the order of the match: `sc Heerenveen - SC Cambuur` or the other way round. */
export const clubsOf = (match: Pick<Match, 'home' | 'opponent'>) =>
  match.home ? `sc Heerenveen - ${match.opponent}` : `${match.opponent} - sc Heerenveen`

const shortDay = new Intl.DateTimeFormat('nl-NL', {
  day: 'numeric',
  month: 'short',
  timeZone: 'Europe/Amsterdam',
  weekday: 'short',
})
const shortTime = new Intl.DateTimeFormat('nl-NL', {
  hour: '2-digit',
  hourCycle: 'h23',
  minute: '2-digit',
  timeZone: 'Europe/Amsterdam',
})

/** The time of a kick-off in Dutch time, with a full stop: `18.45`. */
export const timeOf = (kickoffAt: Date) => shortTime.format(kickoffAt).replace(':', '.')

/** The short day and the time, no year: `za 1 nov, 20.00`. An old match has no time. */
export function whenOf(match: Pick<Match, 'kickoffAt' | 'matchDate'>) {
  const day = (date: Date) => shortDay.format(date).replaceAll('.', '')

  return match.kickoffAt === null
    ? day(new Date(`${match.matchDate}T12:00:00Z`))
    : `${day(match.kickoffAt)}, ${timeOf(match.kickoffAt)}`
}
