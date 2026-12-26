import type { PublicMatch } from '@fansite/db/queries'
import type { TopScorersTableRow } from '@fansite/design-system'

import { missingData } from './DataLine'
import { partlyKnownScorers, scorersByPlace, scorersCoverage, topScorersOf } from './matches'
import { rankedPlaces, type ReportFigures, reportsCoverSeason } from './report-figures'
import { cardPlayers, type SeasonSquad } from './season-squad'

/**
 * The facts of the card "Meer van 2026/27" on Spelers, one for each theme page of the players:
 * the scorers of the season, the player with the most minutes, and how many players of the
 * squad come from abroad. A theme without data of the season has no fact. Each comes from the
 * calculation of the card on the theme page, over every match of the season: the card on the
 * page of the theme may count the league alone, the fact never does.
 */

/**
 * The levels at which the list of players is probably the whole squad. The card Herkomst door
 * de jaren hatches the bar of every other level, so the two agree.
 */
export const completeLevels: readonly string[] = ['bijna', 'compleet']

/** Who played most minutes in a season. */
export type MinutesFact = {
  minutes: number
  missing: string | undefined
  place: TopScorersTableRow
}

/** How many players of the squad of a season come from abroad. */
export type OriginFact = {
  /** The players of the squad with a country other than the Netherlands. */
  foreign: number
  /** The players of the squad with a country. */
  known: number
}

/** Who scored most in a season, and how many players scored. */
export type ScorersFact = {
  /** How many goals the first place has, each. */
  goals: number
  /** The sentence of what we don't know of the matches of the season, if any. */
  missing: string | undefined
  /**
   * For a season whose scorers we know too few of (#2610): the sentence that says how many,
   * which the card shows instead of the first place.
   */
  partly?: string | undefined
  /** The first place: one player, two players, or a crowd, which the card names by number. */
  place: TopScorersTableRow
  /** How many players scored, as the card Doelpuntenmakers counts them. */
  scorers: number
}

/**
 * How many players of `players` come from abroad: a country other than `NL`, the country that
 * the card Doelpunten per land counts by. A player without a country counts in neither number.
 */
export function foreignPlayersOf(players: readonly { country: null | string }[]): OriginFact {
  const known = players.filter(({ country }) => country !== null)

  return { foreign: known.filter(({ country }) => country !== 'NL').length, known: known.length }
}

/**
 * The player with the most minutes, or undefined for a season in which less than half of the
 * played matches have a match report (see `reportsCoverSeason`) or without a player with a
 * minute. Several players with the same minutes share the place, as on the card Minuten.
 */
export function minutesFactOf(figures: ReportFigures | undefined): MinutesFact | undefined {
  if (figures === undefined || !reportsCoverSeason(figures)) {
    return undefined
  }

  const [place] = rankedPlaces(figures.players, 'minutes', false).rows

  return place === undefined
    ? undefined
    : { minutes: place.goals, missing: missingData(figures.known, figures.played, 'de minuten'), place }
}

/**
 * The share of foreign players of the squad of the season, or undefined for a season whose
 * squad is probably not complete (the level of `squad_completeness` is not `bijna` or
 * `compleet`) or has no player with a country.
 */
export function originFactOf(squad: SeasonSquad): OriginFact | undefined {
  if (squad.completeness === undefined || !completeLevels.includes(squad.completeness.level)) {
    return undefined
  }

  const origin = foreignPlayersOf(cardPlayers(squad))

  return origin.known === 0 ? undefined : origin
}

/**
 * The scorers of the season, or undefined for a season without a goal. The first place is the
 * first place of the card Doelpuntenmakers, so it shares it between players.
 */
export function scorersFactOf(matches: PublicMatch[]): ScorersFact | undefined {
  const scorers = topScorersOf(matches, 'all')
  const [place] = scorersByPlace(scorers)

  if (place === undefined) {
    return undefined
  }

  const { known, played } = scorersCoverage(matches, 'all')

  const partly = partlyKnownScorers(matches)

  return {
    goals: place.goals,
    // The sentence of `partly` says what is missing.
    missing: partly === undefined ? missingData(known, played, 'de doelpuntenmakers') : undefined,
    partly,
    place,
    scorers: scorers.length,
  }
}
