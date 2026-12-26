import { formatNumber } from '@fansite/design-system/number'

import { completeLevels, foreignPlayersOf } from './players-more'
import { type PersonSeason, squadPersonsOf, type SquadSources } from './season-squad'

/**
 * The card Herkomst door de jaren on Selecties of Spelers: per season the players of the squad,
 * once per person, and how many of them come from abroad. These are the players that the card
 * Selectie and the fact in Meer van count (`squadPersonsOf`, #1954): without the players we
 * know only from a match report, unless the reports are the best source of the season or the
 * editors marked the squad as complete. A player is foreign when the country of the person is
 * not `NL`, the country the cards Doelpunten per land and the overview of the players count by
 * (`foreignPlayersOf`). A player without a country counts in neither number.
 */

/** What the card shows: the seasons, from the first, and how many players have no country. */
export type OriginBySeason = {
  /** The players the card counts in a squad, each once, that have no country. */
  missing: number
  /** The players the card counts in a squad, each once. */
  players: number
  seasons: OriginSeason[]
}

/** One season of the card. */
export type OriginSeason = {
  /** The players of the squad with a country other than the Netherlands. */
  foreign: number
  /** Whether the squad is probably not complete: its bar is hatched. */
  incomplete: boolean
  /** The players of the squad with a country. */
  known: number
  /** `1990/91`. */
  season: string
  /**
   * `foreign` as a share of `known`, from 0 to 1, or undefined without a player with a country.
   */
  share: number | undefined
}

/**
 * The seasons of the card, from the first with a squad to the last. `rows` gives the seasons of
 * each person in a squad with the source of the row (`getPersonSeasonSources`), `traits` the
 * country of a person, and `completeness` the completeness of each squad
 * (`getSquadCompleteness`), which decides with the sources who counts: a season without a
 * level, or with `deels`, `weinig` or `onbekend`, is probably not complete.
 */
export function originBySeasonOf(
  rows: readonly PersonSeason[],
  traits: ReadonlyMap<number, { country: null | string }>,
  completeness: ReadonlyMap<string, SquadSources>,
): OriginBySeason {
  const persons = new Set<number>()
  const countryOf = (person: number) => traits.get(person)?.country ?? null

  const seasons = [...squadPersonsOf(rows, completeness)]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([season, squad]) => {
      const level = completeness.get(season)?.level

      for (const person of squad) {
        persons.add(person)
      }

      // The rule of the fact on Spelers ("Meer van"), over the same players (`squadPersonsOf`),
      // so the two give the same numbers for a season, with three exceptions (#1954). The fact
      // counts rows: a row without a person, and a person twice with two rows in one season.
      // And it takes the country of the row when the person has none. None of the three is in
      // the copy of acceptance of 25 November 2026.
      const { foreign, known } = foreignPlayersOf(squad.map((person) => ({ country: countryOf(person) })))

      return {
        foreign,
        incomplete: level === undefined || !completeLevels.includes(level),
        known,
        season,
        share: known === 0 ? undefined : foreign / known,
      }
    })

  const missing = [...persons].filter((person) => countryOf(person) === null).length

  return { missing, players: persons.size, seasons }
}

/**
 * The sentence above the chart, with the numbers of the story: "Het aandeel buitenlandse
 * spelers in de selectie, per seizoen. In 1990/91 was 1 van de 24 spelers buitenlands, in
 * 2008/09 30 van de 48." A first season with one player with a country says so in words, as
 * "1 van de 1" reads oddly: "In 1990/91 was de enige speler met een bekend land buitenlands".
 */
export function originSentenceOf(story: readonly OriginSeason[]): string {
  const [first, peak] = story
  const lead = 'Het aandeel buitenlandse spelers in de selectie, per seizoen.'

  if (first === undefined) {
    return lead
  }

  const firstCount = first.foreign === 0 ? 'geen' : formatNumber(first.foreign)
  const firstPart =
    first.known === 1
      ? `In ${first.season} was de enige speler met een bekend land ${first.foreign === 0 ? 'niet ' : ''}buitenlands`
      : `In ${first.season} was ${firstCount} van de ${formatNumber(first.known)} spelers buitenlands`

  return peak === undefined
    ? `${lead} ${firstPart}.`
    : `${lead} ${firstPart}, in ${peak.season} ${formatNumber(peak.foreign)} van de ${formatNumber(peak.known)}.`
}

/**
 * The two seasons that tell the story: the first, and the one with the highest share among the
 * seasons whose squad is probably complete, the earliest of a tie. A squad that is probably
 * not complete doesn't tell it. The second is left out when it is the first, or has a share no
 * higher than the first.
 */
export function originStoryOf(seasons: readonly OriginSeason[]): OriginSeason[] {
  const first = seasons.find(({ share }) => share !== undefined)

  if (first === undefined) {
    return []
  }

  const peak = seasons
    .filter(({ incomplete, share }) => !incomplete && share !== undefined)
    .reduce<OriginSeason | undefined>(
      (best, season) => ((season.share ?? 0) > (best?.share ?? -1) ? season : best),
      undefined,
    )

  return peak === undefined || peak === first || (peak.share ?? 0) <= (first.share ?? 0) ? [first] : [first, peak]
}
