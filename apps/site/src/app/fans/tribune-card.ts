import { getDatabase } from '#src/database'
import { reasonOf } from '#src/errors'
import { tribunePath } from '#src/fans-paths'
import { listStories, type OwnStory } from '#src/fans/stories'
import { isAboutPlayerWithoutPage } from '#src/fans/story-name'

import type { TribuneCardData } from './game-card-data'

// The card of Fan ’e tribune on the page Fans for a supporter who is logged in (#2275). It is
// no game, so it has no tag and no points: it says how many stories the supporter has on the
// site and how many wait for the editors, with the way to write one and to "Je verhalen".

/**
 * The card for a supporter who may write. A blocked account may read and delete what it wrote
 * but writes nothing new, so its card has the link to its stories only. A card that can't be
 * read is logged and left out, so the page goes on.
 */
export async function readTribuneCard(
  supporter: undefined | { disabledAt: Date | null; id: number },
): Promise<TribuneCardData | undefined> {
  if (supporter === undefined) {
    return undefined
  }

  try {
    const stories = await listStories(getDatabase().db, supporter.id)
    const own = { href: `${tribunePath}#je-verhalen`, label: 'Je verhalen' }

    return {
      action: supporter.disabledAt === null ? { href: tribunePath, label: 'Schrijf een verhaal' } : own,
      game: 'tribune',
      heading: 'Fan ’e tribune',
      lines: storyLines(stories),
      ...(supporter.disabledAt === null ? { more: own } : {}),
    }
  } catch (error) {
    console.error(`Could not read the stories for the page Fans: ${reasonOf(error)}`)

    return undefined
  }
}

/** "Je hebt 2 verhalen op de site. 1 wacht op de redactie." */
export function storyLines(stories: readonly Pick<OwnStory, 'status' | 'subject'>[]) {
  const approved = stories.filter((story) => story.status === 'approved')
  // A story about a player without a page is not on the site (issue 2420).
  const onSite = approved.filter((story) => !isAboutPlayerWithoutPage(story.subject)).length
  const waiting = stories.filter((story) => story.status === 'waiting').length
  const noun = (count: number) => (count === 1 ? 'verhaal' : 'verhalen')

  if (approved.length === 0 && waiting === 0) {
    return ['Je hebt nog geen verhaal geschreven. Dat kan bij een wedstrijd of een speler.']
  }

  return [
    `${onSite === 0 ? 'Je hebt nog geen verhaal op de site.' : `Je hebt ${onSite} ${noun(onSite)} op de site.`}${
      waiting === 0 ? '' : ` ${waiting} ${waiting === 1 ? 'wacht' : 'wachten'} op de redactie.`
    }`,
  ]
}
