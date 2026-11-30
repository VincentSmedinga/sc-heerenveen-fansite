import type { ReportedMatch } from '@fansite/db/match-reports'
import type { Metadata } from 'next'

import { phaseOf } from '@fansite/db/match-reports'
import { oldSiteReportSource } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import {
  Card,
  CardColumns,
  Contents,
  Link,
  type MatchHeaderFact,
  MatchNeighbours,
  Page,
  Text,
  Time,
} from '@fansite/design-system'
import { cache, type ComponentProps, type ReactNode } from 'react'

import { reviewBranch } from '#src/env'
import { reasonOf } from '#src/errors'
import { FjouwerCrowdCard, readFjouwerCard } from '#src/FjouwerCrowdCard'
import { LiveRefresh, LiveState } from '#src/LiveRefresh'
import { matchMoment } from '#src/match-format'
import { getMatchNeighbours } from '#src/match-neighbours'
import { sourceOf } from '#src/match-sources'
import { getEditorSources, getMatchData, type MatchData } from '#src/matches'
import { MatchCourseCards, MatchLineupCard, MatchPageHeader } from '#src/MatchPageView'
import {
  NewMatchRatingsCard,
  OldMatchRatingsCard,
  readNewMatchRatings,
  readOldMatchRatings,
} from '#src/MatchRatingsCard'
import { EditorSources, SourceCredit } from '#src/MatchViews'
import { seasonPageMetadata } from '#src/metadata'
import {
  OldPredictionCrowdCard,
  PredictionCrowdCard,
  readOldPredictionCrowd,
  readPredictionCrowd,
} from '#src/PredictionCrowdCard'
import { getPublicReport, halfTimeOf, isCompleteReport, reportAddress } from '#src/report-data'
import { matchPageDataOf, ourClub } from '#src/report-view'
import { matchesPath } from '#src/season-page'
import { seasonAddress, seasonFromSlug } from '#src/seasons'
import { ServerError, serverErrorTitle } from '#src/ServerError'
import { withBranch } from '#src/title'

import { previewMetadata, PreviewPage } from './preview-page'
import { unknownResultMetadata, UnknownResultPage } from './unknown-result-page'

/**
 * The match of the address and what the credit needs, or what went wrong. A page that throws
 * gets an empty page with a 500 from Next.js, so the page catches the error and shows the error
 * page itself. `cache` makes the page and its metadata share one call per request.
 */
const loadReport = cache(async (seizoen: string, wedstrijd: string) => {
  const season = seasonFromSlug(seizoen)

  if (season === undefined) {
    return { kind: 'unknown' } as const
  }

  try {
    const reported = await getPublicReport(season, wedstrijd)

    if (reported === undefined) {
      return { kind: 'unknown' } as const
    }

    const [data, neighbours, editorSources] = await Promise.all([
      getMatchData(season),
      getMatchNeighbours(reported.match.id, new Date()),
      getEditorSources(season),
    ])

    return { data, editorSources, kind: 'found', neighbours, reported, season } as const
  } catch (error) {
    console.error(`Could not read the match report for ${matchesPath}/${seizoen}/${wedstrijd}: ${reasonOf(error)}`)

    return { kind: 'error' } as const
  }
})

const longDay = new Intl.DateTimeFormat('nl-NL', { dateStyle: 'long', timeZone: 'UTC' })

/** The score from the side of the home club, with the en dash: `6–0`. */
const scoreOf = ({ match }: ReportedMatch) =>
  match.home ? `${match.goalsFor}–${match.goalsAgainst}` : `${match.goalsAgainst}–${match.goalsFor}`

/** The two clubs in the order they are announced, the home club first. */
const clubsOf = ({ match }: ReportedMatch) => (match.home ? [ourClub, match.opponent] : [match.opponent, ourClub])

/**
 * The title, the description and the canonical address of the page of a match. The title and
 * the description name the clubs, the result and the day. A match without a page has none.
 */
