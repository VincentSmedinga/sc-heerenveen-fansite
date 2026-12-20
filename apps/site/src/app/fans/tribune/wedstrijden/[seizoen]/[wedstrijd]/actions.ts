'use server'

import { notFound, redirect } from 'next/navigation'

import { getDatabase } from '#src/database'
import { requireSupporter } from '#src/fans/require-supporter'
import { signUpPaths } from '#src/fans/sign-up-form'
import { deleteStory, findOwnStory, findStoryMatch, saveStory } from '#src/fans/stories'
import { storyFieldId, type StoryFormState, type StoryNotice, storyPath } from '#src/fans/stories-form'
import { cleanStory, storyError } from '#src/fans/story-text'
import { seasonFromSlug } from '#src/seasons'

// The actions of the story at a match (#2230). Each checks the session first. The season and
// the match come with the form, so each action looks them up again and writes only for a match
// that has begun and has a page.

/**
 * Deletes the story of the fan, from the page "Verhaal verwijderen?". A blocked account can do
 * it too, and it works when the match has no page any more. The page of the story is gone then
 * too, so the fan goes to Mijn account.
 */
export async function deleteStoryAction(seasonSlug: string, matchSlug: string) {
  const path = storyPath(seasonSlug, matchSlug)
  const { supporterId } = await requireSupporter({ blocked: 'allow', from: path })
  const { db } = getDatabase()
  const season = seasonFromSlug(seasonSlug)
  const story = season === undefined ? undefined : await findOwnStory(db, supporterId, season, matchSlug)

  if (story !== undefined) {
    await deleteStory(db, supporterId, story.match.id)
  }

  if (season === undefined || (await findStoryMatch(season, matchSlug)) === undefined) {
    redirect(`${signUpPaths.account}?melding=verhaal-verwijderd`)
  }

  redirect(`${path}?melding=verwijderd`)
}

/**
 * Sends or changes the story of the fan. It returns the state the form shows when the text is
 * wrong or the limit of the day is reached, and goes back to the page with a notice otherwise.
 * A blocked account goes to the page that says so.
 */
export async function saveStoryAction(
  seasonSlug: string,
  matchSlug: string,
  mode: 'change' | 'create',
  _previous: StoryFormState,
  formData: FormData,
): Promise<StoryFormState> {
  const path = storyPath(seasonSlug, matchSlug)
  const { supporterId } = await requireSupporter({ from: path })
  const season = seasonFromSlug(seasonSlug)
  const match = season === undefined ? undefined : await findStoryMatch(season, matchSlug)

  if (match === undefined) {
    notFound()
  }

  const sent = formData.get(storyFieldId)
  const value = typeof sent === 'string' ? sent : ''
  const text = cleanStory(value)
  const error = storyError(text)

  if (error !== undefined) {
    return { error, value }
  }

  const result = await saveStory(getDatabase().db, {
    matchId: match.id,
    mode: mode === 'change' ? 'change' : 'create',
    supporterId,
    text,
  })

  if (result === 'limited') {
    return { failure: 'limited', value }
  }

  if (result === 'blocked') {
    // Blocked between the check above and the write: the page says so.
    redirect(path)
  }

  const notices: Record<typeof result, StoryNotice> = {
    exists: 'bestond',
    saved: 'ingestuurd',
    unchanged: 'gelijk',
  }

  redirect(`${path}?melding=${notices[result]}`)
}
