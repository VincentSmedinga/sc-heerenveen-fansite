import type { PublicMatch } from '@fansite/db/queries'

import { yearsAtClub } from './all-time-players'
import { type CompetitionChoice, countsFor } from './competition'
import { resultOf } from './match-result'
import { playedMatchesOf } from './matches'

/** One referee of the Netherlands: our matches under them and how those ended. */
export type RefereeRow = {
  drawn: number
  givenName: null | string
  lost: number
  name: string
  played: number
  /** The place by number of matches: referees with as many share it. */
  position: number
  /** The family name without its prefix, to put names in order. */
  sortName: string
  /** The name after the given name, with its prefix; the whole name without a given name. */
  surname: string
  won: number
  /** The years of those matches, as `2004–2012`, or one year. */
  years: string
}

/** How many places the card shows for all seasons, with every name that shares the last one. */
export const topRefereeCount = 20

/** The name after the given name, with its prefix; the whole name without a given name. */
export const surnameOf = (name: string, givenName: null | string) =>
  givenName === null ? name : name.slice(givenName.length).trim()

/**
 * What the card "Scheidsrechters in Nederland" counts (#1214, #2244): our played matches of one
 * choice of competition that were not European, by referee (#2241), so every spelling of one
 * referee counts together, as do two referees with the same full name. The one with the most
 * matches comes first, with as many by family name without its prefix. `played` is the number
 * of those matches, `known` how many of them have a referee, and `referees` the number of
 * different names. With `top` only the first `top` places are in `rows`: a name that shares the
 * last place with another stays in. `years` of a referee run from the first year of the first
 * season in which they had one of these matches to the last year of the last one, as
 * `yearsAtClub` counts them (#2075).
 */
export function dutchRefereesOf(
  matches: readonly (PublicMatch & { season: string })[],
  choice: CompetitionChoice,
  { top }: { top?: number } = {},
): { known: number; played: number; referees: number; rows: RefereeRow[] } {
  const played = playedMatchesOf(matches, choice).filter((match) => !countsFor(match.competition, 'europe'))
  const tallies = new Map<string, Omit<RefereeRow, 'position' | 'years'> & { seasons: string[] }>()

  for (const match of played) {
    const name = match.referee

    if (name === null) {
      continue
    }

    const row = tallies.get(name) ?? {
      drawn: 0,
      givenName: match.refereeGivenName,
      lost: 0,
      name,
      played: 0,
      seasons: [],
      sortName: match.refereeFamilyName ?? name,
      surname: surnameOf(name, match.refereeGivenName),
      won: 0,
    }
    const result = resultOf(match)

    row.played += 1
    row.won += result === 'win' ? 1 : 0
    row.drawn += result === 'draw' ? 1 : 0
    row.lost += result === 'loss' ? 1 : 0
    row.seasons.push(match.season)
    tallies.set(name, row)
  }

  const sorted = [...tallies.values()].sort(
    (a, b) => b.played - a.played || a.sortName.localeCompare(b.sortName, 'nl') || a.name.localeCompare(b.name, 'nl'),
  )
  const edge = top === undefined ? 0 : (sorted[top - 1]?.played ?? 0)
  const rows = sorted
    .filter((row) => row.played >= edge)
    .map(({ seasons, ...row }) => ({
      ...row,
      position: sorted.findIndex((other) => other.played === row.played) + 1,
      years: yearsAtClub(seasons),
    }))

  return {
    known: sorted.reduce((sum, row) => sum + row.played, 0),
    played: played.length,
    referees: sorted.length,
    rows,
  }
}

/**
 * The key figure "scheidsrechters" of Rondom: how many referees the played matches of the
 * choice had, in every competition, and how many of those matches have one.
 */
export function refereeCountOf(matches: readonly PublicMatch[], choice: CompetitionChoice) {
  const names = playedMatchesOf(matches, choice).flatMap((match) => (match.referee === null ? [] : [match.referee]))

  return { known: names.length, referees: new Set(names).size }
}
