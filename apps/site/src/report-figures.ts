import type { PlayerReportStats } from '@fansite/db/match-reports'
import type { PlayerFiguresRow, TopScorersTableMatch, TopScorersTableRow } from '@fansite/design-system'

import { formatNumber } from '@fansite/design-system/number'
import { capitaliseName } from '@fansite/shared/player-name'

import { playerHref } from './player-address'
import { personNameParts, personSortName } from './player-name'

// What the cards of the page Spelers work out from the match reports (#832): the lists of the
// assists, the minutes, the substitutes who scored (#1224), the whole matches, the times off
// and the times on (#1881), the cards (#1893), the goalkeepers (#1894), and the table of all
// the players. The numbers come from `readPlayerReportStats`, which counts the reports that
// are `klaar`; this file only puts them in order and in the shape the components show.

/** How many places the lists of the assists and the minutes have, as the goal scorers do. */
export const reportPlaces = 5

/**
 * A figure the lists are for. `substituted` is the times a player came on (the column
 * `substituted`, ingevallen) and `substitutedOff` the times he went off for another player.
 * `cards` is the yellow and the red cards together.
 */
export type RankedFigure =
  'assists' | 'cards' | 'minutes' | 'substituted' | 'substitutedOff' | 'substituteGoals' | 'wholeMatches'

/**
 * The yellow and the red cards of a player, as the columns Geel and Rood of the table of all
 * the players count them: a yellow-red card counts as a yellow and a red card.
 */
const cardsOf = (stats: PlayerReportStats) => ({
  red: stats.redCards + stats.yellowRedCards,
  yellow: stats.yellowCards + stats.yellowRedCards,
})

/** A row of the card Doelmannen: a goalkeeper with his matches, minutes and clean sheets. */
export type GoalkeeperRow = {
  cleanSheets: number
  givenName?: string | undefined
  href?: string
  id: number
  matches: number
  minutes: number
  name: string
  /** What the column of the names sorts on: the family name without its prefix. */
  sortName: string
  surname: string
}

/** The figures of the players of a season and a competition choice, and what they rest on. */
export type ReportFigures = {
  /** Whether any of the `known` reports comes from TheStatsAPI, which the credit then says. */
  fromStatsApi?: boolean
  /**
   * The goals of sc Heerenveen in the `known` matches, own goals of the opponent included: what
   * the card Invallers die scoorden sets the goals of the substitutes against.
   */
  goalsFor: number
  /** The played matches of the choice that have a report that is `klaar`. */
  known: number
  /**
   * The most minutes a player can have in those matches: 90 for each, and 120 for a match that
   * went to extra time.
   */
  maxMinutes: number
  /** The played matches of the choice. */
  played: number
  players: PlayerReportStats[]
  /** Whether any match of the season has a report that is `klaar`, whatever the choice is. */
  seasonHasReports: boolean
}

/**
 * Whether the reports say enough about the season for a fact about minutes or assists: at
 * least half of the played matches have a report that is `klaar`. A fact from 2 of 39 matches
 * says nothing about the season, and a share grows with it, also for an old season.
 */
export const reportsCoverSeason = ({ known, played }: Pick<ReportFigures, 'known' | 'played'>) =>
  played > 0 && known * 2 >= played

/**
 * The minutes of a player as a share of the most he could have played (`maxMinutes`), as the
 * cards Minuten show it (#1998): `100%` for all of them, and one decimal for less, such as
 * `87,5%`. A share that rounds up to 100 stays `99,9%`, so only a player who played every
 * minute has `100%`.
 */
export function playingTimeShare(minutes: number, maxMinutes: number): string {
  if (minutes >= maxMinutes) {
    return '100%'
  }

  return `${formatNumber(Math.min(99.9, Math.round((minutes / maxMinutes) * 1000) / 10), 1)}%`
}

/** The line under a card Minuten: what its shares are of. */
export const maxMinutesSentence = ({ known, maxMinutes }: Pick<ReportFigures, 'known' | 'maxMinutes'>) =>
  `Van het maximum van ${formatNumber(maxMinutes)} minuten in ${known} ${known === 1 ? 'wedstrijd' : 'wedstrijden'}.`

/** The places of the minutes with the share of each in their text (`playingTimeShare`). */
export const withPlayingTimeShares = (rows: readonly TopScorersTableRow[], maxMinutes: number): TopScorersTableRow[] =>
  rows.map((row) => ({ ...row, text: playingTimeShare(row.goals, maxMinutes) }))

/**
 * The rows of the table of all the players: everybody who stood in a report, the most minutes
 * first and then by name, so a player of the bench who did not come on is at the end with
 * zeros.
 */
export function figureRows(players: readonly PlayerReportStats[]): PlayerFiguresRow[] {
  return players
    .toSorted((a, b) => b.minutes - a.minutes || byName(a, b))
    .map((stats) => ({
      assists: stats.assists,
      goals: stats.goals,
      id: stats.playerId,
      minutes: stats.minutes,
      started: stats.starts,
      substituted: stats.substitutions,
      substitutedOff: stats.substitutedOff,
      ...cardsOf(stats),
      ...nameOf(stats),
      ...hrefOf(stats),
    }))
}

/**
 * The rows of the card Doelmannen (#1894): every player of ours with the line `doelman` who
 * stood in a report, also on the bench without coming on, the most minutes first and then by
 * name. The matches are the ones he played, in the line-up or from the bench, and the clean
 * sheets those of `cleanSheets`.
 */
