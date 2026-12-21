'use server'

import { notFound, redirect } from 'next/navigation'

import { getDatabase } from '#src/database'
import { requireSupporter } from '#src/fans/require-supporter'
import { signUpPaths } from '#src/fans/sign-up-form'
import { deleteStory, findOwnPlayerStory } from '#src/fans/stories'
import { playerStoryPath, type StoryFormState } from '#src/fans/stories-form'
import { sendStory } from '#src/fans/story-send'
import { loadPlayerPage } from '#src/player-page'

// The actions of the story at a player (#2233). Each checks the session first. The name in the
// address comes with the form, so each action looks the player up again, and writes only for a
// player with a page. A player renamed since the form was opened goes on under the name of now.

/**
 * Deletes the story of the fan, from the page "Verhaal verwijderen?". A blocked account can do
 * it too, and it works when the player has no page any more. The page of the story is gone then
 * too, so the fan goes to Mijn account.
 */
export async function deletePlayerStoryAction(slug: string) {
  const { supporterId } = await requireSupporter({ blocked: 'allow', from: playerStoryPath(slug) })
  const { db } = getDatabase()
  const player = await findPlayer(slug)

  if (player !== undefined) {
    await deleteStory(db, supporterId, { personId: player.personId })
    redirect(`${playerStoryPath(player.slug)}?melding=verwijderd`)
  }

  const story = await findOwnPlayerStory(db, supporterId, slug)

  if (story?.subject.kind === 'player') {
    await deleteStory(db, supporterId, { personId: story.subject.personId })
  }

  redirect(`${signUpPaths.account}?melding=verhaal-verwijderd`)
}

/** Sends or changes the story of the fan at the player, see `sendStory`. */
export async function savePlayerStoryAction(
  slug: string,
  mode: 'change' | 'create',
  _previous: StoryFormState,
  formData: FormData,
): Promise<StoryFormState> {
  const { supporterId } = await requireSupporter({ from: playerStoryPath(slug) })
  const player = await findPlayer(slug)

  if (player === undefined) {
    notFound()
  }

  return sendStory(
    playerStoryPath(player.slug),
    supporterId,
    { personId: player.personId },
    mode === 'change' ? 'change' : 'create',
    formData,
  )
}

/** The player of the name in the address, also of an old one, or undefined. */
async function findPlayer(slug: string) {
  const loaded = await loadPlayerPage(slug)

  if (loaded.kind === 'error') {
    throw new Error(`Could not read the player of a story: ${loaded.reason}`)
  }
  if (loaded.kind === 'unknown') {
    return undefined
  }
  if (loaded.kind === 'found') {
    return loaded.page
  }

  const moved = await loadPlayerPage(loaded.slug)

  return moved.kind === 'found' ? moved.page : undefined
}
