import { resultOf, type Scored } from './match-result'

/** How a cup match ended: in 90 minutes, after extra time or after a shoot-out. */
export type CupEnding = {
  drawn: number
  label: 'In 90 minuten' | 'Na strafschoppen' | 'Na verlenging'
  lost: number
  played: number
  won: number
}

/** What the count needs of a match. */
type CupMatch = Pick<Scored, 'penaltiesAgainst' | 'penaltiesFor'> & {
  competition: string
  extraTime: boolean
  goalsAgainst: null | number
  goalsFor: null | number
  status: string
}

const labels = ['In 90 minuten', 'Na verlenging', 'Na strafschoppen'] as const

/**
 * How our matches in the KNVB Beker ended, for the card Verlenging en strafschoppen of Beker
 * (#2020): a row for 90 minutes, for extra time and for a shoot-out, always in that order and
 * always all three, also with 0. Every played cup match with a score of every season counts,
 * the current season, the group stage of 1994/95 to 1997/98 and the Verliezersfinale of
 * 1997/98 included; a match called off or without a score does not. A match with the score of a
 * shoot-out ended after a shoot-out, one with extra time and no shoot-out after extra time, and
 * every other in 90 minutes. A shoot-out we won is a win and one we lost a loss, as everywhere
 * (`resultOf`, #845), so a draw can only be in the first row.
 */
export function cupEndingsOf(matches: readonly CupMatch[]): CupEnding[] {
  const rows = labels.map((label) => ({ drawn: 0, label, lost: 0, played: 0, won: 0 }))

  for (const match of matches) {
    const { goalsAgainst, goalsFor } = match

    if (match.competition !== 'KNVB Beker' || match.status !== 'played' || goalsFor === null || goalsAgainst === null) {
      continue
    }

    const shootOut =
      match.penaltiesFor !== null &&
      match.penaltiesFor !== undefined &&
      match.penaltiesAgainst !== null &&
      match.penaltiesAgainst !== undefined
    const row = rows[shootOut ? 2 : match.extraTime ? 1 : 0]!
    const result = resultOf({ ...match, goalsAgainst, goalsFor })

    row.played += 1
    row[result === 'win' ? 'won' : result === 'draw' ? 'drawn' : 'lost'] += 1
  }

  return rows
}
