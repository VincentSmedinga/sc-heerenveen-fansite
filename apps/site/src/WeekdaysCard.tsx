import type { PublicMatch } from '@fansite/db/queries'

import { Card, DataTable, Heading, tableColumns, tableLegend, Text } from '@fansite/design-system'
import { formatTime } from '@fansite/shared/time'

import { type CompetitionChoice, competitionWords } from './competition'
import { DataLine, missingData } from './DataLine'
import { type DayTimeChoice, DayTimeSwitch } from './DayTimeSwitch'
import { playedMatchesOf } from './matches'
import { imageCredit, noResultsSentence, perMatch, scopeOf, whenOf } from './MatchViews'
import { type PointsCount, pointsSentence, threePoints } from './points'
import { kickoffHourOf, kickoffHoursOf, type Tally, weekdayOf, weekdaysOf } from './weekdays'
import { WholeWords } from './WholeWords'

const columns = [tableColumns.played, tableColumns.won, tableColumns.drawn, tableColumns.lost] as const
const columnsWithPoints = [...columns, tableColumns.pointsPerMatch] as const

/** An hour as its row and its choice write it: "14 uur". */
const hourName = (hour: number) => `${hour} uur`

/**
 * The hour as a time of day, as the line under a table writes it: "14:00". The first of January
 * is in winter time, an hour ahead of UTC.
 */
const clock = (hour: number) => formatTime(new Date(Date.UTC(2000, 0, 1, hour - 1)))

/**
 * The card of the theme page Resultaten with how sc Heerenveen did on each day of the week and
 * in each hour of the kick-off. The table of the days has a row for each day on which we
 * played, from Monday to Sunday, and the table of the hours a row for each hour in which a
 * match started, from early to late, both with the matches we played, won, drew and lost. The
 * day comes from the date of the match and the hour from the kick-off in Dutch time (see
 * `weekdaysOf` and `kickoffHoursOf`). A switch changes between the tables, and each has a list
 * that filters on the other: the days on an hour and the hours on a day. The list only offers
 * what has a match in the table, so a table is never empty (see `DayTimeSwitch`). Without a
 * known kick-off the card has the days alone, without switch or list.
 *
 * A match without a known kick-off counts in the days with all hours, and not in an hour or in
 * the table of the hours; a line under the table says of how many matches that is. The points
 * per match are only there when every counted match is a match of the Eredivisie, because the
 * cup gives no points, whatever the list has chosen; `points` is how the card counts them (see
 * `HomeAwayCard`), and a line under the table says when that is two for a win somewhere. Under
 * the table, the card also says which matches it counts, what the list has chosen and of how
 * many we don't know the day. Without a result it is a sentence for visitors and no table.
 */
