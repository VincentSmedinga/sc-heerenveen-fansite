import type { Match } from '@fansite/db/schema'

// The words about the match of a story (#2230): the same on the form, Mijn account and the page
// with the data.

const longDate = new Intl.DateTimeFormat('nl-NL', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
  year: 'numeric',
})

/** "19 december 2026 · Eredivisie": a match that has begun has no day of the week. */
export function storyMatchMoment(match: Pick<Match, 'competition' | 'matchDate'>) {
  return `${longDate.format(new Date(`${match.matchDate}T00:00:00Z`))} · ${match.competition}`
}

/** The two clubs, the home club first: "sc Heerenveen – FC Twente". */
export function storyMatchName(match: Pick<Match, 'home' | 'opponent'>) {
  return match.home ? `sc Heerenveen – ${match.opponent}` : `${match.opponent} – sc Heerenveen`
}

/** The clubs with the result between them, or the two clubs for a match without one. */
export function storyMatchResult(match: Pick<Match, 'goalsAgainst' | 'goalsFor' | 'home' | 'opponent'>) {
  const { goalsAgainst, goalsFor, home, opponent } = match

  if (goalsFor === null || goalsAgainst === null) {
    return storyMatchName(match)
  }

  return home
    ? `sc Heerenveen ${goalsFor}–${goalsAgainst} ${opponent}`
    : `${opponent} ${goalsAgainst}–${goalsFor} sc Heerenveen`
}
