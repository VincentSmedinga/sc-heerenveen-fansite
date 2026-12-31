import type { PlayerRecordStats } from '@fansite/db/match-records'
import type { CardTotals, UnrecordedSeasonCards } from '@fansite/db/unrecorded-cards'
import type { PlayerFiguresRow, TopScorersTableMatch, TopScorersTableRow } from '@fansite/design-system'

import { formatNumber } from '@fansite/design-system/number'
import { capitaliseName } from '@fansite/shared/player-name'

import { isKnownEnough, knownEnoughPercent } from './known-enough'
import { playerHref } from './player-address'
import { personNameParts, personSortName } from './player-name'
import { cutTopPlaces } from './top-places'

// What the cards of the page Spelers work out from the match records (#832): the lists of the
// assists, the minutes, the substitutes who scored (#1224), the whole matches, the times off
// and the times on (#1881), the cards (#1893), the goalkeepers (#1894), and the table of all
// the players. The numbers come from `readPlayerRecordStats`, which reads the records that
// count (`countsForPlayers`); this file only puts them in order and in the shape the
// components show.

/**
 * A figure the lists are for. `substituted` is the times a player came on (the column
 * `substituted`, ingevallen) and `substitutedOff` the times he went off for another player.
 * `cards` is the yellow and the red cards together, and `goalInvolvement` the goals and the
 * assists together (#2289).
 */
export type RankedFigure =
  | 'assists'
  | 'cards'
  | 'goalInvolvement'
  | 'minutes'
  | 'substituted'
  | 'substitutedOff'
  | 'substituteGoals'
  | 'wholeMatches'

/** The yellow and the red cards of a player, as `cardsCounted` counts them in each match. */
export const cardsOf = ({ redCards, yellowCards }: PlayerRecordStats) => ({ red: redCards, yellow: yellowCards })

/** A row of the card Doelmannen: a goalkeeper with his matches, minutes and clean sheets. */
export type GoalkeeperRow = {
  cleanSheets: number
  givenName?: string | undefined
  href?: string
  id: number
  matches: number
  minutes: number | undefined
  name: string
  /** What the column of the names sorts on: the family name without its prefix. */
  sortName: string
  surname: string
}

/** The figures of the players of a season and a competition choice, and what they rest on. */
export type RecordFigures = {
  /**
   * The goals of each player in every played match of the choice, by `playerId`. It is set only
   * when the choice has a line-up of some of its matches and not of all of them (#2834, see
   * `withEveryGoal`): the tables then count these, and `goals` of a player stays what the
   * records say.
   */
  everyGoal?: ReadonlyMap<number, number>
  /** Whether any of the `known` records comes from TheStatsAPI, which the credit then says. */
  fromStatsApi?: boolean
  /**
   * The goals of sc Heerenveen in the `known` matches, own goals of the opponent included: what
   * the card Invallers die scoorden sets the goals of the substitutes against.
   */
  goalsFor: number
  /** The played matches of the choice that have a record that counts. */
  known: number
  /**
   * The most minutes a player can have in those matches: 90 for each, and 120 for a match that
   * went to extra time.
   */
  maxMinutes: number
  /** The played matches of the choice. */
  played: number
  players: PlayerRecordStats[]
  /** Whether any match of the season has a record that counts, whatever the choice is. */
  seasonHasRecords: boolean
  /**
   * Set when the season has cards of matches without a record (#2730), in any competition. The
   * cards of the players in `players` include those of the choice. `carded` are the players who
   * got one of them, and `unattributed` the cards of a name that is no player of the season.
   */
  unrecorded?: {
    carded: ReadonlySet<number>
    /** Set when none of them comes from the pages of the seasons (#2834). */
    fromRecordsOnly?: true
    unattributed: CardTotals
  }
}

/** How two yellow cards in one match count, for the line at the foot of a card (#2950). */
export const twoYellowsSentence = 'Twee keer geel in een wedstrijd telt als 1 gele en 1 rode kaart.'

