// The page of a match of the list of results (#2725) that has no report: the clubs, the score
// and the scorers, the match before and after it, and the sources. There is no line-up and no
// course, so one sentence says so. It is at the address of the match, so a report that comes
// later takes the address over (see `ReportPage`).

import type { ScheduledMatch } from '@fansite/db/match-reports'
import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Card, Link, MatchNeighbours, Page, Text } from '@fansite/design-system'
import { homeFirst } from '@fansite/design-system/score'
import { cache } from 'react'

import { listedCredit } from '#src/listed-result-credit'
import { matchMeta } from '#src/match-format'
import { MatchMetaLine } from '#src/match-meta-line'
import { getMatchNeighbours } from '#src/match-neighbours'
import { MatchPageHeader } from '#src/MatchPageView'
import { SourceCredit } from '#src/MatchViews'
import { seasonPageMetadata } from '#src/metadata'
import { pageAreas } from '#src/page-areas'
import { getResultGoals, reportAddress } from '#src/report-data'
import { nameOfPlayer } from '#src/report-view'
import { matchesPath } from '#src/season-page'
import { seasonAddress } from '#src/seasons'
import { readStories } from '#src/stories-read'
import { TribuneCard } from '#src/TribuneCard'

const longDay = new Intl.DateTimeFormat('nl-NL', { dateStyle: 'long', timeZone: 'UTC' })

const goalsOf = cache(getResultGoals)

/** The title and the description of the page. It has little on it, so it is not indexed. */
export function resultMetadata(season: string, { clubSlug, match }: ScheduledMatch): Metadata {
  const { day, first, score, second } = summaryOf(match)

  return {
    ...seasonPageMetadata(matchesPath, reportAddress(season, match.matchDate, clubSlug), {
      description: `${first} – ${second} op ${day}, ${match.competition}: de uitslag was ${score}.`,
      title: `${first} ${score} ${second}, ${day}`,
    }),
    robots: { index: false },
  }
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
}) {
  const now = new Date()
  const [goals, neighbours, stories] = await Promise.all([
    goalsOf(match.id),
    getMatchNeighbours(match.id, now),
    readStories({ matchId: match.id }),
  ])
  const goalsFor = match.goalsFor ?? 0
  const goalsAgainst = match.goalsAgainst ?? 0

  return (
    <Page.Main
      areas={pageAreas({
        main: ['text', ...(stories === undefined ? [] : ['tribune']), 'neighbours', 'source'],
      })}
    >
      <Page.Cell area="head">
        <Text>
          <Link href={seasonAddress(matchesPath, season, seasonOf(now))} icon="arrow-left">
            {`Wedstrijden ${season}`}
          </Link>
        </Text>
        <MatchPageHeader
          data={{
            afterNinety: null,
            cards: [],
            complete: true,
            extraTime: false,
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
            goalsAgainst,
            goalsFor,
            home: match.home,
            incidents: [],
            kicks: [],
            meta: <MatchMetaLine meta={matchMeta(match, now, true)} />,
            opponent: match.opponent,
            opponentColour: null,
            opponentComplete: false,
            penalties: null,
            placesUnknown: false,
            players: [],
            substitutions: [],
          }}
        />
      </Page.Cell>
      <Page.Cell area="text">
        <Card aria-label="Verslag">
          <Text>Van deze wedstrijd hebben we geen opstellingen en geen verslag.</Text>
        </Card>
      </Page.Cell>
      {stories === undefined ? null : (
        <Page.Cell area="tribune">
          <TribuneCard place={{ season: seizoen, slug }} stories={stories} />
        </Page.Cell>
      )}
      <Page.Cell area="neighbours">
        <MatchNeighbours next={neighbours.next} previous={neighbours.previous} />
      </Page.Cell>
      <Page.Cell area="source">
        <SourceCredit edited={false} pages={[]} season={season} {...listedCredit(match, goals)} />
      </Page.Cell>
    </Page.Main>
  )
}

/** The clubs in the order they are announced, and the score in the same order. */
function summaryOf(match: ScheduledMatch['match']) {
  const [first, second] = homeFirst(match.home, 'sc Heerenveen', match.opponent)
  const score = homeFirst(match.home, match.goalsFor ?? 0, match.goalsAgainst ?? 0).join('–')

  return { day: longDay.format(new Date(`${match.matchDate}T00:00:00Z`)), first, score, second }
}
