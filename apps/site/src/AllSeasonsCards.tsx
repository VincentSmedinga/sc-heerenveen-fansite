import type { PublicMatch } from '@fansite/db/queries'
import type { ReactNode } from 'react'

import { seasonOf } from '@fansite/db/season'
import {
  BarChart,
  Card,
  DataTable,
  DescriptionList,
  Disclosure,
  Heading,
  Link,
  Match,
  Strong,
  Text,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { type CompetitionChoice, competitionQuery, competitionWords } from './competition'
import { DataLine } from './DataLine'
import { formatTableDay, matchMoment } from './match-format'
import { type MatchPage, matchPageKey } from './match-pages'
import { shootOutOf } from './match-result'
import {
  type AllMatch,
  attendanceBySeasonOf,
  attendanceRecordsOf,
  competitionNames,
  extremesOf,
  recordsOf,
  type RecordStreak,
} from './matches'
import { BasedOn, imageCredit, missingResults, noRecordsSentence } from './MatchViews'
import { aroundPath, resultsPath } from './season-page'
import { seasonAddress } from './seasons'

/** The seasons of a streak: `1999/00`, or `1998/99 tot 1999/00` for one that ran over two. */
export const streakSeasons = ({ seasons }: RecordStreak) =>
  seasons.from === seasons.to ? seasons.from : `${seasons.from} tot ${seasons.to}`

const matchesWord = (count: number) => (count === 1 ? 'wedstrijd' : 'wedstrijden')

/**
 * The card Records of the pages of all seasons (a season has `ExtremesCard` in its place): the
 * biggest win and loss and the match with the most goals, each a `Match` with its name above it
 * and its year, then the longest run without a loss and without a win with the seasons
 * it ran over, each a link to the records of that season, and how often a shoot-out decided a
 * match. A line without a match is left out, and a line under the list says of how many
 * matches we don't know the result.
 * The two goals of the card of a season, the earliest and the last, are left out: a record of a
 * goal is the card of the players. `since` is the first season we have matches of.
 */
export function RecordsCard({
  competition,
  matches,
  now,
  pages,
  since,
}: {
  competition: CompetitionChoice
  matches: AllMatch[]
  now: Date
  /** The pages of the matches that have one (see `getMatchPages`): the lines link to them. */
  pages?: ReadonlyMap<string, MatchPage> | undefined
  since: string
}) {
  const { biggestLoss, biggestWin, mostGoals, played } = extremesOf(matches, competition)
  const { shootOuts, unbeaten, winless } = recordsOf(matches, competition)
  const lines = [
    { match: biggestWin, name: 'Grootste zege' },
    { match: biggestLoss, name: 'Grootste nederlaag' },
    { match: mostGoals, name: 'Meeste doelpunten' },
  ]
  const shown = lines.flatMap(({ match, name }) => (match === undefined ? [] : [{ match, name }]))
  const current = seasonOf(now)
  /** The season of a streak as a link to the records of that season. */
  const seasonLink = (season: string) => (
    <Link href={`${seasonAddress(resultsPath, season, current)}${competitionQuery(competition)}#records`}>
      <Text as="span" className="hf-visually-hidden">
        Records van{' '}
      </Text>
      {season}
    </Link>
  )
  const streaks = [
    { name: 'Langste reeks zonder nederlaag', streak: unbeaten },
    { name: 'Langste reeks zonder zege', streak: winless },
  ].flatMap(({ name, streak }) => (streak === undefined ? [] : [{ name, streak }]))

  return (
    <Card aria-labelledby="records" shareable={imageCredit(played > 0, { since }, matches)} surface="soft">
      <Heading anchor id="records" level={2}>
        Records
      </Heading>
      {played === 0 ? (
        <Text>{noRecordsSentence(matches, competition, 'alle seizoenen')}</Text>
      ) : (
        <>
          <DescriptionList stacked>
            {shown.map(({ match, name }) => (
              <DescriptionList.Item key={name} term={name}>
                <Match
                  // Only played matches with both scores count, so these are numbers.
                  competition={competition === 'all' ? match.competition : undefined}
                  {...matchMoment(match, now)}
                  detailsBelow
                  goalsAgainst={match.goalsAgainst ?? 0}
                  goalsFor={match.goalsFor ?? 0}
                  {...shootOutOf(match)}
                  home={match.home}
                  opponent={match.opponent}
                  reportHref={pages?.get(matchPageKey(match))?.href}
                  round={match.round}
                  status="played"
                />
              </DescriptionList.Item>
            ))}
            {streaks.map(({ name, streak }) => (
              <DescriptionList.Item key={name} term={name}>
                <Text>
                  {`${streak.length} ${matchesWord(streak.length)}, `}
                  {seasonLink(streak.seasons.from)}
                  {streak.seasons.from !== streak.seasons.to && (
                    <>
                      {' tot '}
                      {seasonLink(streak.seasons.to)}
                    </>
                  )}
                </Text>
              </DescriptionList.Item>
            ))}
            {shootOuts.total > 0 && (
              <DescriptionList.Item term="Beslist met strafschoppen">
                <Text>{`${formatNumber(shootOuts.total)} keer, ${formatNumber(shootOuts.won)} gewonnen`}</Text>
              </DescriptionList.Item>
            )}
          </DescriptionList>
          <DataLine missing={[missingResults(matches, competition, played)]} />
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

const capitalised = (words: string) => `${words.charAt(0).toUpperCase()}${words.slice(1)}`

/** The seasons in which the measures against the coronavirus kept the audience away. */
const coronaSeasons = new Set(['2020/21', '2021/22'])

/**
 * The card Toeschouwers of the page with all seasons, in the order of the card of a season:
 * the chart, here the average at home of each season (see `CrowdBySeason`), because a bar for
 * each of some seven hundred home matches says nothing; a sentence with the average at home
 * and the home match with the most visitors, and the match with the most ever when that was
 * away; the fold with every season; and the line with what we miss: of how many matches we
 * don't know the number, which seasons we know too few of and which had matches without an
 * audience.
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
              stretches !== '' && `${capitalised(stretches)} kennen we te weinig toeschouwersaantallen.`,
              crowdlessSentencesOf(rows),
            ]}
            played={played}
            what="het aantal toeschouwers"
          />
        </>
      )}
    </Card>
  )
}

/**
 * The average at home of each season, as a line with a gap for a season without a point, and
 * under it what it shows. Then come `children`, the sentence of the card, and the table with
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
      <Text appearance="meta">{`Gemiddeld aantal toeschouwers per thuiswedstrijd, per seizoen${inCompetition}.`}</Text>
      {children}
      <Disclosure summary="Per seizoen">
        <DataTable
          caption={`Het gemiddelde aantal toeschouwers bij de thuiswedstrijden van sc Heerenveen per seizoen${inCompetition}`}
          // The seasons sort from old to new, not on the letters of the row.
          columns={[{ date: true, name: 'Seizoen' }, 'Gemiddeld']}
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
 * What the line leaves out: how many home matches of each season had no audience, and that the
 * average counts only the matches with one. The measures against the coronavirus are named as
 * the reason only when every season named is one of theirs. Without such a match it is empty.
 */
function crowdlessSentencesOf(rows: readonly { crowdless: number; played: number; season: string }[]) {
  const seasons = rows.filter(({ crowdless }) => crowdless > 0)

  if (seasons.length === 0) {
    return ''
  }

  // A season with one home match names that match: "de enige wedstrijd in 2020/21". Of the
  // other seasons only the first says what is counted: "17 van de 20 wedstrijden in 2020/21
  // en 7 van de 20 in 2021/22".
  const firstCounted = seasons.findIndex(({ played }) => played > 1)
  const counts = seasons.map(({ crowdless, played, season }, index) => {
    if (played === 1) {
      return `de enige wedstrijd in ${season}`
    }

    const noun = index === firstCounted ? ' wedstrijden' : ''

    return `${crowdless} van de ${played}${noun} in ${season}`
  })
  const listed = counts.length < 2 ? counts[0] : `${counts.slice(0, -1).join(', ')} en ${counts.at(-1)}`
  const opening = seasons.every(({ season }) => coronaSeasons.has(season))
    ? 'Door de coronamaatregelen speelden we'
    : 'We speelden'

  return `${opening} thuis zonder publiek: ${listed}. In het gemiddelde tellen alleen de wedstrijden met publiek.`
}
