// The page of a played match without a record (#2744): the clubs, the score and the scorers,
// the cards of the fans, the facts and the other results of the round, the match before and
// after it, and the sources. There is no line-up and no course, so one sentence says so. The
// written report of the old fansite stands under it, when there is one. It is at the address
// of the match, so a record that comes later takes the address over (see `RecordPage`).

import type { ResultGoal, ScheduledMatch } from '@fansite/db/match-records'
import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Card, Link, MatchNeighbours, Page, RoundResults, Text } from '@fansite/design-system'
import { homeFirst } from '@fansite/design-system/score'
import { cache } from 'react'

import type { MatchPageData } from '#src/match-page'
import type { PageContent } from '#src/page-cards'

import { centenaryBookSentence } from '#src/centenary-book-credit'
import { reasonOf } from '#src/errors'
import { listedCredit } from '#src/listed-result-credit'
import { afterNinetyText, matchMeta } from '#src/match-format'
import { type MatchHeadToHead, readMatchHeadToHead } from '#src/match-head-to-head'
import { MatchMetaLine } from '#src/match-meta-line'
import { getMatchNeighbours } from '#src/match-neighbours'
import { readMatchReport } from '#src/match-report-read'
import { sourceOf } from '#src/match-sources'
import { getMatchData, type MatchData } from '#src/matches'
import { MatchFactsCard, MatchPageHeader } from '#src/MatchPageView'
import { MatchReportCard } from '#src/MatchReportCard'
import { SourceCredit } from '#src/MatchViews'
import { seasonPageMetadata } from '#src/metadata'
import { withoutCards } from '#src/page-cards'
import { getResultGoals, recordAddress } from '#src/record-data'
import { nameOfPlayer } from '#src/record-view'
import { matchesPath } from '#src/season-page'
import { seasonAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { readStories } from '#src/stories-read'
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

const longDay = new Intl.DateTimeFormat('nl-NL', { dateStyle: 'long', timeZone: 'UTC' })

const goalsOf = cache(getResultGoals)

/**
 * The title and the description of the page: the clubs, the score, the day and the competition.
 */
export function resultMetadata(season: string, { clubSlug, match }: ScheduledMatch): Metadata {
  const { day, first, score, second } = summaryOf(match)
  const { after, shootOut } = afterNinetyText(match)

  return seasonPageMetadata(matchesPath, recordAddress(season, match.matchDate, clubSlug), {
    description: `${first} – ${second} op ${day}, ${match.competition}: de uitslag was ${score}${after}.${shootOut === '' ? '' : ` ${shootOut}`}`,
    title: `${first} ${score} ${second}, ${day}`,
  })
}

export async function ResultPage({
  found: { clubSlug, match },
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
      readMatchReport(match.id),
    ])
  } catch (error) {
    console.error(`Could not read the match for ${matchesPath}/${seizoen}/${slug}: ${reasonOf(error)}`)

    return withoutCards(<ServerError retryHref={`${matchesPath}/${seizoen}/${slug}`} />)
  }

  const [goals, neighbours, data, report] = loaded
  const [round, stories, { cards: supporters }, headToHead] = await Promise.all([
    readRoundResults(match, data),
    readStories({ matchId: match.id }),
    readFanCards(match, new Map()),
    readMatchHeadToHead(match, clubSlug),
  ])
  const facts = factsOf(match)
  const { fans, side } = matchCards({
    facts: facts.length === 0 ? null : <MatchFactsCard facts={facts} />,
    headToHead: headToHeadCard(match.opponent, headToHead),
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
    supporters,
    tribune: stories === undefined ? null : <TribuneCard place={{ season: seizoen, slug }} stories={stories} />,
  })
  // The links of the bar, in the order of a phone.
  const cards = [
    ...(fans?.cards ?? []),
    ...(report === undefined ? [] : [{ id: 'verslag', label: 'Verslag' }]),
    ...(side?.cards ?? []),
  ]

  const page = (
    <Page.Main areas={areasOf({ fans: fans !== null, side: side !== null })} columns="wide-main">
      <Page.Cell area="head">
        <Text>
          <Link href={seasonAddress(matchesPath, season, seasonOf(now))} icon="arrow-left">
            {`Wedstrijden ${season}`}
          </Link>
        </Text>
        <MatchPageHeader data={headerDataOf(match, goals, now)} />
      </Page.Cell>
      {fans === null ? null : (
        <Page.Section area="fans" aria-label="Van de fans">
          {fans.node}
        </Page.Section>
      )}
      <Page.Cell area="main">
        <Card as="div">
          <Text>
            {report === undefined
              ? 'Van deze wedstrijd hebben we geen opstellingen en geen andere wedstrijdgegevens.'
              : 'Van deze wedstrijd hebben we geen opstellingen.'}
          </Text>
        </Card>
        {report === undefined ? null : <MatchReportCard report={report} season={match.season} />}
      </Page.Cell>
      {side === null ? null : <Page.Cell area="side">{side.node}</Page.Cell>}
      <Page.Cell area="neighbours">
        <MatchNeighbours next={neighbours.next} previous={neighbours.previous} />
      </Page.Cell>
      <Page.Cell area="source">
        <ResultCredit data={data} goals={goals} headToHead={headToHead} match={match} />
      </Page.Cell>
    </Page.Main>
  )

  return { cards, page }
}

/** The result and the scorers, in the shape of the header of a page of a record. */
function headerDataOf(match: ScheduledMatch['match'], goals: ResultGoal[], now: Date): MatchPageData {
  return {
    afterNinety:
      match.afterNinetyFor !== null && match.afterNinetyAgainst !== null
        ? { against: match.afterNinetyAgainst, for: match.afterNinetyFor }
        : null,
    cards: [],
    // There is no record, so there is nothing to fill in and no notice says so.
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
    withoutRecord: true,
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
  headToHead,
  match,
}: {
  data: MatchData
  goals: ResultGoal[]
  headToHead: MatchHeadToHead | undefined
  match: ScheduledMatch['match']
}) {
  const listed = listedCredit(match, goals)
  const counted = headToHeadCredit(match, data.season, headToHead)

  if (listed.extraPages !== undefined) {
    return (
      <SourceCredit
        edited={match.editorEntered || counted.edited}
        pages={counted.pages}
        season={data.season}
        {...listed}
        source={counted.source}
      />
    )
  }

  const pages = [...data.pages, ...counted.pages]

  const own = sourceOf([match])

  if (pages.length === 0 && (own.archive || own.book)) {
    return (
      <>
        {own.archive ? <Text appearance="meta">Bron: sc Heerenveen Fansite.</Text> : null}
        {own.book ? <Text appearance="meta">{centenaryBookSentence}</Text> : null}
      </>
    )
  }

  return (
    <SourceCredit
      edited={match.editorEntered || counted.edited}
      pages={pages}
      season={data.season}
      source={counted.source}
    />
  )
}

/** The clubs in the order they are announced, and the score in the same order. */
function summaryOf(match: ScheduledMatch['match']) {
  const [first, second] = homeFirst(match.home, 'sc Heerenveen', match.opponent)
  const score = homeFirst(match.home, match.goalsFor ?? 0, match.goalsAgainst ?? 0).join('–')

  return { day: longDay.format(new Date(`${match.matchDate}T00:00:00Z`)), first, score, second }
}
