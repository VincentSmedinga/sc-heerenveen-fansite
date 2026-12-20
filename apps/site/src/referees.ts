import type { PublicMatch } from '@fansite/db/queries'
import type { PointsPerWin } from '@fansite/db/season'

import { yearsAtClub } from './all-time-players'
import { type CompetitionChoice } from './competition'
import { resultOf } from './match-result'
import { playedMatchesOf } from './matches'
import { pointsOverSeasons } from './points'

/** A referee of the list page: with the years of our matches under them, as `2001–2019`. */
export type ListedReferee = RefereeRow & { years: string }

/** One referee of the card Scheidsrechters: our matches under him and how they ended. */
export type RefereeRow = {
  drawn: number
  lost: number
  name: string
  played: number
  /** The family name without its prefix, to put names in order. */
  sortName: string
  won: number
}

/** How many places the card shows for all seasons, with every name that shares the last one. */
export const topRefereeCount = 5

/** The matches a referee needs for the top of all seasons: after one win nobody leads. */
export const topRefereeMinimum = 5

/** The points per match of a referee: `pointsPerWin` for a win and 1 for a draw. */
export const pointsPerMatchOf = ({ drawn, played, won }: RefereeRow, pointsPerWin: PointsPerWin = 3) =>
  (pointsPerWin * won + drawn) / played

/**
 * Every referee of all seasons with at least `topRefereeMinimum` matches, in the order of the
 * card, which is what the card of all seasons shows the top of and the list page shows whole
 * (#2058). `points` is how they are counted: three for a win in every season, and the card and
 * the page say so when one of their matches gave two, so only the matches of these referees
 * count for that. `years` of a referee run from the first year of the first season in which
 * they had one of the played matches of the choice to the last year of the last one, as
 * `yearsAtClub` counts them (#2075).
 */
export function comparedRefereesOf(matches: readonly (PublicMatch & { season: string })[], choice: CompetitionChoice) {
  const compared = refereesOf(matches, choice, { top: Number.POSITIVE_INFINITY })
  const seasonsOfName = new Map(compared.rows.map(({ name }) => [name, [] as string[]]))
  const counted = playedMatchesOf(matches, choice).filter((match) => {
    const seasons = seasonsOfName.get(match.referee ?? '')

    seasons?.push(match.season)

    return seasons !== undefined
  })
  const rows: ListedReferee[] = compared.rows.map((row) => ({
    ...row,
    years: yearsAtClub(seasonsOfName.get(row.name)),
  }))

  return { ...compared, points: pointsOverSeasons(counted), rows }
}

/**
 * What the card Scheidsrechters counts (#1214): our played matches of one choice of competition
 * by referee (#2241), so every spelling of one referee counts together, as do two referees
 * with the same full name. The one with the most points per match comes first (#1251), with as
 * many the one with the most matches, then by family name without its prefix. `played`
 * is the number of played matches of the choice, `known` how many of them have a referee.
 * `referees` is the number of different names. With `top` only the referees with at least
 * `topRefereeMinimum` matches count, in `referees` too, and only the first `top` places are in
 * `rows`: a name that shares the last place with another stays in, so five places can be six
 * names. The points per match count `pointsPerWin` for a win: what a card of one season gets
 * from that season, and 3 over more seasons.
 */
export function refereesOf(
  matches: readonly PublicMatch[],
  choice: CompetitionChoice,
  { pointsPerWin = 3, top }: { pointsPerWin?: PointsPerWin; top?: number } = {},
): { known: number; played: number; referees: number; rows: RefereeRow[] } {
  const played = playedMatchesOf(matches, choice)
  const tallies = new Map<string, RefereeRow>()
  let known = 0

  for (const match of played) {
    const name = match.referee

    if (name === null) {
      continue
    }

    const row = tallies.get(name) ?? {
      drawn: 0,
      lost: 0,
      name,
      played: 0,
      sortName: match.refereeFamilyName ?? name,
      won: 0,
    }
    const result = resultOf(match)

    row.played += 1
    row.won += result === 'win' ? 1 : 0
    row.drawn += result === 'draw' ? 1 : 0
    row.lost += result === 'loss' ? 1 : 0
    tallies.set(name, row)
    known += 1
  }

  const counted = [...tallies.values()].filter((row) => top === undefined || row.played >= topRefereeMinimum)
  const average = (row: RefereeRow) => pointsPerMatchOf(row, pointsPerWin)
  const sorted = counted.sort(
    (a, b) =>
      average(b) - average(a) ||
      b.played - a.played ||
      a.sortName.localeCompare(b.sortName, 'nl') ||
      a.name.localeCompare(b.name, 'nl'),
  )
  const edgeRow = top === undefined ? undefined : sorted[top - 1]

  return {
    known,
    played: played.length,
    referees: sorted.length,
    rows:
      edgeRow === undefined
        ? sorted
        : sorted.filter(
            (row) =>
              average(row) > average(edgeRow) || (average(row) === average(edgeRow) && row.played >= edgeRow.played),
          ),
  }
}