/** The sentence of a figure of cards when we may miss some (#2526, #2730). */
export const unknownCardsNote = 'Niet van elke wedstrijd van dit seizoen kennen we de kaarten.'

/**
 * Whether the cards of the figures come partly from the pages of the seasons, so that we may
 * miss some: the season has such cards and a match of the choice has no record that counts.
 */
export const cardsPartly = ({ known, played, unrecorded }: Pick<RecordFigures, 'known' | 'played' | 'unrecorded'>) =>
  unrecorded !== undefined && known < played

/**
 * The players of the records with the cards of the matches without one added (#2730). A player
 * with only such a card gets an entry without a match, a goal or a minute.
 */
export function withUnrecordedCards(
  players: readonly PlayerRecordStats[],
  cards: UnrecordedSeasonCards,
): PlayerRecordStats[] {
  const extra = new Map(cards.players.map((player) => [player.playerId, player]))
  const added = players.map((stats) => {
    const found = extra.get(stats.playerId)

    extra.delete(stats.playerId)

    return found === undefined
      ? stats
      : { ...stats, redCards: stats.redCards + found.red, yellowCards: stats.yellowCards + found.yellow }
  })

  return [
    ...added,
    ...[...extra.values()].map(({ red, yellow, ...player }) => ({
      ...player,
      assistMatches: [],
      assists: 0,
      cleanSheets: 0,
      goals: 0,
      goalsInUnknownMinutes: 0,
      goalsWithoutAssist: 0,
      matches: 0,
      minutes: 0,
      penalties: 0,
      redCards: red,
      starts: 0,
      substitutedOff: 0,
      substituteGoals: 0,
      substituteMatches: [],
      substitutions: 0,
      unknownMinutes: [],
      wholeMatches: 0,
      yellowCards: yellow,
    })),
  ]
}

/**
 * Whether the records say enough about the season for a fact about minutes or assists: at
 * least half of the played matches have a record that counts. A fact from 2 of 39 matches
 * says nothing about the season, and a share grows with it, also for an old season.
 */
export const recordsCoverSeason = ({ known, played }: Pick<RecordFigures, 'known' | 'played'>) =>
  played > 0 && known * 2 >= played

/**
 * How many goals of our players the records of a season need before the card Betrokken bij
 * doelpunten (#2289) may show, penalties left out (#2299): a few goals at the start of a season
 * decide nothing.
 */
export const involvementMinGoals = 10

/**
 * The percentage of those goals that must have an assist: 70 (`knownEnoughPercent`). A total
 * of goals and assists puts players in an order, and that order is unfair when the assists are
 * missing. A penalty never has an assist, and neither has a goal at which the editors chose
 * "Geen assist" (#2300), so the goals this is counted over leave both out (#2299): they say
 * nothing about how complete the assists are. A ranking of assists and a nought of a player
 * have the same limit (#2609).
 */
export const involvementMinAssistPercent = knownEnoughPercent

/**
 * What the records know of the assists of a season: its played matches, how many have a record
 * that counts, the assists we know (`anyAssist`), the goals that can have one (`goals`: no
 * penalty and no goal with "Geen assist") and how many of those have one (`assisted`).
 */
export type AssistCounts = Pick<RecordFigures, 'known' | 'played'> & {
  anyAssist: boolean
  assisted: number
  goals: number
}

/**
 * Whether the assists of a season are known well enough (#2609): the records cover it, we know
 * at least one assist, and at least `involvementMinAssistPercent` per cent of the goals that
 * can have an assist has one. Every place that ranks assists or shows a nought asks this.
 */
export const assistsKnownEnough = ({ anyAssist, assisted, goals, known, played }: AssistCounts) =>
  anyAssist && recordsCoverSeason({ known, played }) && isKnownEnough(assisted, goals)

/** `AssistCounts` of the figures of a season, from the players of ours. */
export function assistCountsOf({
  known,
  played,
  players,
}: Pick<RecordFigures, 'known' | 'played' | 'players'>): AssistCounts {
  const sum = (pick: (player: PlayerRecordStats) => number) =>
    players.reduce((total, player) => total + pick(player), 0)
  const assisted = sum((player) => player.assists)

  return {
    anyAssist: assisted > 0,
    assisted,
    goals: sum((player) => player.goals - player.penalties - player.goalsWithoutAssist),
    known,
    played,
  }
}