export async function reportMetadata(seizoen: string, wedstrijd: string): Promise<Metadata> {
  const loaded = await loadReport(seizoen, wedstrijd)

  // A page that failed answers 200, so noindex keeps search engines from keeping it.
  if (loaded.kind === 'error') {
    return { robots: { index: false }, title: withBranch(serverErrorTitle, reviewBranch()) }
  }

  // A match without a report may have the page of its Voorbeschouwing.
  if (loaded.kind === 'unknown') {
    return (await unknownResultMetadata(seizoen, wedstrijd)) ?? previewMetadata(seizoen, wedstrijd)
  }

  const { reported, season } = loaded
  const [first, second] = clubsOf(reported)
  const { day, title } = titleOf(reported)

  const complete = isCompleteReport(reported)
  // A match that is being played has no result and its stand changes, so neither the title nor
  // the description names a stand (the page is not indexed either).
  const phase = phaseOf(reported.match, new Date())
  const description =
    phase === 'live'
      ? `Het verslag van ${first} – ${second} op ${day}, ${reported.match.competition}, terwijl de wedstrijd wordt gespeeld: de opstelling en de gebeurtenissen tot nu toe. We vullen het verslag nog in.`
      : phase === 'upcoming'
        ? `De opstelling van ${first} – ${second} op ${day}, ${reported.match.competition}, voor de wedstrijd begint. We vullen het verslag nog in.`
        : complete
          ? `Het verslag van ${first} – ${second} op ${day}, ${reported.match.competition}: de uitslag was ${scoreOf(reported)}, met het verloop, de wissels, de kaarten en de opstellingen.`
          : `Wat we tot nu toe hebben van het verslag van ${first} – ${second} op ${day}, ${reported.match.competition}: de uitslag was ${scoreOf(reported)}. We vullen het verslag nog in.`
  const metadata = seasonPageMetadata(matchesPath, reportAddress(season, reported.match.matchDate, reported.clubSlug), {
    // A report that is not complete claims nothing about what is missing, and is not indexed.
    description,
    title,
  })

  return complete ? metadata : { ...metadata, robots: { index: false } }
}

/**
 * The title of the page: the clubs and the result, and the day. A match that is being played
 * has no result yet: its title has the clubs and the day alone.
 */
function titleOf(reported: ReportedMatch) {
  const [first, second] = clubsOf(reported)
  const day = longDay.format(new Date(`${reported.match.matchDate}T00:00:00Z`))

  return {
    day,
    title:
      reported.match.status === 'played'
        ? `${first} ${scoreOf(reported)} ${second}, ${day}`
        : `${first} – ${second}, ${day}`,
  }
}

const numberFormat = new Intl.NumberFormat('nl-NL')

/**
 * The page of one match, built from the data of the report with the parts of `MatchPageView`:
 * the clubs with the result, the scorers and the facts, the score bar, the cards of the fans in
 * a row, the line-up on the pitch with the substitutes, and beside it the course of the match
 * in the halves and, after a shoot-out, its series. The line-up of the opponent is there when
 * its side of the report is complete, and otherwise one sentence says so. The credit closes the
 * page: it names Wikipedia for the result and the goals, and our own records for the rest. A
 * match without a page, and an address that is not one, are the page "niet gevonden".
 */
