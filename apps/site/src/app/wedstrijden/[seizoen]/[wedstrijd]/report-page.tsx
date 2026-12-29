import type { ReportedMatch } from '@fansite/db/match-reports'
import type { Metadata } from 'next'

import { phaseOf } from '@fansite/db/match-reports'
import { oldSiteReportSource, statsApiReportSource, wikipediaReportSource } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { Card, Contents, Link, MatchNeighbours, Page, RoundResults, Text } from '@fansite/design-system'
import { homeFirst } from '@fansite/design-system/score'
import { cache } from 'react'

import { reviewBranch } from '#src/env'
import { reasonOf } from '#src/errors'
import { hasBegun } from '#src/fans/stories'
import { joinNames } from '#src/filter-query'
import { listedCredit } from '#src/listed-result-credit'
import { LiveRefresh, LiveState } from '#src/LiveRefresh'
import { readMatchFigures } from '#src/match-figures-read'
import { matchMeta } from '#src/match-format'
import { type MatchHeadToHead, readMatchHeadToHead } from '#src/match-head-to-head'
import { MatchMetaLine } from '#src/match-meta-line'
import { getMatchNeighbours } from '#src/match-neighbours'
import { buildMatchPage } from '#src/match-page'
import { readMatchQuotes } from '#src/match-quotes-read'
import { readMatchRecap } from '#src/match-recap-read'
import { getMatchData, type MatchData } from '#src/matches'
import { MatchFiguresCard } from '#src/MatchFiguresCard'
import { MatchCourseCards, MatchFactsCard, MatchLineupCard, MatchPageHeader } from '#src/MatchPageView'
import { MatchQuotesCard } from '#src/MatchQuotesCard'
import { MatchRecapCard } from '#src/MatchRecapCard'
import { SourceCredit } from '#src/MatchViews'
import { seasonPageMetadata } from '#src/metadata'
import { contentPage, contentShortcuts, type PageContent, withoutCards } from '#src/page-cards'
import { getPublicReport, isCompleteReport, reportAddress } from '#src/report-data'
import { matchPageDataOf, ourClub } from '#src/report-view'
import { matchesPath } from '#src/season-page'
import { seasonAddress, seasonFromSlug } from '#src/seasons'
import { ServerError, serverErrorTitle } from '#src/ServerError'
import { statsApiMatchCreditProps } from '#src/stats-api-credit'
import { readStories } from '#src/stories-read'
import { withBranch } from '#src/title'
import { TribuneCard } from '#src/TribuneCard'

import {
  areasOf,
  factsOf,
  headToHeadCard,
  headToHeadCredit,
  matchCards,
  readFanCards,
  readRoundResults,
} from './match-page-parts'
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

    const [data, neighbours, recap] = await Promise.all([
      getMatchData(season),
      getMatchNeighbours(reported.match.id, new Date()),
      readMatchRecap(reported.match.id),
    ])

    return { data, kind: 'found', neighbours, recap, reported, season } as const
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
          ? `Het verslag van ${first} – ${second} op ${day}, ${reported.match.competition}: de uitslag was ${scoreOf(reported)}${contentsOf(reported)}.`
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
 * score bar, then two columns (see `areasOf`). The wide one has the line-up on the pitch, the
 * course of the match and the written report of the old fansite, when there is one. The narrow
 * one has the cards of the fans on top (the figures of supporters, the stories of fans and the
 * quotes of forum members) and under them the facts, the figures and the round. On a phone the
 * cards of the fans stand right under the result, except while the match has not ended: then
 * the line-up and the course come first. The line-up of the opponent is there when its side of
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
 * What the page of a complete report has, for the end of its description: only what is on it,
 * such as ", met het verloop, de kaarten en de opstelling van sc Heerenveen". The line-up of
 * the opponent is not there when its side of the report is not complete.
 */
