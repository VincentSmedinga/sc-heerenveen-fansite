import type { PublicMatch } from '@fansite/db/queries'
import type { ReactNode } from 'react'

import { BarChart, Card, DataTable, DescriptionList, Disclosure, Heading, Strong, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { type CompetitionChoice, competitionQuery, competitionWords } from './competition'
import { DataLine } from './DataLine'
import { type LeagueGaps, noLeagueGaps } from './league-gaps'
import { formatTableDay } from './match-format'
import { type MatchPage, matchPageKey } from './match-pages'
import {
  type AllMatch,
  attendanceBySeasonOf,
  attendanceRecordsOf,
  competitionNames,
  extremesOf,
  recordsOf,
} from './matches'
import { extremesCard } from './matchShortcuts'
import { BasedOn, goalsFigure, imageCredit, missingResults, noRecordsSentence } from './MatchViews'
import { MatchWithDay } from './MatchWithDay'
import { aroundPath } from './season-page'
import { seasonAddress } from './seasons'

const matchesWord = (count: number) => (count === 1 ? 'wedstrijd' : 'wedstrijden')

/**
 * The card "Uitschieters" of the page Records (a season has `ExtremesCard` on Verloop): the
 * biggest win and loss and the match with the most goals of all seasons, each the short line
 * of the match with its day under its name, the last with its goals as a figure, then how
 * often a shoot-out decided a match and how often we won it. A line without a match is left
 * out, and a line under the list says of how many matches we don't know the
 * result. The two goals of the card of a season, the earliest and the last, are left out: a
 * record of a goal is the card of the players. `since` is the first season we have matches of.
 */
export function AllSeasonsExtremesCard({
  competition,
  gaps = noLeagueGaps,
  matches,
  pages,
  since,
}: {
  competition: CompetitionChoice
  /** The league results the tables have and we don't (see `leagueGapsOf`). */
  gaps?: LeagueGaps | undefined
  matches: AllMatch[]
  /** The pages of the matches that have one (see `getMatchPages`): the lines link to them. */
  pages?: ReadonlyMap<string, MatchPage> | undefined
  since: string
}) {
  const { biggestLoss, biggestWin, mostGoals, played } = extremesOf(matches, competition)
  const { shootOuts } = recordsOf(matches, competition)
  const lines = [
    { match: biggestWin, name: 'Grootste zege' },
    { match: biggestLoss, name: 'Grootste nederlaag' },
    { match: mostGoals, name: 'Meeste doelpunten' },
  ]
  const shown = lines.flatMap(({ match, name }) => (match === undefined ? [] : [{ match, name }]))

  return (
    <Card aria-labelledby={extremesCard.id} shareable={imageCredit(played > 0, { since }, matches)}>
      <Heading anchor id={extremesCard.id} level={2}>
        {extremesCard.name}
      </Heading>
      {played === 0 ? (
        <Text>{noRecordsSentence(matches, competition, 'alle seizoenen')}</Text>
      ) : (
        <>
          <DescriptionList stacked>
            {shown.map(({ match, name }) => {
              const line = <MatchWithDay href={pages?.get(matchPageKey(match))?.href} match={match} />

              // The result says how big a win or loss was, so only the goals are a figure.
              return name === 'Meeste doelpunten' ? (
                <DescriptionList.Record
                  {...goalsFigure(match)}
                  holders={[{ key: match.matchDate, name: line }]}
                  key={name}
                  term={name}
                />
              ) : (
                <DescriptionList.Item key={name} term={name}>
                  <Text>{line}</Text>
                </DescriptionList.Item>
              )
            })}
            {shootOuts.total > 0 && (
              <DescriptionList.Record
                figure={formatNumber(shootOuts.total)}
                holders={[{ key: 'won', name: `${formatNumber(shootOuts.won)} gewonnen` }]}
                term="Beslist met strafschoppen"
                word="keer"
              />
            )}
          </DescriptionList>
          <DataLine missing={[...gaps.sentences, missingResults(matches, competition, played, { gaps })]} />
        </>
      )}
    </Card>
  )
}

/**
 * A match of a record with its number of visitors: "54.346, bij Ajax op 11 augustus 2024." A
 * match on neutral ground says so: "45.000, op neutraal terrein tegen Ajax op 17 mei 2009."
 */
const RecordCrowd = ({ match }: { match: PublicMatch }) => (
  <>
    <Strong>{formatNumber(match.attendance ?? 0)}</Strong>
    {`, ${match.neutral ? 'op neutraal terrein tegen' : match.home ? 'tegen' : 'bij'} ${match.opponent} op ${formatTableDay(match.matchDate)}.`}
  </>
)

/**
 * Every how many seasons the chart of the visitors may name a season under it. A narrow chart
 * leaves some of those out. Names closer together than this have no room at any width with the
 * seasons since 1990/91.
 */
const crowdLabelEvery = 10

/**
 * The card Toeschouwers of the page with all seasons, in the order of the card of a season:
 * the chart, here the average at home of each season (see `CrowdBySeason`), because a bar for
 * each of some seven hundred home matches says nothing; a sentence with the average at home
 * and the home match with the most visitors, and the match with the most ever when that was
 * away; the fold with every season; and the line with what we miss: of how many matches we
 * don't know the number, which seasons have no average for that and that matches without an
 * audience don't count in it.
 */
export function AttendanceRecordsCard({
  competition,
  current,
  matches,
  since,
}: {
  competition: CompetitionChoice
  /** The current season, whose page is at the address without a season. */
  current: string
  matches: AllMatch[]
  since: string
}) {
  const { average, homeKnown, known, mostEver, mostHome, played, unknown } = attendanceRecordsOf(matches, competition)
  const crowd = attendanceBySeasonOf(matches, competition)
  // Without a single point there is no chart, and nothing is said about its seasons.
  const rows = crowd.max === 0 ? [] : crowd.rows
  const stretches = stretchesOf(rows)

  return (
    <Card aria-labelledby="toeschouwers" shareable={imageCredit(known > 0, { since }, matches)}>
      <Heading anchor id="toeschouwers" level={2}>
        Toeschouwers
      </Heading>
      {mostEver === undefined ? (
        <Text>{`We kennen geen toeschouwersaantallen in ${competitionNames(matches, competition)}.`}</Text>
      ) : (
        <>
          <CrowdBySeason competition={competition} crowd={crowd} current={current} matches={matches}>
            <Text>
              {average !== undefined && (
                <>
                  {'Gemiddeld '}
                  <Strong>{formatNumber(average)}</Strong>
                  {` toeschouwers per thuiswedstrijd, over ${formatNumber(homeKnown)} ${matchesWord(homeKnown)}.`}
                </>
              )}
              {mostHome !== undefined && (
                <>
                  {' Het meest: '}
                  <RecordCrowd match={mostHome} />
                </>
              )}
              {mostHome !== mostEver && (
                <>
                  {' Het meest ooit: '}
                  <RecordCrowd match={mostEver} />
                </>
              )}
            </Text>
          </CrowdBySeason>
          <BasedOn
            known={played - unknown}
            missing={[
              stretches !== '' && `Daarom is er geen gemiddelde ${stretches}.`,
              rows.some(({ crowdless }) => crowdless > 0) &&
                'Wedstrijden zonder publiek tellen niet mee in het gemiddelde.',
            ]}
            played={played}
            what="de toeschouwers"
          />
        </>
      )}
    </Card>
  )
}

/**
 * What the chart shows, then the average at home of each season, as a line with a gap for a
 * season without a point. Then come `children`, the sentence of the card, and the table with
 * every season we played at home, the newest first (see `attendanceBySeasonOf`), each season a
 * link to its card Toeschouwers. The chart is hidden from a screen reader, which gets the
 * sentence and the table. Without a single point there is no chart, legend or table, so there
 * is never an empty axis.
 */
function CrowdBySeason({
  children,
  competition,
  crowd,
  current,
  matches,
}: {
  children: ReactNode
  competition: CompetitionChoice
  crowd: ReturnType<typeof attendanceBySeasonOf>
  current: string
  matches: AllMatch[]
}) {
  const { max, rows, ticks } = crowd

  if (max === 0) {
    return children
  }

  // Without a number of any match of a season, its page has no card Toeschouwers to land on.
  const counted = new Set(matches.filter(({ attendance }) => attendance !== null).map(({ season }) => season))
  const inCompetition =
    competition === 'all'
      ? ''
      : `, in ${competitionWords(
          competition,
          matches.map((match) => match.competition),
        )}`

  return (
    <>
      <Text appearance="meta">{`Gemiddeld aantal toeschouwers per thuiswedstrijd, per seizoen${inCompetition}.`}</Text>
      <BarChart
        axis={{
          labels: rows.flatMap(({ season }, index) =>
            index % crowdLabelEvery === 0 ? [{ at: index + 0.5, optional: true, text: season.slice(2) }] : [],
          ),
          title: 'Seizoen',
        }}
        bars={rows.map(() => null)}
        max={max}
        ticks={ticks}
        tickText={formatNumber}
      >
        <BarChart.Trend
          labels={rows.map(({ average, season }) =>
            average === undefined ? null : (
              <>
                {`${season}: gemiddeld `}
                <Strong>{formatNumber(average)}</Strong>
              </>
            ),
          )}
          values={rows.map(({ average }) => average ?? null)}
        />
      </BarChart>
      {children}
      <Disclosure summary="Per seizoen">
        <DataTable
          caption={`Het gemiddelde aantal toeschouwers bij de thuiswedstrijden van sc Heerenveen per seizoen${inCompetition}`}
          // The seasons sort from old to new, not on the letters of the row.
          columns={[{ date: true, name: 'Seizoen' }, 'Gemiddeld']}
          contextRowHeaders
          rows={rows
            .filter(({ played }) => played > 0)
            .toReversed()
            .map(({ average, season, tooFew }) => ({
              cells: [
                average === undefined
                  ? { sortValue: null, text: tooFew ? 'Te weinig bekend' : 'Zonder publiek' }
                  : { sortValue: average, text: formatNumber(average) },
              ],
              header: season,
              href: `${seasonAddress(aroundPath, season, current)}${competitionQuery(competition)}${counted.has(season) ? '#toeschouwers' : ''}`,
              linkPrefix: 'Toeschouwers van',
              sortHeader: season,
            }))}
        />
      </Disclosure>
    </>
  )
}

/**
 * The seasons without a point as words, each stretch of seasons one after another as one: "van
 * 1990/91 tot en met 1992/93 en van 2007/08".
 */
function stretchesOf(rows: readonly { season: string; tooFew: boolean }[]) {
  const stretches: { from: string; to: string }[] = []

  rows.forEach(({ season, tooFew }, index) => {
    if (!tooFew) {
      return
    }

    const last = stretches.at(-1)

    if (last !== undefined && rows[index - 1]?.tooFew) {
      last.to = season
    } else {
      stretches.push({ from: season, to: season })
    }
  })

  const words = stretches.map(({ from, to }) => (from === to ? `van ${from}` : `van ${from} tot en met ${to}`))

  return words.length < 2 ? (words[0] ?? '') : `${words.slice(0, -1).join(', ')} en ${words.at(-1)}`
}