export async function ReportPage({ season: seizoen, slug }: { season: string; slug: string }) {
  const loaded = await loadReport(seizoen, slug)

  // A match without a report has a page when it has not begun: its Voorbeschouwing. Any other
  // address is "niet gevonden".
  if (loaded.kind === 'unknown') {
    return (await UnknownResultPage({ season: seizoen, slug })) ?? PreviewPage({ season: seizoen, slug })
  }

  if (loaded.kind === 'error') {
    return <ServerError retryHref={`${matchesPath}/${seizoen}/${slug}`} />
  }

  const { data, editorSources, neighbours, reported, season } = loaded
  const now = new Date()
  const phase = phaseOf(reported.match, now)
  // The card Prognose, in the row of the cards of the fans; it is not there without figures.
  // An old match has the counts of the old fansite instead (see `OldPredictionCrowdCard`).
  const oldMatch = reported.match.dataSource === 'oude-fansite'
  const prediction = oldMatch ? undefined : await readPredictionCrowd(reported.match)
  const fjouwer = oldMatch ? undefined : await readFjouwerCard(reported.match)
  const oldPrediction = oldMatch ? await readOldPredictionCrowd(reported.match) : undefined
  // The card Uitblinker comes first of the cards of the fans. An old match has the ratings of
  // the old fansite (see `OldMatchRatingsCard`). A new one has the count of supporters and,
  // when the window closed, their averages (see `NewMatchRatingsCard`).
  const oldRatings = oldMatch ? await readOldMatchRatings(reported.match) : undefined
  const newRatings = oldMatch ? undefined : await readNewMatchRatings(reported.match)
  const page = matchPageDataOf(reported, factsOf(reported, now, phase), isCompleteReport(reported), phase)
  const live = phase === 'live'
  const liveState = <LiveState {...liveStateOf(reported, phase)} />
  // The cards of the fans that are there, in the order of the row: Uitblinker, Prognose and
  // Fjouwer. Their number sets the columns of the row.
  const fanCards = [
    oldRatings === undefined ? null : (
      <OldMatchRatingsCard key="uitblinker" names={reported.names} ratings={oldRatings} />
    ),
    newRatings === undefined ? null : <NewMatchRatingsCard data={newRatings} key="uitblinker" names={reported.names} />,
    prediction === undefined ? null : (
      <PredictionCrowdCard
        data={prediction}
        key="prognose"
        matchId={reported.match.id}
        played={reported.match.status === 'played'}
      />
    ),
    oldPrediction === undefined ? null : <OldPredictionCrowdCard crowd={oldPrediction} key="prognose" />,
    fjouwer === undefined ? null : <FjouwerCrowdCard crowd={fjouwer} key="fjouwer" />,
  ].filter((card) => card !== null)

  return (
    <>
      <Page.Main areas={areasOf(fanCards.length > 0)} columns="equal">
        <Page.Cell area="head">
          <Text>
            <Link href={seasonAddress(matchesPath, season, seasonOf(now))} icon="arrow-left">
              {`Wedstrijden ${season}`}
            </Link>
          </Text>
          {/* The hidden line stands before the result on a page that is not live: as the
              last child of the cell it would give the result a margin on top of the space
              between the cells. In the live part it stands last, so the result keeps the
              medium space to the control under it. */}
          {live ? null : liveState}
          <LiveRegion name="header" on={live}>
            <MatchPageHeader data={page} />
            {live ? liveState : null}
          </LiveRegion>
          {live && (
            <LiveRefresh
              href={`${matchesPath}/${seizoen}/${slug}`}
              renderedAt={now.getTime()}
              stopAt={liveStopAt(reported.match)}
            />
          )}
        </Page.Cell>
        {fanCards.length === 0 ? null : (
          <Page.Section area="fans" aria-label="Van de fans">
            <CardColumns columns={fanCards.length === 3 ? 3 : 2}>{fanCards}</CardColumns>
          </Page.Section>
        )}
        <Page.Cell area="lineup" {...livePartOf('lineup', live)}>
          <MatchLineupCard data={page} />
        </Page.Cell>
        <Page.Cell area="course" {...livePartOf('course', live)}>
          <MatchCourseCards data={page} />
        </Page.Cell>
        <Page.Cell area="neighbours">
          <MatchNeighbours next={neighbours.next} previous={neighbours.previous} />
        </Page.Cell>
        <Page.Cell area="source">
          <ReportCredit data={data} editorSources={editorSources} reported={reported} />
        </Page.Cell>
      </Page.Main>
    </>
  )
}

/**
 * The areas of the page: the result across the page, the row of the cards of the fans when
 * there are any, the line-up and the course in two columns of the same width
 * (`columns="equal"`), the previous and next match across the page, and the credit in the first
 * column. Under 52rem they stand under each other in the order of the source. A row without a
 * cell would still take space, so a page without cards of the fans has no row for them.
 * `pageAreas` knows only a main column with cells beside it, so the page names its own.
 */
function areasOf(fans: boolean): NonNullable<ComponentProps<typeof Page.Main>['areas']> {
  const top = ['head', ...(fans ? ['fans'] : [])]

  return {
    narrow: [...top, 'lineup', 'course', 'neighbours', 'source'],
    wide: [...top.map((area) => `${area} ${area}`), 'lineup course', 'neighbours neighbours', 'source .'],
  }
}

/** How long after the kick-off a page stops refreshing: a match is over by then. */
const liveDuration = 4 * 60 * 60 * 1000

/**
 * The facts under the result: the competition and round, the day, the stadium, and what is
 * known.
 */
