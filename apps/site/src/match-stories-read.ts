import { getDatabase } from '#src/database'
import { reasonOf } from '#src/errors'
import { listPublicStories, type PublicStory } from '#src/fans/stories'

/**
 * The stories of fans at a match for its pages (#2232), or undefined when they could not be
 * read, so the page stays as it is. The reading is not cached: an approved story is there at
 * once, and the story of an account that is blocked is gone at once.
 */
export async function readMatchStories(matchId: number): Promise<PublicStory[] | undefined> {
  try {
    return await listPublicStories(getDatabase().db, matchId)
  } catch (error) {
    console.error(`Could not read the stories of match ${matchId}: ${reasonOf(error)}`)

    return undefined
  }
}
