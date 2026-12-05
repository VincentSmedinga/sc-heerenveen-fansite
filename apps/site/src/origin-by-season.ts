import type { CompletenessLevel } from '@fansite/db/squad-completeness'

import { formatNumber } from '@fansite/design-system/number'

import { completeLevels, foreignPlayersOf } from './players-more'

/**
 * The card Herkomst door de jaren on Historie of Spelers: per season the players with a row in
 * the squad, once per person, and how many of them come from abroad. A player is foreign when
 * the country of the person is not `NL`, the country the cards Doelpunten per land and the
 * overview of the players count by (`foreignPlayersOf`). A player without a country counts in
 * neither number.
 */

/** What the card shows: the seasons, from the first, and how many players have no country. */
export type OriginBySeason = {
  /** The players of a squad, each once, that have no country. */
  missing: number
  /** The players with a row in a squad, each once. */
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
 * The seasons of the card, from the first with a squad to the last. `seasonsOfPerson` gives the
 * seasons of each person in a squad (`getPersonSeasons`), `traits` the country of a person, and
 * `levels` the level of the completeness of each squad (`getSquadLevels`): a season without a
 * level, or with `deels`, `weinig` or `onbekend`, is probably not complete.
 */
export function originBySeasonOf(
  seasonsOfPerson: ReadonlyMap<number, readonly string[]>,
  traits: ReadonlyMap<number, { country: null | string }>,
  levels: ReadonlyMap<string, CompletenessLevel>,
): OriginBySeason {
  const squads = new Map<string, { country: null | string }[]>()
  let players = 0
  let missing = 0

  for (const [person, list] of seasonsOfPerson) {
    const own = new Set(list)

    if (own.size === 0) {
      continue
    }

    const country = traits.get(person)?.country ?? null

    players += 1
    missing += country === null ? 1 : 0

    for (const season of own) {
      squads.set(season, [...(squads.get(season) ?? []), { country }])
    }
  }

  const seasons = [...squads.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([season, squad]) => {
      const level = levels.get(season)
      // The rule of the fact on Spelers ("Meer van"), so the two count a player alike.
      const { foreign, known } = foreignPlayersOf(squad)

      return {
        foreign,
        incomplete: level === undefined || !completeLevels.includes(level),
        known,
        season,
        share: known === 0 ? undefined : foreign / known,
      }
    })

  return { missing, players, seasons }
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
