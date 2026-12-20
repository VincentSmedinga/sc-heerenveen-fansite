import { redirect } from 'next/navigation'

import type { StoryAbout } from './story-subject'

import { getDatabase } from '../database'
import { saveStory } from './stories'
import { storyFieldId, type StoryFormState, type StoryNotice } from './stories-form'
import { cleanStory, storyError } from './story-text'

/**
 * What the form of a story at a match or a player does after its action checked the session and
 * what the story is about. It returns the state the form shows when the text is wrong or the
 * limit of the day is reached, and goes back to the page at `path` with a notice otherwise. A
 * blocked account goes to the page that says so.
 */
export async function sendStory(
  path: string,
  supporterId: number,
  about: StoryAbout,
  mode: 'change' | 'create',
  formData: FormData,
): Promise<StoryFormState> {
  const sent = formData.get(storyFieldId)
  const value = typeof sent === 'string' ? sent : ''
  const text = cleanStory(value)
  const error = storyError(text)

  if (error !== undefined) {
    return { error, value }
  }

  const result = await saveStory(getDatabase().db, {
    ...about,
    mode,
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
