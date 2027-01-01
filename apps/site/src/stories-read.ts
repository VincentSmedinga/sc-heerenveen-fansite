import { getDatabase } from '#src/database'
import { reasonOf } from '#src/errors'
import { listPublicStories, type PublicStory } from '#src/fans/stories'
import { type StoryAbout } from '#src/fans/story-subject'

import { logFailedPart } from './part-failure'

/**
 * The stories of fans at a match or a player for its pages (#2232, #2233), or undefined when
 * they could not be read, so the page stays as it is. The reading is not cached: an approved
 * story is there at once, and the story of an account that is blocked is gone at once.
 */
export async function readStories(about: StoryAbout): Promise<PublicStory[] | undefined> {
  try {
    return await listPublicStories(getDatabase().db, about)
  } catch (error) {
    const what = about.matchId === undefined ? `person ${about.personId}` : `match ${about.matchId}`

    logFailedPart(`Could not read the stories of ${what}: ${reasonOf(error)}`)

    return undefined
  }
}
