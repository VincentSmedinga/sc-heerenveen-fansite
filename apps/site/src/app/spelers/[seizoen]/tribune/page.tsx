import type { Metadata } from 'next'

import { notFound, permanentRedirect } from 'next/navigation'

import { AllStoriesPage } from '#src/AllStories'
import { allPlayerStoriesPath, playerStoryPath } from '#src/fans/stories-form'
import { logFailedPart } from '#src/part-failure'
import { playerAddress } from '#src/player-address'
import { loadPlayerPage } from '#src/player-page'
import { isSeasonAddress } from '#src/season-page'
import { readStories } from '#src/stories-read'

// The page with every story of fans at one player (#2233), newest first, without pages. It is
// never indexed, and no story is in its title or description. The folder is named after the
// season, like the page of the player it stands under: only a player has this page.

export const dynamic = 'force-dynamic'

type Params = { seizoen: string }

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const player = await load((await params).seizoen)

  return { robots: { index: false }, title: player === undefined ? 'Fan ’e tribune' : `Fan ’e tribune: ${player.name}` }
}

export default async function PlayerStoriesPage({ params }: { params: Promise<Params> }) {
  const part = (await params).seizoen
  const player = await load(part)

  return (
    <AllStoriesPage
      back={player === undefined ? undefined : { href: playerAddress(player.slug), label: 'Terug naar de speler' }}
      line={player?.name}
      nothing="Nog geen stukjes bij deze speler."
      stories={player === undefined ? undefined : await readStories({ personId: player.personId })}
      write={playerStoryPath(part)}
    />
  )
}

/** The player of the address. An old name leads on to the address of now. */
async function load(part: string) {
  if (isSeasonAddress(part)) {
    notFound()
  }

  const loaded = await loadPlayerPage(part)

  if (loaded.kind === 'unknown') {
    notFound()
  }
  if (loaded.kind === 'moved') {
    permanentRedirect(allPlayerStoriesPath(loaded.slug))
  }
  if (loaded.kind === 'error') {
    logFailedPart(`Could not read the player of the stories at ${part}: ${loaded.reason}`)

    return undefined
  }

  return loaded.page
}
