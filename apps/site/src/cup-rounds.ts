import { cupRunning, type CupSeason, type SeasonMatch } from './cup-europe-seasons'

/** The rows of the card Hoe ver we kwamen, from the furthest round to the earliest. */
export const cupRounds = ['Finale', 'Halve finale', 'Kwartfinale', 'Achtste finale', 'Eerder'] as const

export type CupRound = (typeof cupRounds)[number]

export type CupRoundCount = { round: CupRound; seasons: number }

/**
 * The seasons whose Vierde ronde was the round of the last sixteen, as the pages `KNVB Beker
 * <season>` of the Dutch Wikipedia have it: in 1992/93 and 2008/09 the Kwartfinales came next,
 * and in 2009/10 the round after the Derde ronde is the Achtste finale there. In 2010/11 the
 * Vierde ronde was the round of the last 32, with the Achtste finales after it (#1944).
 */
const lastSixteenFourthRounds: ReadonlySet<string> = new Set(['1992/93', '2008/09', '2009/10'])

/**
 * The row of the last round we played in a season. Only the rounds counted from the end mean
 * the same every year, so they have a row of their own. The Vierde ronde is the Achtste finale
 * in a season where it was the round of the last sixteen (see `lastSixteenFourthRounds`), and
 * Eerder in any other, such as 2010/11. The Verliezersfinale of 1997/98 is played by the losers
 * of the semi-finals. The other numbered rounds (the Eerste, Tweede, Derde and Vijfde ronde)
 * and the group stage of 1994/95 to 1997/98 are Eerder. A round we cannot place, such as
 * `Wedstrijd 6` before #1866 named the old rounds, has no row.
 */
function rowOf(round: string, season: string): CupRound | undefined {
  switch (round) {
    case 'Achtste finale':
      return 'Achtste finale'
    case 'Finale':
    case 'Halve finale':
    case 'Kwartfinale':
      return round
    case 'Verliezersfinale':
      return 'Halve finale'
    case 'Vierde ronde':
      return lastSixteenFourthRounds.has(season) ? 'Achtste finale' : 'Eerder'
    default:
      return /^(?:(?:Eerste|Tweede|Derde|Vijfde) ronde|Groepsfase\b)/u.test(round) ? 'Eerder' : undefined
  }
}

/**
 * Whether a season of the cup counts: an earlier season always, and the current one only once
 * we are out of the cup or have played the final. While the cup is still going, or while we do
 * not know how the last match ended, its last round may not be the last one.
 */
const ended = ({ last, progress, season }: CupSeason<SeasonMatch>, current: string) =>
  season !== current || last?.round === 'Finale' || (progress.kind === 'text' && progress.text !== cupRunning)

/**
 * How often each season of the cup ended in each round (#1939): a season counts once, in the
 * row of the last round we played (see `cupSeasonsOf`, which Per seizoen on Beker shows too, so
 * the two cards say the same). A won final counts as Finale. A season without a played match
 * counts for nothing, as does a cancelled match. The rows go from the Finale to Eerder, and a
 * row without a season is left out.
 */
export function cupRoundsOf(seasons: readonly CupSeason<SeasonMatch>[], current: string): CupRoundCount[] {
  const counts = new Map<CupRound, number>()

  for (const season of seasons) {
    const row =
      season.last === undefined || !ended(season, current) ? undefined : rowOf(season.last.round, season.season)

    if (row !== undefined) {
      counts.set(row, (counts.get(row) ?? 0) + 1)
    }
  }

  return cupRounds.flatMap((round) => {
    const count = counts.get(round)

    return count === undefined ? [] : [{ round, seasons: count }]
  })
}