/**
 * Whether a season has the card Betrokken bij doelpunten (#2289): the records cover it
 * (`recordsCoverSeason`), they have at least `involvementMinGoals` goals of our players, and
 * at least `involvementMinAssistPercent` per cent of the goals that can have an assist has
 * one. A penalty never has one, an own goal is not counted for a player at all (#2299), and a
 * goal with "Geen assist" had none (#2300); the last still counts for `involvementMinGoals`.
 * The figures are those of the whole season, whatever competition the reader chose, so the
 * card does not come and go with the switch.
 */
export function hasGoalInvolvement(figures: Pick<RecordFigures, 'known' | 'played' | 'players'>): boolean {
  const goals = figures.players.reduce((total, player) => total + player.goals - player.penalties, 0)

  return goals >= involvementMinGoals && assistsKnownEnough(assistCountsOf(figures))
}

/**
 * The sentence that stands in place of a list of assists (#2609), or undefined when the list
 * may show: the assists are known well enough, or we know none at all. `over` names a season
 * that is over, and `wholeOfChoice` says that the figures are of all competitions while the
 * reader chose one.
 */
export function partlyKnownAssists(
  figures: Pick<RecordFigures, 'known' | 'played' | 'players'>,
  { over, wholeOfChoice = false }: { over?: string | undefined; wholeOfChoice?: boolean } = {},
): string | undefined {
  const counts = assistCountsOf(figures)

  if (!counts.anyAssist || assistsKnownEnough(counts)) {
    return undefined
  }

  const { assisted, goals } = counts
  const marked = figures.players.some((player) => player.goalsWithoutAssist > 0)
  const { known } = figures
  // Too few records: the goals are those of the matches we have, and the sentence says so, or
  // "bij 7 van de 7" would give no reason for the missing list.
  const records = recordsCoverSeason(figures)
    ? ''
    : ` in de ${known === 1 ? 'ene wedstrijd' : `${known} wedstrijden`} met wedstrijdgegevens`
  const where = `${over === undefined ? '' : ` in ${over}`}${records}${wholeOfChoice ? ', alle competities samen,' : ''}`
  const kind = marked ? 'die een assist kunnen hebben' : 'zonder strafschop'

  return goals === 1
    ? `Van het ene doelpunt ${kind}${where} kennen we de assist${assisted === 1 ? '' : ' niet'}.`
    : `Van de ${goals} doelpunten ${kind}${where} kennen we er bij ${assisted} de assist.`
}

/**
 * How many goals a player needs in the records before the table of all the players has his
 * minutes per goal: with one or two goals the figure is a coincidence of the minutes.
 */
export const minutesPerGoalMinGoals = 3

type GoalsAndMinutes = Partial<Pick<PlayerRecordStats, 'goalsInUnknownMinutes'>> &
  Pick<PlayerRecordStats, 'goals' | 'minutes'>

/**
 * The minutes per goal of a player, in whole minutes, or undefined without a goal or minutes:
 * the one place this figure is worked out. A goal of a match whose minutes we don't know is
 * left out, as that match adds nothing to the minutes either.
 */
export function wholeMinutesPerGoal(stats: GoalsAndMinutes) {
  const goals = stats.goals - (stats.goalsInUnknownMinutes ?? 0)

  return goals > 0 && stats.minutes > 0 ? Math.round(stats.minutes / goals) : undefined
}

/** `wholeMinutesPerGoal` for a list that starts at `minutesPerGoalMinGoals` goals (#2308). */
export const minutesPerGoalOf = (stats: GoalsAndMinutes) =>
  stats.goals - (stats.goalsInUnknownMinutes ?? 0) >= minutesPerGoalMinGoals ? wholeMinutesPerGoal(stats) : undefined

