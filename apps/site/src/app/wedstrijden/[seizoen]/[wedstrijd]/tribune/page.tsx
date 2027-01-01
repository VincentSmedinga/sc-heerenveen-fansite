import type { Match } from '@fansite/db/schema'
import type { Metadata } from 'next'

import { homeFirst } from '@fansite/design-system/score'
import { notFound } from 'next/navigation'
import { cache } from 'react'

import { seasonsCredit } from '#src/all-seasons-credit'
import { AllStoriesPage } from '#src/AllStories'
import { reasonOf } from '#src/errors'
import { findStoryMatch } from '#src/fans/stories'
import { storyPath } from '#src/fans/stories-form'
import { storyMatchDay, storyMatchName } from '#src/fans/story-match'
import { logFailedPart } from '#src/part-failure'
import { recordAddress } from '#src/record-data'
import { seasonFromSlug } from '#src/seasons'
import { readStories } from '#src/stories-read'

// The page with every story of fans at one match (#2232), newest first, without pages. It is
// never indexed, and no story is in its title or description.

export const dynamic = 'force-dynamic'

type Params = { seizoen: string; wedstrijd: string }

/** The clubs, the result with the home club first when there is one, and the day. */
function matchLine(match: Match) {
  const { goalsAgainst, goalsFor, home } = match
  const score =
    goalsFor === null || goalsAgainst === null ? '' : ` ${homeFirst(home, goalsFor, goalsAgainst).join('–')}`

  return `${storyMatchName(match)}${score}, ${storyMatchDay(match)}`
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
    logFailedPart(`Could not read the match of the stories at ${seizoen}/${wedstrijd}: ${reasonOf(error)}`)

    return { kind: 'error' } as const
  }
})

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { seizoen, wedstrijd } = await params
  const loaded = await loadMatch(seizoen, wedstrijd)
  const title =
    loaded.kind === 'found'
      ? `Fan ’e tribune: ${storyMatchName(loaded.match)}, ${storyMatchDay(loaded.match)}`
      : 'Fan ’e tribune'

  return { robots: { index: false }, title }
}

export default async function MatchStoriesPage({ params }: { params: Promise<Params> }) {
  const { seizoen, wedstrijd } = await params
  const loaded = await loadMatch(seizoen, wedstrijd)

  if (loaded.kind === 'unknown') {
    notFound()
  }

  const found = loaded.kind === 'found' ? loaded : undefined
  const clubSlug = wedstrijd.slice('yyyy-mm-dd-'.length)

  const credit = found === undefined ? null : await seasonsCredit({ seasons: [found.season], squadSeasons: [] })

  return (
    <AllStoriesPage
      back={
        found === undefined
          ? undefined
          : { href: recordAddress(found.season, found.match.matchDate, clubSlug), label: 'Terug naar de wedstrijd' }
      }
      credit={credit}
      line={found === undefined ? undefined : matchLine(found.match)}
      nothing="Nog geen stukjes bij deze wedstrijd."
      stories={found === undefined ? undefined : await readStories({ matchId: found.match.id })}
      write={storyPath(seizoen, wedstrijd)}
    />
  )
}
