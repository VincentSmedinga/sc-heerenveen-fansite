import type { Match } from '@fansite/db/schema'

import { utcToAmsterdam } from '@fansite/db/season'
import { homeFirst } from '@fansite/design-system/score'

// The words about the match of a story (#2230): the same on the form, Mijn account and the page
// with the data.

const format = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', timeZone: 'UTC', ...options })

const playedDate = format({ year: 'numeric' })
const comingDate = format({ weekday: 'long' })
const otherYearDate = format({ weekday: 'long', year: 'numeric' })

/**
 * The day of a match as the pages of the stories write it. A match that has been played, also
 * one without a known result, has its year and no day of the week: "19 december 2026". A match
 * that is being played or still has to come keeps the day of the week, and has a year only
 * when it is not this year: "zaterdag 19 december".
 */
export function storyMatchDay(match: Pick<Match, 'matchDate' | 'status'>, now = new Date()) {
  const date = new Date(`${match.matchDate}T00:00:00Z`)

  if (match.status === 'played' || match.status === 'result_unknown') {
    return playedDate.format(date)
  }

  const thisYear = match.matchDate.startsWith(utcToAmsterdam(now).day.slice(0, 4))

  return (thisYear ? comingDate : otherYearDate).format(date)
}

/** The day, with a capital first, and the competition: "19 december 2026 · Eredivisie". */
export function storyMatchMoment(match: Pick<Match, 'competition' | 'matchDate' | 'status'>, now = new Date()) {
  const day = storyMatchDay(match, now)

  return `${day.charAt(0).toUpperCase()}${day.slice(1)} · ${match.competition}`
}

/** The two clubs, the home club first: "sc Heerenveen – FC Twente". */
export function storyMatchName(match: Pick<Match, 'home' | 'opponent'>) {
  return homeFirst(match.home, 'sc Heerenveen', match.opponent).join(' – ')
}

/** The clubs with the result between them, or the two clubs for a match without one. */
export function storyMatchResult(match: Pick<Match, 'goalsAgainst' | 'goalsFor' | 'home' | 'opponent'>) {
  const { goalsAgainst, goalsFor, home, opponent } = match

  if (goalsFor === null || goalsAgainst === null) {
    return storyMatchName(match)
  }

  const [first, second] = homeFirst(home, 'sc Heerenveen', opponent)

  return `${first} ${homeFirst(home, goalsFor, goalsAgainst).join('–')} ${second}`
}
