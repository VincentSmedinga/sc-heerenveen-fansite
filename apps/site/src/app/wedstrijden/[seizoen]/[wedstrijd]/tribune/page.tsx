import type { Match } from '@fansite/db/schema'
import type { Metadata } from 'next'

import { Card, CardColumns, CardLink, Heading, Link, Page, Text } from '@fansite/design-system'
import { notFound } from 'next/navigation'
import { cache } from 'react'

import { reasonOf } from '#src/errors'
import { findStoryMatch } from '#src/fans/stories'
import { storyPath } from '#src/fans/stories-form'
import { storyMatchDay, storyMatchName } from '#src/fans/story-match'
import { Story } from '#src/fans/StoryBits'
import { readMatchStories } from '#src/match-stories-read'
import { RemoveStoryLine } from '#src/MatchStoriesCard'
import { pageAreas } from '#src/page-areas'
import { reportAddress } from '#src/report-data'
import { seasonFromSlug } from '#src/seasons'

// The page with every story of fans at one match (#2232), newest first, without pages. It is
// never indexed, and no story is in its title or description.

export const dynamic = 'force-dynamic'

type Params = { seizoen: string; wedstrijd: string }

const longDay = new Intl.DateTimeFormat('nl-NL', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
  weekday: 'long',
  year: 'numeric',
})

const dayOf = ({ matchDate }: Match) => longDay.format(new Date(`${matchDate}T00:00:00Z`))

/** The clubs, the result with the home club first when there is one, and the day. */
function matchLine(match: Match) {
  const { goalsAgainst, goalsFor, home } = match
  const score =
    goalsFor === null || goalsAgainst === null
      ? ''
      : ` ${home ? `${goalsFor}–${goalsAgainst}` : `${goalsAgainst}–${goalsFor}`}`

  return `${storyMatchName(match)}${score}, ${dayOf(match)}`
}

/** The match of the address, undefined when it has no stories page, or that it failed. */
const loadMatch = cache(async (seizoen: string, wedstrijd: string) => {
  const season = seasonFromSlug(seizoen)

  if (season === undefined) {
    return { kind: 'unknown' } as const
  }

  try {
    const match = await findStoryMatch(season, wedstrijd)

    return match === undefined ? ({ kind: 'unknown' } as const) : ({ kind: 'found', match, season } as const)
  } catch (error) {
    console.error(`Could not read the match of the stories at ${seizoen}/${wedstrijd}: ${reasonOf(error)}`)

    return { kind: 'error' } as const
  }
})

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { seizoen, wedstrijd } = await params
  const loaded = await loadMatch(seizoen, wedstrijd)
  const title =
    loaded.kind === 'found'
      ? `Van de tribune: ${storyMatchName(loaded.match)}, ${storyMatchDay(loaded.match)}`
      : 'Van de tribune'

  return { robots: { index: false }, title }
}

export default async function MatchStoriesPage({ params }: { params: Promise<Params> }) {
  const { seizoen, wedstrijd } = await params
  const loaded = await loadMatch(seizoen, wedstrijd)

  if (loaded.kind === 'unknown') {
    notFound()
  }

  const stories = loaded.kind === 'found' ? await readMatchStories(loaded.match.id) : undefined
  const clubSlug = wedstrijd.slice('yyyy-mm-dd-'.length)
  const write = storyPath(seizoen, wedstrijd)

  return (
    <Page.Main areas={pageAreas({ main: stories === undefined ? ['stories'] : ['stories', 'write'] })}>
      <Page.Cell area="head">
        {loaded.kind === 'found' ? (
          <Text>
            <Link href={reportAddress(loaded.season, loaded.match.matchDate, clubSlug)} icon="arrow-left">
              Terug naar de wedstrijd
            </Link>
          </Text>
        ) : null}
        <Heading level={1}>Van de tribune</Heading>
        {loaded.kind === 'found' ? <Text>{matchLine(loaded.match)}</Text> : null}
      </Page.Cell>
      {stories === undefined ? (
        <Page.Cell area="stories">
          <Card as="div">
            <Text>De verhalen kunnen we nu niet laten zien. Probeer het later nog eens.</Text>
          </Card>
        </Page.Cell>
      ) : (
        <>
          <Page.Cell area="stories">
            {stories.length === 0 ? (
              <Card as="div">
                <Text>Nog geen verhalen bij deze wedstrijd.</Text>
              </Card>
            ) : (
              // Two columns of cards where there is room, with grid lanes where the browser
              // knows them. The order in the code, the newest first, is the order of reading.
              <CardColumns>
                {stories.map((story) => (
                  <Card as="div" key={story.id}>
                    <Story screenName={story.screenName} submittedAt={story.submittedAt} text={story.text} />
                  </Card>
                ))}
              </CardColumns>
            )}
          </Page.Cell>
          <Page.Cell area="write">
            <CardLink href={write}>{stories.length === 0 ? 'Schrijf het eerste' : 'Schrijf zelf een verhaal'}</CardLink>
            {stories.length === 0 ? null : <RemoveStoryLine />}
          </Page.Cell>
        </>
      )}
    </Page.Main>
  )
}
