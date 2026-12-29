import type { ScheduledMatch } from '@fansite/db/match-records'
import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Card, Link, type MatchHeaderFact, MatchNeighbours, Page, Text, Time } from '@fansite/design-system'
import { cache } from 'react'

import { reasonOf } from '#src/errors'
import { matchMoment } from '#src/match-format'
import { readMatchHeadToHead } from '#src/match-head-to-head'
import { getMatchNeighbours } from '#src/match-neighbours'
import { readMatchReport } from '#src/match-report-read'
import { PreviewHeader } from '#src/MatchPreviewViews'
import { MatchReportCard } from '#src/MatchReportCard'
import { seasonPageMetadata } from '#src/metadata'
import { pageAreas } from '#src/page-areas'
import { type PageContent, withoutCards } from '#src/page-cards'
import { getUnrecordedMatch, recordAddress } from '#src/record-data'
import { matchesPath } from '#src/season-page'
import { seasonAddress, seasonFromSlug } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { readStories } from '#src/stories-read'
import { TribuneCard } from '#src/TribuneCard'

import { headToHeadCard } from './match-page-parts'
import { resultMetadata, ResultPage } from './result-page'

// The page of a match without a record. A match that was played and has no known result
// (`result_unknown`, #1622) has the clubs, the day and the words "Uitslag onbekend", with the
// match before and after it: no score, half-time, goals or line-up. A played match with a
// result
// has `ResultPage` (#2744). The page stays at the address of the match, so a record that comes
// later takes the address over (see `RecordPage`).

const longDay = new Intl.DateTimeFormat('nl-NL', { dateStyle: 'long', timeZone: 'UTC' })

/** The match of the address, or undefined when it is not one without a result. */
const loadUnknown = cache(async (seizoen: string, wedstrijd: string) => {
  const season = seasonFromSlug(seizoen)
  const found = season === undefined ? undefined : await getUnrecordedMatch(season, wedstrijd)

  return season === undefined || found === undefined ? undefined : { found, season }
})

/** The two clubs in the order they are announced, the home club first. */
const clubsOf = (match: ScheduledMatch['match']) =>
  match.home ? ['sc Heerenveen', match.opponent] : [match.opponent, 'sc Heerenveen']

/** The title and the description of the page, never indexed, or undefined for another match. */
export async function unknownResultMetadata(seizoen: string, wedstrijd: string): Promise<Metadata | undefined> {
  const loaded = await loadUnknown(seizoen, wedstrijd)

  if (loaded === undefined) {
    return undefined
  }

  const { clubSlug, match } = loaded.found

  if (match.status === 'played') {
    return resultMetadata(loaded.season, loaded.found)
  }

  const [first, second] = clubsOf(match)
  const day = longDay.format(new Date(`${match.matchDate}T00:00:00Z`))

  return {
    ...seasonPageMetadata(matchesPath, recordAddress(loaded.season, match.matchDate, clubSlug), {
      description: `${first} – ${second} op ${day}, ${match.competition}: de uitslag is onbekend.`,
      title: `${first} – ${second}, ${day}: uitslag onbekend`,
    }),
    // Never indexed: the page has nothing but the day and the clubs.
    robots: { index: false },
  }
}

/**
 * The page of a match without a record. A match with a result has `ResultPage`. One without has
 * the header with "Uitslag onbekend", one sentence that says what we miss, and the match before
 * and after it. Returns undefined when the address is not the one of such a match.
 */
export async function UnknownResultPage({
  season: seizoen,
  slug,
}: {
  season: string
  slug: string
}): Promise<PageContent | undefined> {
  const loaded = await loadUnknown(seizoen, slug)

  if (loaded === undefined) {
    return undefined
  }

  const { match } = loaded.found

  // A played match has its score (#2744).
  if (match.status === 'played') {
    return ResultPage({ found: loaded.found, season: loaded.season, seizoen, slug })
  }

  const now = new Date()
  let loadedParts

  try {
    loadedParts = await Promise.all([getMatchNeighbours(match.id, now), readMatchReport(match.id)])
  } catch (error) {
    console.error(`Could not read the match for ${matchesPath}/${seizoen}/${slug}: ${reasonOf(error)}`)

    return withoutCards(<ServerError retryHref={`${matchesPath}/${seizoen}/${slug}`} />)
  }

  const [neighbours, report] = loadedParts
  // This match has been played, so a fan can write a story at it (#2232).
  const stories = await readStories({ matchId: match.id })
  const [first, second] = clubsOf(match)
  // Without the result, the card Onderling has only its link (#2908).
  const headToHead = await readMatchHeadToHead(match, loaded.found.clubSlug)
  const main = [
    'text',
    ...(stories === undefined ? [] : ['tribune']),
    ...(headToHead === undefined ? [] : ['onderling']),
    'neighbours',
  ]

  return withoutCards(
    <Page.Main areas={pageAreas({ main })}>
      <Page.Cell area="head">
        <Text>
          <Link href={seasonAddress(matchesPath, loaded.season, seasonOf(now))} icon="arrow-left">
            {`Wedstrijden ${loaded.season}`}
          </Link>
        </Text>
        <PreviewHeader
          facts={factsOf(match)}
          home={match.home}
          opponent={match.opponent}
          pill="Uitslag onbekend"
          title={`${first} – ${second}`}
        />
      </Page.Cell>
      <Page.Cell area="text">
        <Card aria-label="Uitslag onbekend">
          <Text>Van deze wedstrijd kennen we de datum en de tegenstander, maar niet de uitslag.</Text>
        </Card>
        {report === undefined ? null : <MatchReportCard report={report} season={match.season} />}
      </Page.Cell>
      {stories === undefined ? null : (
        <Page.Cell area="tribune">
          <TribuneCard place={{ season: seizoen, slug }} stories={stories} />
        </Page.Cell>
      )}
      {headToHead === undefined ? null : (
        <Page.Cell area="onderling">{headToHeadCard(match.opponent, headToHead)}</Page.Cell>
      )}
      <Page.Cell area="neighbours">
        <MatchNeighbours next={neighbours.next} previous={neighbours.previous} />
      </Page.Cell>
    </Page.Main>,
  )
}

/** The facts under the clubs: the competition, the round and the day. */
function factsOf(match: ScheduledMatch['match']): MatchHeaderFact[] {
  const day = matchMoment(match, new Date(), { inHeader: true })

  return [
    { label: 'Competitie', value: match.competition },
    { label: 'Ronde', value: match.round },
    { label: 'Datum', value: <Time dateTime={day.dateTime}>{day.time}</Time> },
  ]
}