export function WeekdaysCard({
  competition,
  matches,
  points = threePoints,
  season,
  since,
  surface = 'default',
}: {
  competition: CompetitionChoice
  matches: PublicMatch[]
  points?: PointsCount
  season?: string | undefined
  since?: string | undefined
  surface?: 'default' | 'soft'
}) {
  const { leagueOnly, rows } = weekdaysOf(matches, competition, points.perWin)
  const played = playedMatchesOf(matches, competition)
  const timed = played.filter((match) => kickoffHourOf(match) !== undefined)
  const shown = leagueOnly ? columnsWithPoints : columns
  const legend = tableLegend(shown)
  const counts = competitionWords(
    competition,
    matches.map((match) => match.competition),
  )

  const panel = ({
    by,
    first,
    sentences,
    tallies,
  }: {
    by: 'dag van de week' | 'uur van de aftrap'
    first: 'Aftrap' | 'Dag'
    sentences: (string | undefined)[]
    tallies: [string, Tally][]
  }) => (
    <>
      <DataTable
        caption={`De uitslagen van sc Heerenveen per ${by} ${whenOf(season, since)}`}
        columns={[first, ...shown]}
        contextRowHeaders
        legend={legend}
        rows={tallies.map(([header, row]) => ({
          cells: [row.played, row.won, row.drawn, row.lost, ...(leagueOnly ? [perMatch(row.pointsPerMatch)] : [])],
          header,
          // A day shows its first two letters where the card is narrow, such as `ma` (#2976).
          // An hour never breaks inside a word, also with large text (#2747).
          ...(by === 'dag van de week'
            ? { abbreviation: header.slice(0, 2).toLowerCase() }
            : { display: <WholeWords>{header}</WholeWords> }),
        }))}
        // The days stand in the order of the week and the hours in that of the day, so the
        // table does not sort.
        sortable={false}
      />
      <DataLine
        missing={[
          `Telt de gespeelde wedstrijden met een uitslag in ${counts}.`,
          leagueOnly && pointsSentence(points),
          by === 'uur van de aftrap' && 'De aftrap is in Nederlandse tijd: 14:30 telt bij 14 uur.',
          ...sentences,
        ]}
      />
    </>
  )

  /** The sentence that says of how many of these matches we don't know the kick-off. */
  const untimed = (selection: PublicMatch[]) =>
    missingData(
      selection.filter((match) => kickoffHourOf(match) !== undefined).length,
      selection.length,
      'de aftraptijd',
    )

  /** The days of these matches, all of them or those that started in one hour. */
  const daysPanel = (selection: PublicMatch[], hour?: number) => {
    const counted = weekdaysOf(selection, competition, points.perWin)

    return panel({
      by: 'dag van de week',
      first: 'Dag',
      sentences: [
        hour === undefined
          ? undefined
          : `Alleen de wedstrijden met een aftrap tussen ${clock(hour)} en ${clock(hour + 1)}.`,
        missingData(counted.played - counted.undated, counted.played, 'de dag'),
        hour === undefined ? undefined : untimed(played),
      ],
      tallies: counted.rows.map((row) => [row.day, row]),
    })
  }

  /** The hours of these matches, all of them or those of one day. */
  const hoursPanel = (selection: PublicMatch[], day?: string) =>
    panel({
      by: 'uur van de aftrap',
      first: 'Aftrap',
      sentences: [day === undefined ? undefined : `Alleen de wedstrijden op ${day.toLowerCase()}.`, untimed(selection)],
      tallies: kickoffHoursOf(selection, competition, points.perWin).map((row) => [hourName(row.hour), row]),
    })

  /** What the lists offer: only an hour or a day that has a match in its table. */
  const choices = (): { day: DayTimeChoice[]; time: DayTimeChoice[] } => ({
    day: [
      { label: 'Alle tijden', panel: daysPanel(played), value: 'all' },
      ...kickoffHoursOf(
        timed.filter((match) => weekdayOf(match.matchDate) !== undefined),
        competition,
      ).map(({ hour }) => ({
        label: hourName(hour),
        panel: daysPanel(
          played.filter((match) => kickoffHourOf(match) === hour),
          hour,
        ),
        value: String(hour),
      })),
    ],
    time: [
      { label: 'Alle dagen', panel: hoursPanel(played), value: 'all' },
      ...weekdaysOf(timed, competition).rows.map(({ day }) => ({
        label: day,
        panel: hoursPanel(
          played.filter((match) => weekdayOf(match.matchDate) === day),
          day,
        ),
        value: day,
      })),
    ],
  })

  return (
    <Card
      aria-labelledby="speelmoment"
      shareable={imageCredit(rows.length > 0, scopeOf(season, since), matches)}
      surface={surface}
    >
      <Heading anchor id="speelmoment" level={2}>
        Speelmoment
      </Heading>
      {rows.length === 0 ? (
        <Text>{noResultsSentence(season)}</Text>
      ) : timed.length === 0 ? (
        daysPanel(played)
      ) : (
        <DayTimeSwitch choices={choices()} />
      )}
    </Card>
  )
}
