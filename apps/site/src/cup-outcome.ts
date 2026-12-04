import type { PublicMatch } from '@fansite/db/queries'

/**
 * How a season of the cup ended for sc Heerenveen, when it is known (#1397). A lost season has
 * the `line` that Seizoen says, and the `round` we went out in with a capital, which the card
 * Per seizoen of Beker says (#1944): "Achtste finale", "Finale" for a lost final and "Halve
 * finale" for a season that ends in the Verliezersfinale.
 */
export type CupOutcome = { kind: 'lost'; line: string; round: string } | { kind: 'won' }

type CupMatch = Pick<
  PublicMatch,
  'competition' | 'goalsAgainst' | 'goalsFor' | 'matchDate' | 'penaltiesAgainst' | 'penaltiesFor' | 'round' | 'status'
>

/** The rounds that have a name we can put in a sentence; a bare number has not. */
const roundNames =
  /^(?:(?:Eerste|Tweede|Derde|Vierde|Vijfde) ronde|Achtste finale|Kwartfinale|Halve finale|Finale|Verliezersfinale)$/u

/**
 * The match that the two losers of the semi-finals played in 1997/98, for a place in Europe
 * (#1866). Whoever plays it was out of the cup in the semi-final, whatever the result.
 */
const consolationFinale = 'Verliezersfinale'

/**
 * How the cup ended for us in a season: `won` when the last match is a won final, and a line
 * such as "Uitgeschakeld in de achtste finale" when the last match is a lost one in a round
 * we can name (a lost final says "Verloren in de finale", and a season that ends in the
 * Verliezersfinale, won or lost, says "Uitgeschakeld in de halve finale"). Undefined while the
 * cup is still going (a match that is not played yet), when the last result is missing, and
 * for a round without a name, such as `Wedstrijd 6`. A season without cup matches has no
 * outcome.
 */
export function cupOutcomeOf(matches: readonly CupMatch[]): CupOutcome | undefined {
  const cup = matches
    .filter((match) => match.competition === 'KNVB Beker')
    .toSorted((a, b) => a.matchDate.localeCompare(b.matchDate))
  const last = cup.at(-1)

  if (last === undefined || last.status !== 'played' || !roundNames.test(last.round)) {
    return undefined
  }

  if (last.round === consolationFinale) {
    return { kind: 'lost', line: 'Uitgeschakeld in de halve finale', round: 'Halve finale' }
  }

  const won = wonBy(last)

  if (won === undefined) {
    return undefined
  }
  if (won) {
    return last.round === 'Finale' ? { kind: 'won' } : undefined
  }

  return {
    kind: 'lost',
    line: last.round === 'Finale' ? 'Verloren in de finale' : `Uitgeschakeld in de ${last.round.toLowerCase()}`,
    round: last.round,
  }
}

/**
 * Whether the cup of a season is still going for us, as far as the matches tell: the last cup
 * match is still to be played, or it is a won match that is not the final or the
 * Verliezersfinale, so another one follows. A cancelled match is not looked at.
 */
export function cupRunningOf(matches: readonly CupMatch[]) {
  const last = matches
    .filter((match) => match.competition === 'KNVB Beker' && match.status !== 'cancelled')
    .toSorted((a, b) => a.matchDate.localeCompare(b.matchDate))
    .at(-1)

  if (last === undefined) {
    return false
  }
  if (last.status === 'scheduled' || last.status === 'postponed') {
    return true
  }

  return last.status === 'played' && last.round !== 'Finale' && last.round !== consolationFinale && wonBy(last) === true
}

/**
 * How often sc Heerenveen won the KNVB Beker, as far as we know: the finals we know that we
 * played and won. A final whose round has no name, such as `Wedstrijd 6`, counts for nothing.
 */
export const cupFinalsWonOf = (matches: readonly CupMatch[]) =>
  matches.filter(
    (match) =>
      match.competition === 'KNVB Beker' &&
      match.round === 'Finale' &&
      match.status === 'played' &&
      wonBy(match) === true,
  ).length

/**
 * Whether sc Heerenveen won a played match: on the goals, and when those are level, on the
 * shoot-out. Undefined when the result is missing, or level without a shoot-out.
 */
function wonBy(match: CupMatch): boolean | undefined {
  if (match.goalsFor === null || match.goalsAgainst === null) {
    return undefined
  }
  if (match.goalsFor !== match.goalsAgainst) {
    return match.goalsFor > match.goalsAgainst
  }
  if (match.penaltiesFor === null || match.penaltiesAgainst === null || match.penaltiesFor === match.penaltiesAgainst) {
    return undefined
  }

  return match.penaltiesFor > match.penaltiesAgainst
}
