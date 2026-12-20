import type { PublicMatch } from '@fansite/db/queries'

import { type CompetitionChoice } from './competition'
import { playedMatchesOf } from './matches'

/** How many referees the card of all seasons shows: those who had us last. */
export const recentRefereeCount = 5

/** A referee of a European match, with our matches under them, the newest first. */
export type EuropeanReferee<M extends SeasonMatch = SeasonMatch> = {
  /** The code of their country, or null when we don't know it. */
  country: null | string
  givenName: null | string
  matches: M[]
  name: string
  /** The name after the given name, with its prefix; the whole name without a given name. */
  surname: string
  /** The years of those matches, as `2004–2012`, or one year. */
  years: string
}

type SeasonMatch = PublicMatch & { season: string }

/** The first and the last calendar year of matches that are the newest first. */
const yearsOf = (matches: readonly { matchDate: string }[]) => {
  const first = matches.at(-1)!.matchDate.slice(0, 4)
  const last = matches[0]!.matchDate.slice(0, 4)

  return first === last ? first : `${first}–${last}`
}

/**
 * The referees of our played European matches (#2243), the one who had us last first, then by
 * family name. `played` is the number of those matches and `known` how many of them have a
 * referee. Only the choices `all` and `europe` have them: with another choice there is nothing,
 * so the card is left out.
 */
export function europeanRefereesOf<M extends SeasonMatch>(
  matches: readonly M[],
  choice: CompetitionChoice,
): { known: number; played: number; referees: EuropeanReferee<M>[] } {
  if (choice !== 'all' && choice !== 'europe') {
    return { known: 0, played: 0, referees: [] }
  }

  const played = playedMatchesOf(matches, 'europe').toSorted((a, b) => b.matchDate.localeCompare(a.matchDate))
  const byName = new Map<string, M[]>()

  for (const match of played) {
    if (match.referee !== null) {
      byName.set(match.referee, [...(byName.get(match.referee) ?? []), match])
    }
  }

  const referees = [...byName].map(([name, own]) => {
    const { refereeCountry, refereeFamilyName, refereeGivenName } = own[0]!

    return {
      country: refereeCountry,
      givenName: refereeGivenName,
      matches: own,
      name,
      sortName: refereeFamilyName ?? name,
      surname: refereeGivenName === null ? name : name.slice(refereeGivenName.length).trim(),
      years: yearsOf(own),
    }
  })

  referees.sort(
    (a, b) =>
      b.matches[0]!.matchDate.localeCompare(a.matches[0]!.matchDate) || a.sortName.localeCompare(b.sortName, 'nl'),
  )

  return {
    known: referees.reduce((sum, referee) => sum + referee.matches.length, 0),
    played: played.length,
    referees: referees.map(({ sortName, ...referee }) => {
      void sortName

      return referee
    }),
  }
}
