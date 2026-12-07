import { formatNumber } from '@fansite/design-system/number'

import type { AllMatch } from './matches'

/**
 * What the card Mijlpalen of the theme page Historie says (#1824): the matches, wins and goals
 * of the Eredivisie that were round numbers, and the match in which we reached each. The
 * totals come from the standings, which are complete for every season, and the match from the
 * results of the season in which the total passes the number, because we don't have the
 * results of every season (2007/08 has none of the Eredivisie). Only the Eredivisie counts, so
 * the two seasons in the Eerste divisie (1991/92 and 1992/93) are not in it.
 */

/** What the standings of the Eredivisie say about one season of ours. */
export type LeagueTotals = { goalsFor: number; played: number; season: string; won: number }

/** One row of the card: the number we reached and where. */
export type Milestone = {
  kind: MilestoneKind
  /** The match in which the total reached the number, or undefined when we don't know it. */
  match: AllMatch | undefined
  number: number
  /** The season in which the total reached the number. */
  season: string
}

export type MilestoneKind = 'goals' | 'matches' | 'wins'

/** The line under the table: the milestone that is nearest and how far away it is. */
export type NextMilestone = { kind: MilestoneKind; number: number; remaining: number }

/**
 * The Eredivisie of the rows of our standings, which are of the Eredivisie and of the Eerste
 * divisie (1991/92 and 1992/93): the seasons with their totals, and apart from them the
 * seasons of the Eerste divisie, which don't count.
 */
export function leagueTotalsOf(rows: readonly (LeagueTotals & { competition: 'Eerste divisie' | 'Eredivisie' })[]): {
  firstDivision: string[]
  totals: LeagueTotals[]
} {
  return {
    firstDivision: rows.filter((row) => row.competition === 'Eerste divisie').map(({ season }) => season),
    totals: rows
      .filter((row) => row.competition === 'Eredivisie')
      .map(({ goalsFor, played, season, won }) => ({ goalsFor, played, season, won })),
  }
}

/**
 * For each kind the distance between the numbers (the line "Volgende" goes on in steps of it
 * for ever) and the numbers that have a row, in the order of the card.
 */
const kinds: readonly { kind: MilestoneKind; rows: readonly number[]; step: number }[] = [
  { kind: 'matches', rows: [250, 500, 750, 1000], step: 250 },
  { kind: 'wins', rows: [100, 200, 300, 400], step: 100 },
  { kind: 'goals', rows: [500, 1000, 1500, 2000], step: 500 },
]

/** What a kind adds up in the standings of a season. */
const totalOf = (kind: MilestoneKind, { goalsFor, played, won }: LeagueTotals) =>
  kind === 'matches' ? played : kind === 'wins' ? won : goalsFor

/** What a kind adds up in one match: a match, a win or the goals we scored. */
const valueOf = (kind: MilestoneKind, { goalsAgainst, goalsFor }: AllMatch) =>
  kind === 'matches' ? 1 : kind === 'wins' ? Number((goalsFor ?? 0) > (goalsAgainst ?? 0)) : (goalsFor ?? 0)

/** The ordinal of a number as the card writes it, with the point of thousands: `1.000e`. */
export const ordinalOf = (number: number) => `${formatNumber(number)}e`

/**
 * The number with what it counts, as a row header says it: `1.000e wedstrijd`. The line under
 * the table says that it is the Eredivisie, once for every row (#1998).
 */
export const milestoneShortName = (kind: MilestoneKind, number: number) =>
  `${ordinalOf(number)} ${kind === 'matches' ? 'wedstrijd' : kind === 'wins' ? 'overwinning' : 'doelpunt'}`

/**
 * The number with what it counts and where, as a screen reader hears it in the link of the
 * match: `1.000e Eredivisie-wedstrijd`.
 */
export const milestoneName = (kind: MilestoneKind, number: number) =>
  kind === 'matches'
    ? `${ordinalOf(number)} Eredivisie-wedstrijd`
    : kind === 'wins'
      ? `${ordinalOf(number)} overwinning in de Eredivisie`
      : `${ordinalOf(number)} doelpunt in de Eredivisie`

/** After "Volgende:", with its article: `de 500e overwinning`, `het 2.000e doelpunt`. */
export const nextMilestoneName = (kind: MilestoneKind, number: number) =>
  kind === 'goals'
    ? `het ${ordinalOf(number)} doelpunt`
    : `de ${ordinalOf(number)} ${kind === 'wins' ? 'overwinning' : 'wedstrijd'}`

/**
 * The rows of the card Mijlpalen, in the order of the card, for each number that the totals of
 * all seasons have reached, and the milestone that comes next. `totals` are the seasons of the
 * Eredivisie in the order they were played; `matches` are our matches of every season. The
 * milestone that comes next is the one with the fewest still to go, of the three kinds: a
 * matches, a win or a goal. It stands apart from the rows, so a number without a row (the
 * 500th win) can be next. Without a season there is none.
 */
export function milestonesOf(
  totals: readonly LeagueTotals[],
  matches: readonly AllMatch[],
): { next: NextMilestone | undefined; rows: Milestone[] } {
  const seasons = totals.toSorted((a, b) => a.season.localeCompare(b.season))
  const rows: Milestone[] = []
  const nexts: NextMilestone[] = []

  for (const { kind, rows: numbers, step } of kinds) {
    const all = seasons.reduce((sum, season) => sum + totalOf(kind, season), 0)

    for (const number of numbers) {
      let before = 0
      const season = seasons.find((candidate) => {
        const reached = before + totalOf(kind, candidate) >= number

        if (!reached) {
          before += totalOf(kind, candidate)
        }

        return reached
      })

      if (season !== undefined) {
        rows.push({ kind, match: matchOf(kind, number - before, season, matches), number, season: season.season })
      }
    }

    const number = (Math.floor(all / step) + 1) * step

    nexts.push({ kind, number, remaining: number - all })
  }

  return {
    next: seasons.length === 0 ? undefined : nexts.toSorted((a, b) => a.remaining - b.remaining)[0],
    rows,
  }
}

/**
 * The match in which a season passes a number, or undefined when we don't know it. It is known
 * when the season has as many played matches of the Eredivisie with a score as the standings
 * count: the first of them, by day, in which the total of the season reaches `needed`. A season
 * with fewer (or more) is not complete, so any match we named could be the wrong one.
 */
function matchOf(
  kind: MilestoneKind,
  needed: number,
  { played, season }: LeagueTotals,
  matches: readonly AllMatch[],
): AllMatch | undefined {
  const ofSeason = matches
    .filter(
      (match) =>
        match.season === season &&
        match.competition === 'Eredivisie' &&
        match.status === 'played' &&
        match.goalsFor !== null &&
        match.goalsAgainst !== null,
    )
    .toSorted((a, b) => a.matchDate.localeCompare(b.matchDate))

  if (ofSeason.length !== played) {
    return undefined
  }

  let running = 0

  return ofSeason.find((match) => (running += valueOf(kind, match)) >= needed)
}