function contentsOf(reported: ReportedMatch) {
  const data = matchPageDataOf(reported, [], true)
  const kinds = new Set(buildMatchPage(data).events.map((event) => event.kind))
  const parts = [
    ...(kinds.size > 0 ? ['het verloop'] : []),
    ...(kinds.has('substitution') ? ['de wissels'] : []),
    ...(kinds.has('yellow-card') || kinds.has('yellow-red-card') || kinds.has('red-card') ? ['de kaarten'] : []),
    data.opponentComplete ? 'de opstellingen' : `de opstelling van ${ourClub}`,
  ]

  return `, met ${joinNames(parts)}`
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

  // A match without a report has a small page when it has been played or its result is unknown,
  // and its Voorbeschouwing while it is to come. Any other address is "niet gevonden".
  if (loaded.kind === 'unknown') {
    const unknownResult = await UnknownResultPage({ season: seizoen, slug })

    return unknownResult ?? readPreviewPage(seizoen, slug)
  }

  if (loaded.kind === 'error') {
    return withoutCards(<ServerError retryHref={`${matchesPath}/${seizoen}/${slug}`} />)
  }

  const { data, neighbours, recap, reported, season } = loaded
  const now = new Date()
  const phase = phaseOf(reported.match, now)
  // The card "Wat fans ervan vonden" is one of the cards of the fans, and only when an editor
  // entered a quote (#2188). It is read on every request, so a quote that is taken away is gone
  // at once, and it is outside the live region: it changes when the page is loaded again.
  const quotes = await readMatchQuotes(reported.match.id)
  // The stories of fans (#2232), from the kick-off on: only then can a fan write one. Like the
  // quotes they are read on every request, so what the editors approve or block shows at once.
  const stories = hasBegun(reported.match, now) ? await readStories({ matchId: reported.match.id }) : undefined
  const tribune = stories === undefined ? null : <TribuneCard place={{ season: seizoen, slug }} stories={stories} />
  // Read before the line-up, which marks the Uitblinker of the card.
  const fanCardsOfMatch = await readFanCards(reported.match, reported.names)
  const page = {
    ...matchPageDataOf(reported, factsOf(reported.match), isCompleteReport(reported), phase),
    meta: <MatchMetaLine meta={matchMeta(reported.match, now, phase === undefined)} />,
    uitblinkerId: fanCardsOfMatch.uitblinkerId,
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
  // The card Onderling (#2908): our matches against the club up to this one, once it is played.
  const headToHead = await readMatchHeadToHead(reported.match, reported.clubSlug)
  const { fans, side } = matchCards({
    facts: page.facts.length === 0 ? null : <MatchFactsCard facts={page.facts} />,
    figures: figuresCard,
    headToHead: headToHeadCard(reported.match.opponent, headToHead),
    quotes: quotes === undefined ? null : <MatchQuotesCard data={quotes} />,
    round:
      round === undefined
        ? undefined
        : {
            node: (
              <RoundResults
                headingId="speelronde"
                matches={round.matches}
                note={round.note}
                title={`Speelronde ${round.round}`}
              />
            ),
            round: round.round,
          },
    stories: (stories?.length ?? 0) > 0,
    supporters: fanCardsOfMatch.cards,
    tribune,
  })
  // Until the match has ended, the line-up and the course stand above the cards of the fans.
  const mainFirst = phase !== undefined
  const columnCards = [
    { id: 'opstelling', label: 'Opstelling' },
    { id: 'verloop', label: 'Verloop' },
    ...(buildMatchPage(page).series.length === 0 ? [] : [{ id: 'strafschoppenserie', label: 'Strafschoppen' }]),
    ...(recap === undefined ? [] : [{ id: 'verslag', label: 'Verslag' }]),
  ]
  const fanCards = fans?.cards ?? []
  // The links of the bar, in the order of a phone.
  const cards = [...(mainFirst ? [...columnCards, ...fanCards] : [...fanCards, ...columnCards]), ...(side?.cards ?? [])]

  // Outside the live regions: these cards change when the page is loaded again.
  const fansSection =
    fans === null ? null : (
      <Page.Section area="fans" aria-label="Van de fans">
        {fans.node}
      </Page.Section>
    )

  const content = (
    <>
      <Page.Main areas={areasOf({ fans: fans !== null, mainFirst, side: side !== null })} columns="wide-main">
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
        {mainFirst ? null : fansSection}
        {/* The line-up, the course and the recap are one cell, so they stack by their own
            height. The inner cells are the live parts, and the outer cell spaces them and the
            other cards as it spaces cards. */}
        <Page.Cell area="main">
          <Page.Cell data-live-region="lineup">
            <MatchLineupCard data={page} />
          </Page.Cell>
          <Page.Cell data-live-region="course">
            <MatchCourseCards data={page} />
          </Page.Cell>
          {recap === undefined ? null : <MatchRecapCard recap={recap} season={reported.match.season} />}
        </Page.Cell>
        {mainFirst ? fansSection : null}
        {side === null ? null : <Page.Cell area="side">{side.node}</Page.Cell>}
        <Page.Cell area="neighbours">
          <MatchNeighbours next={neighbours.next} previous={neighbours.previous} />
        </Page.Cell>
        <Page.Cell area="source">
          <ReportCredit
            data={data}
            figuresFromStatsApi={figures?.source === statsApiReportSource}
            headToHead={headToHead}
            reported={reported}
          />
        </Page.Cell>
      </Page.Main>
    </>
  )

  return { cards, page: content }
})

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
 * come from, and the card Onderling adds those of the other seasons it counts.
 */
function ReportCredit({
  data,
  figuresFromStatsApi,
  headToHead,
  reported,
}: {
  data: MatchData
  /** Whether the card Cijfers shows figures of TheStatsAPI, which the fold then names. */
  figuresFromStatsApi: boolean
  headToHead: MatchHeadToHead | undefined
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

  const listed = listedCredit(reported.match, reported.stored.goals)
  const counted = headToHeadCredit(reported.match, data.season, headToHead)

  return (
    <>
      {creditedBelow.includes(source) ? null : (
        <Card as="div" surface="transparent">
          <Text appearance="meta">{`Bron: ${source}.`}</Text>
        </Card>
      )}
      <SourceCredit
        // The line-ups and the figures of TheStatsAPI are not under the licence of Wikipedia
        // (#2174, #2345), and the fold names it as the credit of the other pages do (#2177).
        {...statsApiMatchCreditProps({ figures: figuresFromStatsApi, report: source === statsApiReportSource })}
        edited={data.edited || counted.edited}
        {...listed}
        pages={[...pages, ...counted.pages]}
        season={data.season}
        source={counted.source}
      />
    </>
  )
}
