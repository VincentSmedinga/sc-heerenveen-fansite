import type { Match } from '@fansite/db/schema'
import type { Metadata } from 'next'

import { dotted, Strong, Text } from '@fansite/design-system'
import { notFound } from 'next/navigation'

import { seasonsCredit } from '#src/all-seasons-credit'
import { getDatabase } from '#src/database'
import { currentSupporter } from '#src/fans/require-supporter'
import { findOwnStory, findStoryMatch } from '#src/fans/stories'
import { stepParameter, storyPath } from '#src/fans/stories-form'
import { storyMatchMoment, storyMatchResult } from '#src/fans/story-match'
import { StoryPageView } from '#src/fans/StoryPageView'
import { reportAddress } from '#src/report-data'
import { seasonFromSlug } from '#src/seasons'

import { deleteStoryAction, saveStoryAction } from './actions'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Jouw verhaal' }

// The page of a fan's own story at one match (#2230), see `StoryPageView`.
export default async function StoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ seizoen: string; wedstrijd: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { seizoen, wedstrijd } = await params
  const season = seasonFromSlug(seizoen)

  if (season === undefined) {
    notFound()
  }

  const supporter = await currentSupporter()
  const { db } = getDatabase()
  const story = supporter === undefined ? undefined : await findOwnStory(db, supporter.id, season, wedstrijd)
  const open = await findStoryMatch(season, wedstrijd)
  // A story that is there is shown, also when the match has no page any more.
  const match = open ?? (story?.subject.kind === 'match' ? story.subject.match : undefined)

  if (match === undefined) {
    notFound()
  }

  const { melding, [stepParameter]: step } = await searchParams
  // The way back goes to the page of the match, which is there for a match with a page.
  const clubSlug = wedstrijd.slice('yyyy-mm-dd-'.length)

  return StoryPageView({
    back:
      open === undefined ? undefined : { href: reportAddress(season, match.matchDate, clubSlug), label: 'Wedstrijd' },
    credit: await seasonsCredit({ seasons: [season], squadSeasons: [] }),
    deleteAction: deleteStoryAction.bind(null, seizoen, wedstrijd),
    intro: <MatchIntro match={match} />,
    kind: 'match',
    melding,
    open: open !== undefined,
    path: storyPath(seizoen, wedstrijd),
    saveAction: (mode) => saveStoryAction.bind(null, seizoen, wedstrijd, mode),
    step,
    story,
    supporter,
  })
}

/** The match at the top of the card: the date and the competition, and the result. */
function MatchIntro({ match }: { match: Match }) {
  return (
    <>
      <Text appearance="meta">{dotted(storyMatchMoment(match))}</Text>
      <Text>
        <Strong>{storyMatchResult(match)}</Strong>
      </Text>
    </>
  )
}
