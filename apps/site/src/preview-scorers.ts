import type { PublicClubMatch } from '@fansite/db/queries'

import { isAtHome, isAway } from '@fansite/db/venue'

import { keyOf, scorerLine, scorerSortName, topScorersOf } from './matches'
import { hasClubScorers, meetingsOf } from './opponents'
import { cutTopPlaces, type TopCut } from './top-places'

// The card "Onze schutters" of the Voorbeschouwing (#1319): who of ours scored in the played
// matches against the opponent on the side where the next match is played (#1315). They take
// plain matches, so a test needs no database.

/** A scorer of ours on that side: the name as a row shows it, the goals and the last year. */
export type PreviewScorer = {
  givenName?: string | undefined
  goals: number
  href?: string | undefined
  /** The year of the newest goal. */
  last: number
  /** The name as text, which is the key of the row of a table. */
  name: string
  /** The person, when the goal has one: only a person can be in the squad. */
  personId: null | number
  sortName: string
  surname: string
}

/** What the card shows: the scorers who are in the squad, and the top five who scored most. */
export type PreviewScorers = {
  /** Whether the page with all scorers against the club shows more than the card. */
  more: boolean
  mostOften: TopCut<PreviewScorer>
  squad: PreviewScorer[]
  /** How many players of ours scored against the club, at home and away. */
  total: number
}

/** More goals first, then the newest last goal, then the name from A to Z. */
const byRank = (a: PreviewScorer, b: PreviewScorer) =>
  b.goals - a.goals || b.last - a.last || a.sortName.localeCompare(b.sortName, 'nl')

/**
 * The scorers of ours in the played matches against the club on one side: `home` is whether the
 * match to come is at home. A goal counts for the person when it has one and otherwise for the
 * name as the source writes it. An own goal never counts, on either side. `squad` holds the
 * people of `squadPersonIds` among them, `mostOften` the top five of all of them, by their
 * goals (see `cutTopPlaces`). `matches` is the list of the page of the club. Without a goal of
 * ours on that side the result is undefined, and the card falls away.
 */
export function scorersOf(
  matches: readonly PublicClubMatch[],
  home: boolean,
  squadPersonIds: ReadonlySet<number>,
): PreviewScorers | undefined {
  const scorers = new Map<string, PreviewScorer>()

  for (const meeting of meetingsOf(matches, 'all').filter((match) => (home ? isAtHome(match) : isAway(match)))) {
    const year = Number(meeting.matchDate.slice(0, 4))

    for (const goal of meeting.goals) {
      if (!goal.ours || goal.ownGoal) {
        continue
      }

      const key = keyOf(goal)
      const known = scorers.get(key)

      if (known !== undefined) {
        known.goals += 1
        known.last = Math.max(known.last, year)
        continue
      }

      const { givenName, href, player, surname } = scorerLine(goal)

      scorers.set(key, {
        givenName,
        goals: 1,
        href,
        last: year,
        name: player,
        personId: goal.personId,
        sortName: scorerSortName(goal),
        surname,
      })
    }
  }

  if (scorers.size === 0) {
    return undefined
  }

  const ranked = [...scorers.values()].toSorted(byRank)

  const mostOften = cutTopPlaces(ranked, (scorer) => ranked.findIndex((other) => other.goals === scorer.goals) + 1)
  const squad = ranked.filter(({ personId }) => personId !== null && squadPersonIds.has(personId))
  // The page Doelpuntenmakers tegen counts every match against the club, at home and away. It
  // shows more when it has a scorer the card doesn't name, or goals of the other side.
  const everywhere = topScorersOf(meetingsOf(matches, 'all'), 'all')
  const named = new Set([...mostOften.shown, ...squad])
  const goalsOf = (rows: readonly { goals: number }[]) => rows.reduce((sum, { goals }) => sum + goals, 0)

  return {
    // Without five matches against the club that page does not exist (`hasClubScorers`).
    more: hasClubScorers(matches) && (everywhere.length > named.size || goalsOf(everywhere) > goalsOf(ranked)),
    mostOften,
    squad,
    total: everywhere.length,
  }
}