/** The minutes of a player, or undefined when we know them of none of his matches. */
export const knownMinutesOf = ({
  matches,
  minutes,
  unknownMinutes,
}: Pick<PlayerRecordStats, 'matches' | 'minutes' | 'unknownMinutes'>) =>
  matches > 0 && unknownMinutes.length >= matches ? undefined : minutes

/**
 * The line under the card Doelpuntenmakers (#2484) that says which goals the minutes per goal
 * count: the goals of our players in the matches with a record (`goals`, own goals not
 * included) out of all the goals the list of scorers counts for the choice (`allGoals`), and
 * the matches with a record out of the played ones. Undefined when the records have every match
 * and every goal: then there is nothing to say.
 */
export function minutesPerGoalSentence(
  { known, played, players }: Pick<RecordFigures, 'known' | 'played' | 'players'>,
  allGoals: number,
): string | undefined {
  // A goal of a match whose minutes we don't know is left out of the figure, and so here.
  const goals = players.reduce((total, player) => total + player.goals - (player.goalsInUnknownMinutes ?? 0), 0)

  const counted =
    known === played && goals === allGoals
      ? undefined
      : `Minuten per doelpunt telt ${formatNumber(goals)} van de ${formatNumber(allGoals)} ${allGoals === 1 ? 'doelpunt' : 'doelpunten'}, uit ${formatNumber(known)} van de ${formatNumber(played)} wedstrijden.`
  const sentences = [counted, unknownMinutesNote(players)].filter((one) => one !== undefined)

  return sentences.length === 0 ? undefined : sentences.join(' ')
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

/**
 * The sentence under a figure of minutes when a match of one of these players adds nothing to
 * it, since a substitution or a red card has no minute. Undefined when we know them all.
 */
export function unknownMinutesNote(players: readonly Pick<PlayerRecordStats, 'unknownMinutes'>[]) {
  const matches = new Set(players.flatMap((player) => player.unknownMinutes)).size

  return matches === 0
    ? undefined
    : `Van ${matches === 1 ? '1 wedstrijd' : `${formatNumber(matches)} wedstrijden`} kennen we niet alle minuten. Die tellen niet mee.`
}

/** The line under a card Minuten: what its shares are of. */
export const maxMinutesSentence = ({ known, maxMinutes }: Pick<RecordFigures, 'known' | 'maxMinutes'>) =>
  `Van het maximum van ${formatNumber(maxMinutes)} minuten in ${known} ${known === 1 ? 'wedstrijd' : 'wedstrijden'}.`

/** The places of the minutes with the share of each in their text (`playingTimeShare`). */
export const withPlayingTimeShares = (rows: readonly TopScorersTableRow[], maxMinutes: number): TopScorersTableRow[] =>
  rows.map((row) => ({ ...row, text: playingTimeShare(row.goals, maxMinutes) }))

/**
 * The players who played a match of those the figures count. The tables with the figures of a
 * squad have a row for these only (#2606): one who stayed on the bench is named below them.
 */
export const whoPlayed = (players: readonly PlayerRecordStats[]) => players.filter((stats) => stats.matches > 0)

/** The goals of a player as a table shows them: of every match when we count those. */
export const goalsOf = (stats: PlayerRecordStats, everyGoal: RecordFigures['everyGoal']) =>
  everyGoal === undefined ? stats.goals : (everyGoal.get(stats.playerId) ?? 0)

/**
 * The players a table of the figures of a squad has a row for: who played (`whoPlayed`), and,
 * when the goals of every match count (`everyGoal`, #2834), also who has a goal or a card and
 * no match with a line-up.
 */
export const listedPlayers = (players: readonly PlayerRecordStats[], everyGoal?: RecordFigures['everyGoal']) =>
  everyGoal === undefined
    ? whoPlayed(players)
    : players.filter(
        (stats) => stats.matches > 0 || goalsOf(stats, everyGoal) > 0 || stats.redCards + stats.yellowCards > 0,
      )

/**
 * The rows of the table of all the players (`listedPlayers`), the most minutes first and then
 * by name. `assistsKnown` says whether a nought of assists is one. A player without a match
 * with a line-up has his goals and cards alone.
 */
export function figureRows(
  players: readonly PlayerRecordStats[],
  assistsKnown: boolean,
  everyGoal?: RecordFigures['everyGoal'],
): PlayerFiguresRow[] {
  return listedPlayers(players, everyGoal)
    .toSorted((a, b) => b.minutes - a.minutes || byName(a, b))
    .map((stats) => {
      const own = {
        goals: goalsOf(stats, everyGoal),
        id: stats.playerId,
        ...cardsOf(stats),
        ...nameOf(stats),
        ...hrefOf(stats),
      }

      return stats.matches === 0
        ? own
        : {
            ...own,
            // A nought we may be wrong about is unknown (#2609).
            assists: stats.assists === 0 && !assistsKnown ? undefined : stats.assists,
            minutes: knownMinutesOf(stats),
            started: stats.starts,
            substituted: stats.substitutions,
            substitutedOff: stats.substitutedOff,
          }
    })
}

/**
 * The rows of the card Doelmannen (#1894): every player of ours with the line `doelman` who
 * played (`whoPlayed`), the most minutes first and then by name. The matches are the ones he
 * played, in the line-up or from the bench, and the clean sheets those of `cleanSheets`.
 */
export function goalkeeperRows(players: readonly PlayerRecordStats[]): GoalkeeperRow[] {
  return whoPlayed(players)
    .filter((stats) => stats.personLine === 'doelman')
    .toSorted((a, b) => b.minutes - a.minutes || byName(a, b))
    .map((stats) => ({
      cleanSheets: stats.cleanSheets,
      id: stats.playerId,
      matches: stats.matches,
      minutes: knownMinutesOf(stats),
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
 * as every top five when `top` is set (see `cutTopPlaces`): `left` has the rows of a group on
 * the edge that is too large. Each place is a row, with every player who shares it.
 * For the cards, players who share a place share a row only when they have as many yellow and
 * as many red cards; another split gets a row of its own on the same place. For the goals of
 * substitutes every player has a row of their own, also on a shared place, because only a row
 * with one player opens to the player's matches (#2098). The assists of a top five do the same,
 * for the card Assists (#2722); the short list keeps one row for a place.
 */
export function rankedPlaces(
  players: readonly PlayerRecordStats[],
  figure: RankedFigure,
  top: boolean,
): { left: TopScorersTableRow[]; rows: TopScorersTableRow[]; total: number } {
  // The goals and the assists together put the player with more goals first at the same total,
  // and only players with the same goals and assists share a place.
  const tieBreak = (stats: PlayerRecordStats) => (figure === 'goalInvolvement' ? stats.goals : 0)
  const counted = players
    .filter((stats) => rankedCount(stats, figure) > 0)
    .toSorted((a, b) => rankedCount(b, figure) - rankedCount(a, figure) || tieBreak(b) - tieBreak(a) || byName(a, b))
  const rows: TopScorersTableRow[] = []
  // These rows open to the matches of their one player.
  const ownRows = figure === 'substituteGoals' || (figure === 'assists' && top)

  for (const stats of counted) {
    const count = rankedCount(stats, figure)
    const position =
      counted.findIndex((other) => rankedCount(other, figure) === count && tieBreak(other) === tieBreak(stats)) + 1
    const player = { id: stats.playerId, ...nameOf(stats), ...hrefOf(stats) }
    const shown = shownOf(stats, figure)
    const same = ownRows
      ? undefined
      : rows.find((row) => row.position === position && row.goals === shown.goals && row.second === shown.second)

    if (same === undefined) {
      rows.push({ ...shown, players: [player], position })
    } else {
      same.players.push(player)
    }
  }

  if (!top) {
    return { left: [], rows, total: counted.length }
  }

  const { left, shown } = cutTopPlaces(rows, (row) => row.position, { namesOf: (row) => row.players.length })

  return { left, rows: shown, total: counted.length }
}

/**
 * The rows of a card with the matches of each player under them: Invallers die scoorden (#2098)
 * and Assists (#2722). `matchesOf` gives the matches of a player by the id of the player, and
 * `did` ends the name of the list for a screen reader: "De wedstrijden waarin Jan Bank als
 * invaller scoorde". `noun` is what a line counts when we know nothing else of it, and `event`
 * says whether the lines tell of goals (the default) or of assists, for their icon.
 */
export const withRowMatches = (
  rows: readonly TopScorersTableRow[],
  matchesOf: (playerId: number) => TopScorersTableMatch[],
  { did, event, noun }: { did: string; event?: TopScorersTableRow['players'][number]['matchesEvent']; noun?: string },
): TopScorersTableRow[] =>
  rows.map((row) => ({
    ...row,
    players: row.players.map((player) => ({
      ...player,
      matches: matchesOf(Number(player.id)),
      matchesCaption: `De wedstrijden waarin ${[player.givenName, player.surname].filter(Boolean).join(' ')} ${did}`,
      ...(event === undefined ? {} : { matchesEvent: event }),
      ...(noun === undefined ? {} : { matchesNoun: noun }),
    })) as TopScorersTableRow['players'],
  }))

/** Players by name: the family name without its prefix, then the whole name. */
export function byName(a: PlayerRecordStats, b: PlayerRecordStats) {
  return sortNameOf(a).localeCompare(sortNameOf(b), 'nl') || a.name.localeCompare(b.name, 'nl')
}

/** The page of a player of the records, when his person has one. */
export function hrefOf(stats: PlayerRecordStats) {
  const href = playerHref(stats.personSlug)

  return href === undefined ? {} : { href }
}

/** A player's name in the two parts `PlayerName` shows: his person's, else the whole name. */
export function nameOf(
  stats: Pick<PlayerRecordStats, 'name' | 'personFamilyName' | 'personFamilyNamePrefix' | 'personGivenName'>,
) {
  return personNameParts(stats) ?? { givenName: capitaliseName(stats.name), surname: '' }
}

/** What puts players with the same figure in order: the family name, then the whole name. */
export function sortNameOf(stats: PlayerRecordStats) {
  return personSortName(stats) || stats.name
}

/**
 * The sentence over the card Invallers die scoorden (#2098): the goals of all substitutes out
 * of the goals we scored in the matches the card rests on. With one goal in all, "1 van de 1"
 * would be no Dutch, so it says that it was the only one.
 */
export function substituteGoalsSentence({ goalsFor, players }: Pick<RecordFigures, 'goalsFor' | 'players'>): string {
  const goals = players.reduce((total, player) => total + player.substituteGoals, 0)

  return goalsFor === 1
    ? 'Invallers maakten het enige doelpunt.'
    : `Invallers maakten ${formatNumber(goals)} van de ${formatNumber(goalsFor)} doelpunten.`
}

/** The count of a player that each list ranks by. */
function rankedCount(stats: PlayerRecordStats, figure: RankedFigure) {
  if (figure === 'cards') {
    const { red, yellow } = cardsOf(stats)

    return yellow + red
  }

  if (figure === 'goalInvolvement') {
    return stats.goals + stats.assists
  }

  return figure === 'substituted' ? stats.substitutions : stats[figure]
}

/**
 * What a row of a list shows: the count it ranks by, or for the cards the yellow ones, with the
 * red ones in the second column. For the goals and the assists together it is the goals, with
 * the assists in the second column and the total in the third; both are left out for a player
 * without a match with a line-up, of whom we don't know them.
 */
function shownOf(stats: PlayerRecordStats, figure: RankedFigure): { goals: number; second?: number; third?: number } {
  if (figure === 'goalInvolvement') {
    // Without a match with a line-up we don't know his assists, so not the total either
    // (#2847). He keeps the place of his goals, and shares no row with a known nought.
    if (stats.matches === 0) {
      return { goals: stats.goals }
    }

    return { goals: stats.goals, second: stats.assists, third: stats.goals + stats.assists }
  }

  if (figure === 'cards') {
    const { red, yellow } = cardsOf(stats)

    return { goals: yellow, second: red }
  }

  return { goals: rankedCount(stats, figure) }
}
