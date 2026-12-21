import type { Metadata } from 'next'

import { Strong, Text } from '@fansite/design-system'
import { notFound, permanentRedirect } from 'next/navigation'

import { getDatabase } from '#src/database'
import { currentSupporter } from '#src/fans/require-supporter'
import { findOwnPlayerStory } from '#src/fans/stories'
import { playerStoryPath, stepParameter } from '#src/fans/stories-form'
import { StoryPageView } from '#src/fans/StoryPageView'
import { playerAddress } from '#src/player-address'
import { loadPlayerPage } from '#src/player-page'

import { deletePlayerStoryAction, savePlayerStoryAction } from './actions'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Jouw verhaal' }

// The page of a fan's own story at one player of ours (#2233), see `StoryPageView`.
export default async function PlayerStoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ speler: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { speler } = await params
  const loaded = await loadPlayerPage(speler)

  if (loaded.kind === 'moved') {
    permanentRedirect(playerStoryPath(loaded.slug))
  }
  if (loaded.kind === 'error') {
    throw new Error(`Could not read the player of a story: ${loaded.reason}`)
  }

  const supporter = await currentSupporter()
  const story = supporter === undefined ? undefined : await findOwnPlayerStory(getDatabase().db, supporter.id, speler)
  // A story that is there is shown, also when the player has no page any more.
  const open = loaded.kind === 'found' ? loaded.page : undefined
  const name = open?.name ?? (story?.subject.kind === 'player' ? story.subject.name : undefined)

  if (name === undefined) {
    notFound()
  }

  const { melding, [stepParameter]: step } = await searchParams

  return StoryPageView({
    back: open === undefined ? undefined : { href: playerAddress(open.slug), label: 'Terug naar de speler' },
    deleteAction: deletePlayerStoryAction.bind(null, speler),
    intro: (
      <Text>
        <Strong>{name}</Strong>
      </Text>
    ),
    kind: 'player',
    melding,
    open: open !== undefined,
    path: playerStoryPath(speler),
    saveAction: (mode) => savePlayerStoryAction.bind(null, speler, mode),
    step,
    story,
    supporter,
  })
}
