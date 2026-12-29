import {
  Card,
  DataTable,
  Heading,
  type KeyFigure,
  KeyFigures,
  PredictionList,
  type PredictionListItem,
  Strong,
  tableColumns,
  tableLegend,
  Text,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { fantasyScoring } from '@fansite/shared/fantasy-points'

import type { FourPoints, MatchStanding, PointsMatch } from '#src/fans/fjouwer-points'

import { fjouwerRulesPath } from '#src/fans-paths'
import { pointsText } from '#src/fans/fjouwer-form'
import { RulesCard as GameRulesCard } from '#src/fans/GameCards'
import { clubsOf } from '#src/fans/prediction'
import { rowMatchOf } from '#src/fans/prediction-words'
import { recordAddress } from '#src/record-data'
import { ShortMatchLines } from '#src/ShortMatchLines'

// The cards of the points of the game Fjouwer (issue 1471): the four of the last match with
// what each player did, the earlier matches, and the scoring.

const playedScore = (match: PointsMatch) =>
  match.status === 'played' && match.goalsFor !== null && match.goalsAgainst !== null
    ? { goalsAgainst: match.goalsAgainst, goalsFor: match.goalsFor }
    : undefined

/**
 * The card of the last match of which the supporter had a four: the match with its score, the
 * points and the place as key figures, and the table "Jouw vier" with what each player did.
 * While the record is not finished it shows the four by name and says the points come with the
 * record. A player who did not count, because he was chosen ten times already, is in the table
 * with the reason and 0.
 */
export function LastMatchCard({
  item,
  standing,
  supporterId,
}: {
  item: FourPoints
  standing: MatchStanding | undefined
  supporterId: number
}) {
  const { match } = item
  const score = playedScore(match)
  const place = placeFigure(standing, supporterId)
  const legend = tableLegend([tableColumns.points])
  const id = `punten-${match.id}`

  return (
    <Card aria-labelledby={id} game="fjouwer">
      <Heading id={id} level={2}>
        Je punten bij deze wedstrijd
      </Heading>
      {score === undefined ? (
        <Text>{`${clubsOf(match).home} – ${clubsOf(match).away}`}</Text>
      ) : (
        <ShortMatchLines
          details={[match.competition, match.round]}
          href={recordAddress(match.season, match.matchDate, match.clubSlug)}
          match={{ ...match, ...score }}
        />
      )}
      {item.ready && item.total !== undefined ? (
        <>
          <KeyFigures
            figures={[
              { figure: pointsText(item.total), label: 'punten', note: 'voor deze wedstrijd' },
              ...(place ? [place] : []),
            ]}
          />
          <DataTable
            appearance="text"
            caption="Jouw vier"
            columns={['Speler', { fold: true, name: 'Wat er gebeurde' }, { ...tableColumns.points, numeric: true }]}
            legend={legend}
            rows={[
              ...item.rows.map((row) => ({
                cells: [row.summary, pointsText(row.points.total)],
                header: row.name,
              })),
              { cells: ['', <Strong key="total">{pointsText(item.total)}</Strong>], header: 'Totaal', total: true },
            ]}
            sortable={false}
          />
          <Text appearance="meta">
            Uit de wedstrijdgegevens van de redactie. Een correctie daarin corrigeert je punten.
          </Text>
        </>
      ) : (
        <Text>{`Jouw vier: ${item.names.join(', ')}. De punten staan er als de wedstrijdgegevens af zijn.`}</Text>
      )}
    </Card>
  )
}

/** "2e van 87 bij deze wedstrijd" as a key figure, or nothing for a supporter without one. */
export function placeFigure(standing: MatchStanding | undefined, supporterId: number): KeyFigure | undefined {
  const entry = standing?.places.get(supporterId)

  return standing === undefined || entry === undefined
    ? undefined
    : {
        figure: `${formatNumber(entry.place)}e`,
        label: 'plek',
        note: `van ${formatNumber(standing.counted)} bij deze wedstrijd`,
      }
}

// The four with what each brought, in one line that the list shows small under the match.
const listItemOf = (item: FourPoints, now: Date): PredictionListItem => ({
  match: rowMatchOf(item.match, item.match.status === 'scheduled' ? 'upcoming' : item.match.status, now),
  points: item.total,
  prediction: item.rows.map((row) => `${row.name} ${pointsText(row.points.total).replace('+', '')}`).join(' · '),
})

/**
 * The card "Eerdere wedstrijden" of the page of that name: a row for each earlier match with a
 * four and a finished record, the newest first, with the points of each player in one small
 * line. With no such match one sentence says so.
 */
export function EarlierMatchesCard({ items, now }: { items: readonly FourPoints[]; now: Date }) {
  const finished = items.filter((item) => item.ready)

  return (
    <Card aria-labelledby="eerdere-wedstrijden" game="fjouwer">
      <Heading id="eerdere-wedstrijden" level={2}>
        Eerdere wedstrijden
      </Heading>
      {finished.length === 0 ? (
        <Text>Je hebt nog geen eerdere wedstrijd met een vier waarvan de wedstrijdgegevens af zijn.</Text>
      ) : (
        <PredictionList aria-labelledby="eerdere-wedstrijden" items={finished.map((item) => listItemOf(item, now))} />
      )}
    </Card>
  )
}

/** The scoring as rows of the table: the short names, from the numbers that the sum uses. */
export const scoringRows: readonly { header: string; points: number }[] = [
  { header: 'Gespeeld, tot 60 minuten', points: fantasyScoring.playedShort },
  { header: 'Gespeeld, vanaf 60 minuten', points: fantasyScoring.fullGame },
  { header: 'Doelpunt aanvaller', points: fantasyScoring.goal.aanvaller },
  { header: 'Doelpunt middenvelder', points: fantasyScoring.goal.middenvelder },
  { header: 'Doelpunt verdediger of doelman', points: fantasyScoring.goal.verdediger },
  { header: 'Assist', points: fantasyScoring.assist },
  { header: 'Geen tegendoelpunt, doelman of verdediger vanaf 60 minuten', points: fantasyScoring.cleanSheet },
  { header: 'Gele kaart', points: fantasyScoring.yellow },
  { header: 'Rode kaart', points: fantasyScoring.red },
  { header: 'Eigen doelpunt', points: fantasyScoring.ownGoal },
]

/**
 * The scoring as the short table of the card "Spelregels": the ranges of the numbers that the
 * sum uses, so the table and the sum cannot differ.
 */
export const scoringSummary: readonly { header: string; points: string }[] = (() => {
  const { ownGoal, red, yellow } = fantasyScoring
  const goals = Object.values(fantasyScoring.goal)
  const penalties = [yellow, red, ownGoal]

  return [
    { header: 'Spelen', points: `${fantasyScoring.playedShort} of ${fantasyScoring.fullGame}` },
    { header: 'Doelpunt', points: `${Math.min(...goals)} tot ${Math.max(...goals)}` },
    { header: 'Assist', points: pointsText(fantasyScoring.assist) },
    { header: 'Geen tegendoelpunt', points: pointsText(fantasyScoring.cleanSheet) },
    {
      header: 'Kaart of eigen doelpunt',
      points: `${pointsText(Math.max(...penalties))} tot ${pointsText(Math.min(...penalties))}`,
    },
  ]
})()

/** The card "Spelregels" beside the game: the short rules, the points and the link to more. */
export function RulesCard() {
  return (
    <GameRulesCard game="fjouwer" href={fjouwerRulesPath}>
      <Text>
        Kies vier spelers voor de volgende wedstrijd, hoogstens twee per linie. Elke speler kun je tien keer per seizoen
        kiezen. Je kunt wijzigen tot de aftrap. De punten komen uit de wedstrijdgegevens van de redactie.
      </Text>
      <DataTable
        caption="Wat een speler oplevert"
        columns={['Onderdeel', 'Punten']}
        rows={scoringSummary.map((row) => ({ cells: [row.points], header: row.header }))}
        sortable={false}
      />
    </GameRulesCard>
  )
}
