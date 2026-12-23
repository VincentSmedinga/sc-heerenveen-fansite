import type { ReportedMatch } from '@fansite/db/match-reports'
import type { Metadata } from 'next'

import { phaseOf } from '@fansite/db/match-reports'
import { oldSiteReportSource, statsApiReportSource, wikipediaReportSource } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import {
  Card,
  CardColumns,
  Contents,
  Link,
  type MatchHeaderFact,
  MatchNeighbours,
  Page,
  RoundResults,
  Text,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { homeFirst } from '@fansite/design-system/score'
import { cache, type ComponentProps } from 'react'

import { reviewBranch } from '#src/env'
import { reasonOf } from '#src/errors'
import { hasBegun } from '#src/fans/stories'
import { FjouwerCrowdCard, readFjouwerCard } from '#src/FjouwerCrowdCard'
import { LiveRefresh, LiveState } from '#src/LiveRefresh'
import { readMatchFigures } from '#src/match-figures-read'
import { matchMeta } from '#src/match-format'
import { MatchMetaLine } from '#src/match-meta-line'
import { getMatchNeighbours } from '#src/match-neighbours'
import { buildMatchPage } from '#src/match-page'
import { readMatchQuotes } from '#src/match-quotes-read'
import { sourceOf } from '#src/match-sources'
import { getEditorSources, getLeagueResults, getMatchData, type MatchData } from '#src/matches'
import { MatchFiguresCard } from '#src/MatchFiguresCard'
import { MatchCourseCards, MatchFactsCard, MatchLineupCard, MatchPageHeader } from '#src/MatchPageView'
import { MatchQuotesCard } from '#src/MatchQuotesCard'
import {
  NewMatchRatingsCard,
  OldMatchRatingsCard,
  readNewMatchRatings,
  readOldMatchRatings,
} from '#src/MatchRatingsCard'
import { EditorSources, SourceCredit } from '#src/MatchViews'
import { seasonPageMetadata } from '#src/metadata'
import {
  cardNodes,
  contentPage,
  contentShortcuts,
  pageCard,
  pageCards,
  type PageContent,
  withoutCards,
} from '#src/page-cards'
import {
  OldPredictionCrowdCard,
  PredictionCrowdCard,
  readOldPredictionCrowd,
  readPredictionCrowd,
} from '#src/PredictionCrowdCard'
import { getPublicReport, isCompleteReport, reportAddress } from '#src/report-data'
import { matchPageDataOf, ourClub } from '#src/report-view'
import { roundResultsOf } from '#src/round-results'
import { matchesPath } from '#src/season-page'
import { seasonAddress, seasonFromSlug } from '#src/seasons'
import { ServerError, serverErrorTitle } from '#src/ServerError'
import { statsApiMatchCreditProps } from '#src/stats-api-credit'
import { readStories } from '#src/stories-read'
import { withBranch } from '#src/title'
import { TribuneCard } from '#src/TribuneCard'

import { previewMetadata, readPreviewPage } from './preview-page'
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
const scoreOf = ({ match }: ReportedMatch) => homeFirst(match.home, match.goalsFor, match.goalsAgainst).join('–')

/** The two clubs in the order they are announced, the home club first. */
const clubsOf = ({ match }: ReportedMatch) => homeFirst(match.home, ourClub, match.opponent)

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
 * The page of one match, built from the data of the report with the parts of `MatchPageView`:
 * the line with the day and the competition, the clubs with the result, the scorers and the
 * score bar, then two columns (see `areasOf`)
 * with the line-up on the pitch, the course of the match and the quotes of forum members, when
 * an editor entered any, beside the facts, the figures and the round. Under them stand the
 * cards of the fans and their stories. The line-up of the opponent is there when its side of
 * the report is complete, and otherwise one sentence says so. The credit closes the page: it
 * names Wikipedia for the result and the goals, and our own records for the rest. A match
 * without a page, and an address that is not one, are the page "niet gevonden".
 *
 * The result with its notice, the line-up and the course are the parts that a refresh replaces
 * (`data-live-region`, see `LiveRefresh`). Every page of a report marks them, also one that
 * is not live and so has no refresh: a page that is open when the match ends takes them from
 * the answer.
 */
export async function ReportPage({ season: seizoen, slug }: { season: string; slug: string }) {
  return contentPage(await readReportPage(seizoen, slug))
}

/**
 * The bar of the page of a match, of a report or a Voorbeschouwing (see `cardShortcuts`). A
 * live refresh leaves the bar as it was, so a card that comes during the match, such as the
 * penalty shoot-out, gets its link when the page is loaded again.
 */
export const matchShortcuts = (seizoen: string, slug: string) =>
  contentShortcuts(async () => readReportPage(seizoen, slug))

/** The cards and the page of `ReportPage`, read once per request. */
const readReportPage = cache(async (seizoen: string, slug: string): Promise<PageContent> => {
  const loaded = await loadReport(seizoen, slug)

  // A match without a report has a page when it has not begun: its Voorbeschouwing. Any other
  // address is "niet gevonden".
  if (loaded.kind === 'unknown') {
    const unknownResult = await UnknownResultPage({ season: seizoen, slug })

    return unknownResult === undefined ? readPreviewPage(seizoen, slug) : withoutCards(unknownResult)
  }

  if (loaded.kind === 'error') {
    return withoutCards(<ServerError retryHref={`${matchesPath}/${seizoen}/${slug}`} />)
  }

  const { data, editorSources, neighbours, reported, season } = loaded
  const now = new Date()
  const phase = phaseOf(reported.match, now)
  // The card Foarsizzing, in the row of the cards of the fans; it is not there without figures,
  // unless the form of the match is open (issue 1906): then it invites to be the first.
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
  // The card "Wat supporters ervan vonden" stands under the course, and only when an editor
  // entered a quote (#2188). It is read on every request, so a quote that is taken away is gone
  // at once, and it is outside the live region: it changes when the page is loaded again.
  const quotes = await readMatchQuotes(reported.match.id)
  // The stories of fans (#2232), from the kick-off on: only then can a fan write one. Like the
  // quotes they are read on every request, so what the editors approve or block shows at once.
  const stories = hasBegun(reported.match, now) ? await readStories({ matchId: reported.match.id }) : undefined
  const storiesCard =
    stories === undefined ? null : <TribuneCard across place={{ season: seizoen, slug }} stories={stories} />
  const page = {
    ...matchPageDataOf(reported, factsOf(reported), isCompleteReport(reported), phase),
    meta: <MatchMetaLine meta={matchMeta(reported.match, now, phase === undefined)} />,
  }
  const live = phase === 'live'
  // The other results of the round, from the kick-off on: the Voorbeschouwing has none.
  const round = live || reported.match.status === 'played' ? await readRoundResults(reported.match, data) : undefined
  // The card Cijfers (#2345): the figures of the match, when it has any. They don't change
  // during a match, so the card is outside the live region and is read when the page loads.
  const figures = await readMatchFigures(reported.match.id, reported.match.home)
  const figuresCard =
    figures === undefined ? null : (
      <MatchFiguresCard home={reported.match.home} opponent={reported.match.opponent} rows={figures.rows} />
    )
  const liveState = <LiveState {...liveStateOf(reported, phase)} />
  // The cards of the fans that are there, in the order of the row: Uitblinker, Foarsizzing and
  // Fjouwer. Their number sets the columns of the row.
  const fanCards = pageCards(
    oldRatings !== undefined &&
      pageCard(
        'uitblinker-supporters',
        'Útblinker',
        <OldMatchRatingsCard names={reported.names} ratings={oldRatings} />,
      ),
    newRatings !== undefined &&
      pageCard('uitblinker-supporters', 'Útblinker', <NewMatchRatingsCard data={newRatings} names={reported.names} />),
    prediction !== undefined &&
      pageCard(
        'prognose-supporters',
        'Foarsizzing',
        <PredictionCrowdCard
          data={prediction}
          matchId={reported.match.id}
          played={reported.match.status === 'played'}
        />,
      ),
    oldPrediction !== undefined &&
      pageCard('prognose-supporters', 'Foarsizzing', <OldPredictionCrowdCard crowd={oldPrediction} />),
    fjouwer !== undefined && pageCard('fjouwer-supporters', 'Fjouwer', <FjouwerCrowdCard crowd={fjouwer} />),
  )
  // The links of the bar, in the order of a phone: the columns, the fans and their stories.
  const cards = [
    { id: 'opstelling', label: 'Opstelling' },
    { id: 'verloop', label: 'Verloop' },
    ...(buildMatchPage(page).series.length === 0 ? [] : [{ id: 'strafschoppenserie', label: 'Strafschoppen' }]),
    ...(quotes === undefined ? [] : [{ id: 'citaten', label: 'Van het forum' }]),
    ...(page.facts.length === 0 ? [] : [{ id: 'gegevens', label: 'Gegevens' }]),
    ...(figuresCard === null ? [] : [{ id: 'cijfers', label: 'Cijfers' }]),
    ...(round === undefined ? [] : [{ id: 'speelronde', label: `Speelronde ${round.round}` }]),
    ...fanCards,
    ...(storiesCard === null ? [] : [{ id: 'tribune', label: 'Fan ’e tribune' }]),
  ]

  // The narrow column: the facts, the figures and the round, when there are any.
  const sideCards = page.facts.length > 0 || figuresCard !== null || round !== undefined

  const content = (
    <>
      <Page.Main
        areas={areasOf({ fans: fanCards.length > 0, side: sideCards, stories: storiesCard !== null })}
        columns="wide-main"
      >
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
          {/* The wrapper has no box (`display: contents`), so the cell can't space what is in
              it: the wrapper is a flow container itself and spaces its cards. */}
          <Contents className="hf-flow" data-live-region="header">
            <MatchPageHeader data={page} />
            {live ? liveState : null}
          </Contents>
          {live && (
            <LiveRefresh
              href={`${matchesPath}/${seizoen}/${slug}`}
              renderedAt={now.getTime()}
              stopAt={liveStopAt(reported.match)}
            />
          )}
        </Page.Cell>
        {/* The line-up, the course and the quotes are one cell, so they stack by their own
            height. The inner cells are the live parts, and the outer cell spaces them and the
            card of the quotes as it spaces cards. */}
        <Page.Cell area="main">
          <Page.Cell data-live-region="lineup">
            <MatchLineupCard data={page} />
          </Page.Cell>
          <Page.Cell data-live-region="course">
            <MatchCourseCards data={page} />
          </Page.Cell>
          {quotes === undefined ? null : <MatchQuotesCard data={quotes} />}
        </Page.Cell>
        {/* Outside the live regions: these cards change when the page is loaded again. */}
        {sideCards ? (
          <Page.Cell area="side">
            <MatchFactsCard facts={page.facts} />
            {figuresCard}
            {round === undefined ? null : (
              <RoundResults
                headingId="speelronde"
                matches={round.matches}
                note={round.note}
                title={`Speelronde ${round.round}`}
              />
            )}
          </Page.Cell>
        ) : null}
        {fanCards.length === 0 ? null : (
          <Page.Section area="fans" aria-label="Van de fans">
            {/* Three cards side by side are as tall as each other (#2016). */}
            <CardColumns columns={fanCards.length === 3 ? 3 : 2} equal={fanCards.length === 3}>
              {cardNodes(fanCards)}
            </CardColumns>
          </Page.Section>
        )}
        {storiesCard === null ? null : <Page.Cell area="stories">{storiesCard}</Page.Cell>}
        <Page.Cell area="neighbours">
          <MatchNeighbours next={neighbours.next} previous={neighbours.previous} />
        </Page.Cell>
        <Page.Cell area="source">
          <ReportCredit
            data={data}
            editorSources={editorSources}
            figuresFromStatsApi={figures?.source === statsApiReportSource}
            reported={reported}
          />
        </Page.Cell>
      </Page.Main>
    </>
  )

  return { cards, page: content }
})

/**
 * The areas of the page, in the order of the source: the result, the column with the line-up,
 * the course and the quotes, the narrow column with the facts, the figures and the round, the
 * cards of the fans, their stories, the previous and next match and the credit. From 66rem the
 * two columns stand side by side (`columns="wide-main"`), and the rest is as wide as the page.
 * A row without a cell would still take space, so a part that is not there has no row.
 */
function areasOf({
  fans,
  side,
  stories,
}: {
  fans: boolean
  side: boolean
  stories: boolean
}): NonNullable<ComponentProps<typeof Page.Main>['areas']> {
  const columns = side ? ['main', 'side'] : ['main']
  const under = [...(fans ? ['fans'] : []), ...(stories ? ['stories'] : []), 'neighbours']

  return {
    narrow: ['head', ...columns, ...under, 'source'],
    wide: ['head head', side ? 'main side' : 'main .', ...under.map((area) => `${area} ${area}`), 'source .'],
  }
}

/**
 * The other results of the round of a league match (see `roundResultsOf`), or undefined when
 * there are none or they could not be read: the page is then as it was, without the card, and
 * the error is logged.
 */
async function readRoundResults(match: ReportedMatch['match'], data: MatchData) {
  if (match.competition !== 'Eredivisie') {
    return undefined
  }

  try {
    const results = await getLeagueResults(data.season)

    return roundResultsOf(match, results, data.standings, data.season === seasonOf(new Date()))
  } catch (error) {
    console.error(`Could not read the league results for ${matchesPath}/${data.season}: ${reasonOf(error)}`)

    return undefined
  }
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

/** How long after the kick-off a page stops refreshing: a match is over by then. */
const liveDuration = 4 * 60 * 60 * 1000

/** The facts of the card Gegevens: the stadium, the crowd and the referee, as far as known. */
function factsOf({ match }: ReportedMatch): MatchHeaderFact[] {
  const facts: MatchHeaderFact[] = []

  if (match.stadium !== null) {
    facts.push({ label: 'Stadion', value: match.stadium })
  }

  if (match.attendance !== null) {
    facts.push({
      label: 'Toeschouwers',
      value: match.attendance === 0 ? 'Zonder publiek' : formatNumber(match.attendance),
    })
  }

  if (match.referee !== null) {
    facts.push({ label: 'Scheidsrechter', value: match.referee })
  }

  return facts
}

/**
 * What a screen reader hears when the page refreshes: the last goal with the stand, and the end
 * of the match with the final score. See `announcementOf`.
 */
function liveStateOf(reported: ReportedMatch, phase: ReturnType<typeof phaseOf>) {
  const { goals } = reported.stored
  const ours = goals.filter((goal) => goal.ours).length
  const stand = homeFirst(reported.match.home, ours, goals.length - ours).join('–')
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

/**
 * The credit under the page: the source of the report when it is not ours, and Wikipedia. The
 * pages of the season include the one of the table, which the results of the card Speelronde
 * come from.
 */
function ReportCredit({
  data,
  editorSources,
  figuresFromStatsApi,
  reported,
}: {
  data: MatchData
  editorSources: Awaited<ReturnType<typeof getEditorSources>>
  /** Whether the card Cijfers shows figures of TheStatsAPI, which the fold then names. */
  figuresFromStatsApi: boolean
  reported: ReportedMatch
}) {
  const { savedAt, savedBy, source } = reported.stored.report
  // The line-up of Wikipedia comes from the page of the season, which the credit names too
  // (#2203), also after the editors saved the report: it is still the text of that page.
  const seasonPage = `Sc Heerenveen in het seizoen ${data.season} (mannen)`
  // `savedAt` is when the import read the page, until an editor saves the report: then it must
  // not pass for a time of reading, and the page takes that of the other pages.
  const seasonPageReadAt =
    savedBy === null || data.pages.length === 0
      ? savedAt
      : new Date(Math.max(...data.pages.map((page) => page.readAt.getTime())))
  const pages =
    source === wikipediaReportSource && !data.pages.some((page) => page.title === seasonPage)
      ? [...data.pages, { kind: 'matches' as const, language: 'nl', readAt: seasonPageReadAt, title: seasonPage }]
      : data.pages
  // The sources that the credit below already names.
  const creditedBelow = [null, oldSiteReportSource, statsApiReportSource, wikipediaReportSource]

  return (
    <>
      {creditedBelow.includes(source) ? null : (
        <Card as="div" surface="transparent">
          <Text appearance="meta">{`Bron: ${source}.`}</Text>
        </Card>
      )}
      <EditorSources sources={editorSources.filter((added) => added.id === reported.match.id)} />
      <SourceCredit
        // The line-ups and the figures of TheStatsAPI are not under the licence of Wikipedia
        // (#2174, #2345), and the fold names it as the credit of the other pages do (#2177).
        {...statsApiMatchCreditProps({ figures: figuresFromStatsApi, report: source === statsApiReportSource })}
        edited={data.edited}
        pages={pages}
        season={data.season}
        source={sourceOf([reported.match])}
      />
    </>
  )
}
