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
 * `cards` is the yellow and the red cards together, and `goalInvolvement` the goals and the
 * assists together (#2289). `minutesPerGoal` (#2292) is the minutes of a player divided by his
 * goals, the one list in which a lower figure is better (`minutesPerGoalPlaces`).
 */
export type RankedFigure =
  | 'assists'
  | 'cards'
  | 'goalInvolvement'
  | 'minutes'
  | 'minutesPerGoal'
  | 'substituted'
  | 'substitutedOff'
  | 'substituteGoals'
  | 'wholeMatches'

/**
 * The yellow and the red cards of a player, as the columns Geel and Rood of the table of all
 * the players count them: a yellow-red card counts as a yellow and a red card.
 */
export const cardsOf = (stats: PlayerReportStats) => ({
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
 * How many goals of our players the reports of a season need before the card Betrokken bij
 * doelpunten (#2289) may show, penalties left out (#2299): a few goals at the start of a season
 * decide nothing.
 */
export const involvementMinGoals = 10

/**
 * The percentage of those goals that must have an assist: 70. A total of goals and assists puts
 * players in an order, and that order is unfair when the assists are missing. A penalty never
 * has an assist, so the goals this is counted over leave the penalties out (#2299): they say
 * nothing about how complete the assists are. The card Assists has no such limit: its figure
 * only says how many assists we know.
 */
export const involvementMinAssistPercent = 70

/**
 * Whether a season has the card Betrokken bij doelpunten (#2289): the reports cover it
 * (`reportsCoverSeason`), they have at least `involvementMinGoals` goals of our players, and at
 * least `involvementMinAssistPercent` per cent of those goals has an assist. The goals are
 * those that can have an assist: a penalty never has one, and an own goal is not counted for a
 * player at all (#2299). The figures are those of the whole season, whatever competition the
 * reader chose, so the card does not come and go with the switch.
 */
export function hasGoalInvolvement(figures: Pick<ReportFigures, 'known' | 'played' | 'players'>): boolean {
  const goals = figures.players.reduce((total, player) => total + player.goals - player.penalties, 0)
  const assists = figures.players.reduce((total, player) => total + player.assists, 0)

  return (
    reportsCoverSeason(figures) &&
    goals >= involvementMinGoals &&
    // Whole numbers, so exactly 70% counts and no rounding decides.
    assists * 100 >= goals * involvementMinAssistPercent
  )
}

/**
 * How many goals a player needs in the reports before the card Minuten per doelpunt (#2292)
 * lists him: with one or two goals the figure is a coincidence of the minutes.
 */
export const minutesPerGoalMinGoals = 3

/**
 * The minutes per goal of a player, in whole minutes, or undefined when he has fewer goals than
 * `minutesPerGoalMinGoals` or no minutes: the one place this figure is worked out.
 */
export const minutesPerGoalOf = (stats: Pick<PlayerReportStats, 'goals' | 'minutes'>) =>
  stats.goals >= minutesPerGoalMinGoals && stats.minutes > 0 ? Math.round(stats.minutes / stats.goals) : undefined

/**
 * The places of the card Minuten per doelpunt (#2292): the players with at least
 * `minutesPerGoalMinGoals` goals and some minutes, by their minutes divided by their goals,
 * rounded to whole minutes, the lowest first. Equal rounded figures share a place and the next
 * place is skipped, and players of a place are in order of name. With `top` the list stops at
 * the places `reportPlaces`, keeping everybody of the last place. A row's `goals` is the figure
 * and its `text` is the figure with a dot at the thousands. `total` is how many players have a
 * figure.
 */
export function minutesPerGoalPlaces(
  players: readonly PlayerReportStats[],
  top: boolean,
): { rows: TopScorersTableRow[]; total: number } {
  const counted = players
    .map((stats) => ({ figure: minutesPerGoalOf(stats), stats }))
    .filter((one): one is { figure: number; stats: PlayerReportStats } => one.figure !== undefined)
    .toSorted((a, b) => a.figure - b.figure || byName(a.stats, b.stats))
  const rows: TopScorersTableRow[] = []

  for (const { figure, stats } of counted) {
    const position = counted.findIndex((other) => other.figure === figure) + 1

    if (top && position > reportPlaces) {
      continue
    }

    const player = { id: stats.playerId, ...nameOf(stats), ...hrefOf(stats) }
    const same = rows.find((row) => row.position === position)

    if (same === undefined) {
      rows.push({ goals: figure, players: [player], position, text: formatNumber(figure) })
    } else {
      same.players.push(player)
    }
  }

  return { rows, total: counted.length }
}

/**
 * The line under the card Minuten per doelpunt (#2292) that says what it counts: the goals of
 * our players in the matches with a report (`goals`, own goals of the opponent and ours not
 * included) out of all the goals the list of scorers counts for the choice (`allGoals`), and
 * the matches with a report out of the played ones. When the reports have every match and every
 * goal, it says only that it counts all of them.
 */
export function minutesPerGoalSentence(
  { known, played, players }: Pick<ReportFigures, 'known' | 'played' | 'players'>,
  allGoals: number,
): string {
  const goals = players.reduce((total, player) => total + player.goals, 0)

  if (known === played && goals === allGoals) {
    return allGoals === 1 ? 'Telt het enige doelpunt.' : `Telt alle ${formatNumber(allGoals)} doelpunten.`
  }

  return `Telt ${formatNumber(goals)} van de ${formatNumber(allGoals)} ${allGoals === 1 ? 'doelpunt' : 'doelpunten'}, uit ${formatNumber(known)} van de ${formatNumber(played)} wedstrijden.`
}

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
  if (figure === 'minutesPerGoal') {
    return minutesPerGoalPlaces(players, top)
  }

  // The goals and the assists together put the player with more goals first at the same total,
  // and only players with the same goals and assists share a place.
  const tieBreak = (stats: PlayerReportStats) => (figure === 'goalInvolvement' ? stats.goals : 0)
  const counted = players
    .filter((stats) => rankedCount(stats, figure) > 0)
    .toSorted((a, b) => rankedCount(b, figure) - rankedCount(a, figure) || tieBreak(b) - tieBreak(a) || byName(a, b))
  const rows: TopScorersTableRow[] = []

  for (const stats of counted) {
    const count = rankedCount(stats, figure)
    const position =
      counted.findIndex((other) => rankedCount(other, figure) === count && tieBreak(other) === tieBreak(stats)) + 1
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

/** Players by name: the family name without its prefix, then the whole name. */
export function byName(a: PlayerReportStats, b: PlayerReportStats) {
  return sortNameOf(a).localeCompare(sortNameOf(b), 'nl') || a.name.localeCompare(b.name, 'nl')
}

/** The page of a player of the reports, when his person has one. */
export function hrefOf(stats: PlayerReportStats) {
  const href = playerHref(stats.personSlug)

  return href === undefined ? {} : { href }
}

/** A player's name in the two parts `PlayerName` shows: his person's, else the whole name. */
export function nameOf(stats: PlayerReportStats) {
  return personNameParts(stats) ?? { givenName: capitaliseName(stats.name), surname: '' }
}

/** What puts players with the same figure in order: the family name, then the whole name. */
export function sortNameOf(stats: PlayerReportStats) {
  return personSortName(stats) || stats.name
}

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

/** The count of a player that each list ranks by. */
function rankedCount(stats: PlayerReportStats, figure: RankedFigure) {
  if (figure === 'cards') {
    const { red, yellow } = cardsOf(stats)

    return yellow + red
  }

  if (figure === 'goalInvolvement') {
    return stats.goals + stats.assists
  }

  if (figure === 'minutesPerGoal') {
    return minutesPerGoalOf(stats) ?? 0
  }

  return figure === 'substituted' ? stats.substitutions : stats[figure]
}

/**
 * What a row of a list shows: the count it ranks by, or for the cards the yellow ones, with the
 * red ones in the second column. For the goals and the assists together it is the goals, with
 * the assists in the second column and the total in the third.
 */
function shownOf(stats: PlayerReportStats, figure: RankedFigure): { goals: number; second?: number; third?: number } {
  if (figure === 'goalInvolvement') {
    return { goals: stats.goals, second: stats.assists, third: stats.goals + stats.assists }
  }

  if (figure === 'cards') {
    const { red, yellow } = cardsOf(stats)

    return { goals: yellow, second: red }
  }

  return { goals: rankedCount(stats, figure) }
}
