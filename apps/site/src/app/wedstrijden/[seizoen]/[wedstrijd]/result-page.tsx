// The page of a played match without a report (#2744): the clubs, the score and the scorers,
// the facts, the stories of fans and the other results of the round, the cards of the fans, the
// match before and after it, and the sources. There is no line-up and no course, so one
// sentence says so. The written report of the old fansite stands under it, when there is
// one. It is at the address of the match, so a report that comes later takes the
// address over (see `ReportPage`).

import type { ResultGoal, ScheduledMatch } from '@fansite/db/match-reports'
import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Card, Link, MatchNeighbours, Page, RoundResults, Text } from '@fansite/design-system'
import { homeFirst } from '@fansite/design-system/score'
import { cache } from 'react'

import type { MatchPageData } from '#src/match-page'
import type { PageContent } from '#src/page-cards'

import { reasonOf } from '#src/errors'
import { listedCredit } from '#src/listed-result-credit'
import { matchMeta } from '#src/match-format'
import { MatchMetaLine } from '#src/match-meta-line'
import { getMatchNeighbours } from '#src/match-neighbours'
import { readMatchRecap } from '#src/match-recap-read'
import { sourceOf } from '#src/match-sources'
import { getMatchData, type MatchData } from '#src/matches'
import { MatchFactsCard, MatchPageHeader } from '#src/MatchPageView'
import { MatchRecapCard } from '#src/MatchRecapCard'
import { SourceCredit } from '#src/MatchViews'
import { seasonPageMetadata } from '#src/metadata'
import { withoutCards } from '#src/page-cards'
import { getResultGoals, reportAddress } from '#src/report-data'
import { nameOfPlayer } from '#src/report-view'
import { matchesPath } from '#src/season-page'
import { seasonAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { readStories } from '#src/stories-read'
import { TribuneCard } from '#src/TribuneCard'

import { areasOf, factsOf, FanCardColumns, readFanCards, readRoundResults } from './match-page-parts'

const longDay = new Intl.DateTimeFormat('nl-NL', { dateStyle: 'long', timeZone: 'UTC' })

const goalsOf = cache(getResultGoals)

/**
 * The title and the description of the page: the clubs, the score, the day and the competition.
 */
export function resultMetadata(season: string, { clubSlug, match }: ScheduledMatch): Metadata {
  const { day, first, score, second } = summaryOf(match)

  return seasonPageMetadata(matchesPath, reportAddress(season, match.matchDate, clubSlug), {
    description: `${first} – ${second} op ${day}, ${match.competition}: de uitslag was ${score}.`,
    title: `${first} ${score} ${second}, ${day}`,
  })
}

export async function ResultPage({
  found: { match },
  season,
  seizoen,
  slug,
}: {
  found: ScheduledMatch
  season: string
  seizoen: string
  slug: string
}): Promise<PageContent> {
  const now = new Date()
  let loaded

  try {
    loaded = await Promise.all([
      goalsOf(match.id),
      getMatchNeighbours(match.id, now),
      getMatchData(season),
      readMatchRecap(match.id),
    ])
  } catch (error) {
    console.error(`Could not read the match for ${matchesPath}/${seizoen}/${slug}: ${reasonOf(error)}`)

    return withoutCards(<ServerError retryHref={`${matchesPath}/${seizoen}/${slug}`} />)
  }

  const [goals, neighbours, data, recap] = loaded
  const [round, stories, fanCards] = await Promise.all([
    readRoundResults(match, data),
    readStories({ matchId: match.id }),
    readFanCards(match, new Map()),
  ])
  const facts = factsOf(match)
  const storiesCard = stories === undefined ? null : <TribuneCard place={{ season: seizoen, slug }} stories={stories} />
  // The links of the bar, in the order of a phone: the columns, then the cards of the fans.
  const cards = [
    ...(recap === undefined ? [] : [{ id: 'verslag', label: 'Verslag' }]),
    ...(facts.length === 0 ? [] : [{ id: 'gegevens', label: 'Gegevens' }]),
    ...(storiesCard === null ? [] : [{ id: 'tribune', label: 'Fan ’e tribune' }]),
    ...(round === undefined ? [] : [{ id: 'speelronde', label: `Speelronde ${round.round}` }]),
    ...fanCards,
  ]
  const sideCards = facts.length > 0 || storiesCard !== null || round !== undefined

  const page = (
    <Page.Main areas={areasOf({ fans: fanCards.length > 0, side: sideCards })} columns="wide-main">
      <Page.Cell area="head">
        <Text>
          <Link href={seasonAddress(matchesPath, season, seasonOf(now))} icon="arrow-left">
            {`Wedstrijden ${season}`}
          </Link>
        </Text>
        <MatchPageHeader data={headerDataOf(match, goals, now)} />
      </Page.Cell>
      <Page.Cell area="main">
        <Card as="div">
          <Text>
            {recap === undefined
              ? 'Van deze wedstrijd hebben we geen opstellingen en geen verslag.'
              : 'Van deze wedstrijd hebben we geen opstellingen.'}
          </Text>
        </Card>
        {recap === undefined ? null : <MatchRecapCard recap={recap} season={match.season} />}
      </Page.Cell>
      {sideCards ? (
        <Page.Cell area="side">
          <MatchFactsCard facts={facts} />
          {storiesCard}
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
          <FanCardColumns cards={fanCards} />
        </Page.Section>
      )}
      <Page.Cell area="neighbours">
        <MatchNeighbours next={neighbours.next} previous={neighbours.previous} />
      </Page.Cell>
      <Page.Cell area="source">
        <ResultCredit data={data} goals={goals} match={match} />
      </Page.Cell>
    </Page.Main>
  )

  return { cards, page }
}

/** The result and the scorers, in the shape of the header of a page of a report. */
function headerDataOf(match: ScheduledMatch['match'], goals: ResultGoal[], now: Date): MatchPageData {
  return {
    afterNinety:
      match.afterNinetyFor !== null && match.afterNinetyAgainst !== null
        ? { against: match.afterNinetyAgainst, for: match.afterNinetyFor }
        : null,
    cards: [],
    // There is no report, so there is nothing to fill in and no notice says so.
    complete: true,
    extraTime: match.extraTime,
    facts: [],
    formationOursDerived: false,
    formations: { opponent: null, ours: null },
    goals: goals.map((goal) => ({
      assistId: null,
      minute: goal.minute,
      ours: goal.ours,
      ownGoal: goal.ownGoal,
      penalty: goal.penalty,
      playerId: null,
      scorerName: nameOfPlayer(goal.sourceName, {
        familyName: goal.familyName,
        familyNamePrefix: goal.familyNamePrefix,
        givenName: goal.givenName,
        namesakes: [],
        searchTerm: null,
        seasons: [],
        slug: goal.slug,
      }),
      stoppageMinutes: goal.stoppageMinutes,
    })),
    goalsAgainst: match.goalsAgainst ?? 0,
    goalsFor: match.goalsFor ?? 0,
    home: match.home,
    incidents: [],
    kicks: [],
    meta: <MatchMetaLine meta={matchMeta(match, now, true)} />,
    opponent: match.opponent,
    opponentColour: null,
    opponentComplete: false,
    penalties:
      match.penaltiesFor !== null && match.penaltiesAgainst !== null
        ? { against: match.penaltiesAgainst, for: match.penaltiesFor }
        : null,
    placesUnknown: false,
    players: [],
    substitutions: [],
    withoutReport: true,
  }
}

/**
 * The credit: the pages of Wikipedia of the season, which the results of the card Speelronde
 * come from too, and the archive of the old Fansite when the match comes from it. A match the
 * editors added is named by the sentence about their work, as everywhere (#2566). A match of
 * the list of results (#2725) names the pages it was typed in from instead. A season without
 * a page of Wikipedia has no fold, so a match of the archive then names it in a line.
 */
function ResultCredit({
  data,
  goals,
  match,
}: {
  data: MatchData
  goals: ResultGoal[]
  match: ScheduledMatch['match']
}) {
  const listed = listedCredit(match, goals)

  if (listed.extraPages !== undefined) {
    return <SourceCredit edited={false} pages={[]} season={data.season} {...listed} />
  }

  if (data.pages.length === 0 && match.dataSource === 'oude-fansite') {
    return <Text appearance="meta">Bron: sc Heerenveen Fansite.</Text>
  }

  return <SourceCredit edited={data.edited} pages={data.pages} season={data.season} source={sourceOf([match])} />
}

/** The clubs in the order they are announced, and the score in the same order. */
function summaryOf(match: ScheduledMatch['match']) {
  const [first, second] = homeFirst(match.home, 'sc Heerenveen', match.opponent)
  const score = homeFirst(match.home, match.goalsFor ?? 0, match.goalsAgainst ?? 0).join('–')

  return { day: longDay.format(new Date(`${match.matchDate}T00:00:00Z`)), first, score, second }
}