export function goalkeeperRows(players: readonly PlayerReportStats[]): GoalkeeperRow[] {
  return players
    .filter((stats) => stats.personLine === 'doelman')
    .toSorted((a, b) => b.minutes - a.minutes || byName(a, b))
    .map((stats) => ({
      cleanSheets: stats.cleanSheets,
      id: stats.playerId,
      matches: stats.matches,
      minutes: stats.minutes,
      name: stats.name,
      sortName: sortNameOf(stats),
      ...nameOf(stats),
      ...hrefOf(stats),
    }))
}

/**
 * The places of a list of assists, minutes or another figure of `RankedFigure`: the players
 * with more than nothing, from the most down, equal figures sharing a place (the first of them
 * is the place, so two players on the second place are followed by the fourth). The list is cut
 * to the first five places when `top` is set, and a tie that reaches over the edge keeps all
 * its players, as the goal scorers do. Each place is a row, with every player who shares it.
 * For the cards, players who share a place share a row only when they have as many yellow and
 * as many red cards; another split gets a row of its own on the same place. For the goals of
 * substitutes every player has a row of their own, also on a shared place, because only a row
 * with one player opens to the player's matches (#2098).
 */
export function rankedPlaces(
  players: readonly PlayerReportStats[],
  figure: RankedFigure,
  top: boolean,
): { rows: TopScorersTableRow[]; total: number } {
  const counted = players
    .filter((stats) => rankedCount(stats, figure) > 0)
    .toSorted((a, b) => rankedCount(b, figure) - rankedCount(a, figure) || byName(a, b))
  const rows: TopScorersTableRow[] = []

  for (const stats of counted) {
    const count = rankedCount(stats, figure)
    const position = counted.findIndex((other) => rankedCount(other, figure) === count) + 1
    const player = { id: stats.playerId, ...nameOf(stats), ...hrefOf(stats) }
    const shown = shownOf(stats, figure)
    const same =
      figure === 'substituteGoals'
        ? undefined
        : rows.find((row) => row.position === position && row.goals === shown.goals && row.second === shown.second)

    if (top && position > reportPlaces) {
      continue
    }
    if (same === undefined) {
      rows.push({ ...shown, players: [player], position })
    } else {
      same.players.push(player)
    }
  }

  return { rows, total: counted.length }
}

/**
 * The rows of the card Invallers die scoorden with the matches of each player under them
 * (#2098), and the name of that list for a screen reader. `matchesOf` gives the matches of a
 * player by the id of the player.
 */
export const withSubstituteMatches = (
  rows: readonly TopScorersTableRow[],
  matchesOf: (playerId: number) => TopScorersTableMatch[],
): TopScorersTableRow[] =>
  rows.map((row) => ({
    ...row,
    players: row.players.map((player) => ({
      ...player,
      matches: matchesOf(Number(player.id)),
      matchesCaption: `De wedstrijden waarin ${[player.givenName, player.surname].filter(Boolean).join(' ')} als invaller scoorde`,
    })) as TopScorersTableRow['players'],
  }))

/**
 * The sentence over the card Invallers die scoorden (#2098): the goals of all substitutes out
 * of the goals we scored in the matches the card rests on. With one goal in all, "1 van de 1"
 * would be no Dutch, so it says that it was the only one.
 */
export function substituteGoalsSentence({ goalsFor, players }: Pick<ReportFigures, 'goalsFor' | 'players'>): string {
  const goals = players.reduce((total, player) => total + player.substituteGoals, 0)

  return goalsFor === 1
    ? 'Invallers maakten het enige doelpunt.'
    : `Invallers maakten ${formatNumber(goals)} van de ${formatNumber(goalsFor)} doelpunten.`
}

/** Players by name: the family name without its prefix, then the whole name. */
function byName(a: PlayerReportStats, b: PlayerReportStats) {
  return sortNameOf(a).localeCompare(sortNameOf(b), 'nl') || a.name.localeCompare(b.name, 'nl')
}

/** The page of a player of the reports, when his person has one. */
function hrefOf(stats: PlayerReportStats) {
  const href = playerHref(stats.personSlug)

  return href === undefined ? {} : { href }
}

/** A player's name in the two parts `PlayerName` shows: his person's, else the whole name. */
function nameOf(stats: PlayerReportStats) {
  return personNameParts(stats) ?? { givenName: capitaliseName(stats.name), surname: '' }
}

/** The count of a player that each list ranks by. */
function rankedCount(stats: PlayerReportStats, figure: RankedFigure) {
  if (figure === 'cards') {
    const { red, yellow } = cardsOf(stats)

    return yellow + red
  }

  return figure === 'substituted' ? stats.substitutions : stats[figure]
}

/**
 * What a row of a list shows: the count it ranks by, or for the cards the yellow ones, with the
 * red ones in the second column.
 */
function shownOf(stats: PlayerReportStats, figure: RankedFigure): { goals: number; second?: number } {
  if (figure === 'cards') {
    const { red, yellow } = cardsOf(stats)

    return { goals: yellow, second: red }
  }

  return { goals: rankedCount(stats, figure) }
}

/** What puts players with the same figure in order: the family name, then the whole name. */
function sortNameOf(stats: PlayerReportStats) {
  return personSortName(stats) || stats.name
}
