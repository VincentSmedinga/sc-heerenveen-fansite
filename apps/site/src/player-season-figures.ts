import type { PlayerRecordStats } from '@fansite/db/match-records'

import {
  assistCountsOf,
  assistsKnownEnough,
  byName,
  cardsOf,
  goalsOf,
  hasGoalInvolvement,
  hrefOf,
  knownMinutesOf,
  minutesPerGoalOf,
  nameOf,
  playingTimeShare,
  type RecordFigures,
  recordsCoverSeason,
  sortNameOf,
} from './record-figures'

// The fifteen figures of each player of a season for the table of all the players (#2308). The
// figures are those the cards of Speeltijd and Doelpunten count; this file only gathers them
// per player and says when a whole column is missing, by the rule of the card it repeats.

/** The columns of the table, in its order. */
export const seasonFigureColumns = [
  'matches',
  'minutes',
  'playingTimeShare',
  'starts',
  'wholeMatches',
  'substitutedOff',
  'substitutions',
  'substituteGoals',
  'goals',
  'assists',
  'goalInvolvement',
  'minutesPerGoal',
  'yellowCards',
  'redCards',
  'cleanSheets',
] as const

/** A column is there, or the whole column is missing for the season, with the reason. */
export type ColumnAvailability = { available: false; reason: string } | { available: true }

/**
 * One figure of one player: a number (`text` is what a figure with its own notation shows, such
 * as `87,5%`), a figure that is not known for this player, or `no-keeper` for the clean sheets
 * of a player who is no goalkeeper.
 */
export type SeasonFigure =
  { status: 'no-keeper' } | { status: 'unknown' } | { status: 'value'; text?: string; value: number }

export type SeasonFigureColumn = (typeof seasonFigureColumns)[number]

/** A player of the season with his figures. */
export type SeasonFigureRow = {
  figures: Record<SeasonFigureColumn, SeasonFigure>
  givenName?: string | undefined
  href?: string
  id: number
  name: string
  /** What the name sorts on: the family name without its prefix. */
  sortName: string
  surname: string
}

export type SeasonFigureTable = {
  columns: Record<SeasonFigureColumn, ColumnAvailability>
  rows: SeasonFigureRow[]
}

const involvementReason = 'de assists zijn niet compleet'
const coverageReason = 'de wedstrijdgegevens dekken minder dan de helft van de wedstrijden'

const value = (number: number, text?: string): SeasonFigure =>
  text === undefined ? { status: 'value', value: number } : { status: 'value', text, value: number }
const unknown: SeasonFigure = { status: 'unknown' }

/**
 * The rows and the columns of the table of all the players. `choice` has the figures of the
 * chosen competition, which every column follows but one. `season` has those of the whole
 * season:
 * the column Totaal follows it, because the card Betrokken bij doelpunten does (#2289), so
 * it is there only when `hasGoalInvolvement(season)`. Minuten per doelpunt follows the choice
 * as the column of Doelpuntenmakers does (`recordsCoverSeason`), from 3 goals on
 * (`minutesPerGoalOf`). Rows are the most minutes
 * first, then by name, as the table has them now. With `everyGoal` in `choice` (#2834) the
 * goals are those of every match, and Totaal is the goals and the assists of the row.
 */
export function seasonFigureTable(
  choice: RecordFigures,
  season: Pick<RecordFigures, 'known' | 'played' | 'players'>,
): SeasonFigureTable {
  const involvement = hasGoalInvolvement(season)
  const covered = recordsCoverSeason(choice)
  // A nought of assists is unknown when the season misses some (#2609), whatever the choice.
  const assistsKnown = assistsKnownEnough(assistCountsOf(season))
  const columns = Object.fromEntries(seasonFigureColumns.map((column) => [column, { available: true }])) as Record<
    SeasonFigureColumn,
    ColumnAvailability
  >

  if (!involvement) {
    columns.goalInvolvement = { available: false, reason: involvementReason }
  }
  if (!covered) {
    columns.minutesPerGoal = { available: false, reason: coverageReason }
  }

  const seasonOf = new Map(season.players.map((stats) => [stats.playerId, stats]))
  const rows = choice.players
    .toSorted((a, b) => b.minutes - a.minutes || byName(a, b))
    .map((stats): SeasonFigureRow => {
      const { red, yellow } = cardsOf(stats)
      const whole = seasonOf.get(stats.playerId)
      const minutes = knownMinutesOf(stats)
      const figures: Record<SeasonFigureColumn, SeasonFigure> = {
        assists: stats.assists === 0 && !assistsKnown ? unknown : value(stats.assists),
        cleanSheets: stats.personLine === 'doelman' ? value(stats.cleanSheets) : { status: 'no-keeper' },
        goalInvolvement:
          involvement && choice.everyGoal !== undefined
            ? value(goalsOf(stats, choice.everyGoal) + stats.assists)
            : involvement && whole !== undefined
              ? value(whole.goals + whole.assists)
              : unknown,
        goals: value(goalsOf(stats, choice.everyGoal)),
        matches: value(stats.matches),
        minutes: minutes === undefined ? unknown : value(minutes),
        minutesPerGoal: covered ? minutesPerGoal(stats) : unknown,
        playingTimeShare:
          choice.maxMinutes > 0 && minutes !== undefined
            ? value(minutes / choice.maxMinutes, playingTimeShare(minutes, choice.maxMinutes))
            : unknown,
        redCards: value(red),
        starts: value(stats.starts),
        substitutedOff: value(stats.substitutedOff),
        substituteGoals: value(stats.substituteGoals),
        substitutions: value(stats.substitutions),
        wholeMatches: value(stats.wholeMatches),
        yellowCards: value(yellow),
      }

      // Without a match with a line-up we know his cards, and with `everyGoal` his goals,
      // alone.
      const lineless =
        stats.matches === 0 &&
        (choice.everyGoal !== undefined || choice.unrecorded?.carded.has(stats.playerId) === true)

      return {
        figures: lineless ? onlyKnown(figures, choice.everyGoal !== undefined) : figures,
        id: stats.playerId,
        name: stats.name,
        sortName: sortNameOf(stats),
        ...nameOf(stats),
        ...hrefOf(stats),
      }
    })

  return { columns, rows }
}

/**
 * The figures with every one but the cards, and the goals when `goals` says we count those,
 * unknown; a player who is no keeper stays one.
 */
const onlyKnown = (figures: SeasonFigureRow['figures'], goals: boolean) =>
  Object.fromEntries(
    seasonFigureColumns.map((column) => [
      column,
      column === 'yellowCards' ||
      column === 'redCards' ||
      (goals && column === 'goals') ||
      figures[column].status === 'no-keeper'
        ? figures[column]
        : unknown,
    ]),
  ) as SeasonFigureRow['figures']

/** The minutes per goal of a player, as the card has them. */
function minutesPerGoal(stats: PlayerRecordStats): SeasonFigure {
  const minutes = minutesPerGoalOf(stats)

  return minutes === undefined ? unknown : value(minutes)
}