function factsOf(reported: ReportedMatch, now: Date, phase: ReturnType<typeof phaseOf>): MatchHeaderFact[] {
  const { match } = reported
  // A match that is being played shows its kick-off; one that was played, its day alone.
  const day = matchMoment(phase === undefined ? { ...match, status: 'played' } : match, now, { withYear: true })
  const facts: MatchHeaderFact[] = [
    { label: 'Competitie', value: match.competition },
    { label: 'Ronde', value: match.round },
    { label: 'Datum', value: <Time dateTime={day.dateTime}>{day.time}</Time> },
  ]
  const halfTime = halfTimeOf(reported)

  // Not a second score but a fact, written home first like the result.
  if (halfTime !== null) {
    facts.push({
      label: 'Ruststand',
      value: match.home ? `${halfTime.for}–${halfTime.against}` : `${halfTime.against}–${halfTime.for}`,
    })
  }

  if (match.stadium !== null) {
    facts.push({ label: 'Stadion', value: match.stadium })
  }

  if (match.attendance !== null) {
    facts.push({
      label: 'Toeschouwers',
      value: match.attendance === 0 ? 'Zonder publiek' : numberFormat.format(match.attendance),
    })
  }

  if (match.referee !== null) {
    facts.push({ label: 'Scheidsrechter', value: match.referee })
  }

  return facts
}

/**
 * Makes a cell a part of the page that a refresh replaces, only while the match is live. The
 * cell itself is the part, so what is in it keeps the space between its cards.
 */
const livePartOf = (name: string, on: boolean) => (on ? { 'data-live-region': name } : {})

/**
 * A part of a cell that a refresh replaces, for a cell that holds more than that part. A page
 * that is not live has no refresh, so it has no wrapper either. `display: contents` keeps the
 * wrapper out of the layout, so the cell can't space what is in it: the wrapper is a flow
 * container itself (`hf-flow`) and spaces its cards.
 */
function LiveRegion({ children, name, on }: { children: ReactNode; name: string; on: boolean }) {
  return on ? (
    <Contents className="hf-flow" data-live-region={name}>
      {children}
    </Contents>
  ) : (
    children
  )
}

/**
 * What a screen reader hears when the page refreshes: the last goal with the stand, and the end
 * of the match with the final score. See `announcementOf`.
 */
function liveStateOf(reported: ReportedMatch, phase: ReturnType<typeof phaseOf>) {
  const { goals } = reported.stored
  const ours = goals.filter((goal) => goal.ours).length
  const stand = reported.match.home ? `${ours}–${goals.length - ours}` : `${goals.length - ours}–${ours}`
  const goal = goals.at(-1)
  const minute =
    goal === undefined
      ? ''
      : `, ${goal.minute}e minuut${goal.stoppageMinutes === null || goal.stoppageMinutes === 0 ? '' : ` plus ${goal.stoppageMinutes}`}`

  return {
    final: `Einde van de wedstrijd. Eindstand ${reported.match.status === 'played' ? scoreOf(reported) : stand}.`,
    goals: goals.length,
    last:
      goal === undefined ? '' : `Doelpunt ${goal.ours ? ourClub : reported.match.opponent}. Stand ${stand}${minute}.`,
    live: phase === 'live',
  }
}

/** When a live page stops refreshing: four hours after the kick-off, or after the day began. */
function liveStopAt({ kickoffAt, matchDate }: ReportedMatch['match']) {
  return (kickoffAt ?? new Date(`${matchDate}T00:00:00Z`)).getTime() + liveDuration
}

/** The credit under the page: the source of the report when it is not ours, and Wikipedia. */
function ReportCredit({
  data,
  editorSources,
  reported,
}: {
  data: MatchData
  editorSources: Awaited<ReturnType<typeof getEditorSources>>
  reported: ReportedMatch
}) {
  const { source } = reported.stored.report

  return (
    <>
      {source === null || source === oldSiteReportSource ? null : (
        <Card as="div" surface="transparent">
          <Text appearance="meta">{`Bron: ${source}.`}</Text>
        </Card>
      )}
      <EditorSources sources={editorSources.filter((added) => added.id === reported.match.id)} />
      <SourceCredit edited={data.edited} pages={data.pages} season={data.season} source={sourceOf([reported.match])} />
    </>
  )
}
