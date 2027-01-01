import type { Database } from '@fansite/db/client'

import { matches, matchQuotes } from '@fansite/db/schema'
import { asc, eq } from 'drizzle-orm'

import type { MatchQuotes } from '#src/MatchQuotesCard'

import { forumPrefix, mostQuotes } from '#src/beheer/quote-fields'
import { getDatabase } from '#src/database'
import { reasonOf } from '#src/errors'

import { logFailedPart } from './part-failure'

// The quotes of forum members of a match for its page (#2188), read from what an editor
// entered (#2187). The card is in `MatchQuotesCard.tsx`.

/**
 * The quotes of a match and the link to its thread, or undefined when there is no quote: a
 * match without a quote shows no card, not even an empty one. Only what has a source counts: a
 * quote without the address of its post on the forum is left out, and so is a thread whose
 * address is not the forum's. At most `mostQuotes` quotes are shown. The reading is not
 * cached, so a quote that an editor takes away is gone from the page at once.
 */
export async function loadMatchQuotes(db: Pick<Database, 'select'>, matchId: number): Promise<MatchQuotes | undefined> {
  const rows = await db
    .select({ screenName: matchQuotes.screenName, text: matchQuotes.text, url: matchQuotes.url })
    .from(matchQuotes)
    .where(eq(matchQuotes.matchId, matchId))
    .orderBy(asc(matchQuotes.id))
  const quotes = rows.filter(({ url }) => isForumAddress(url)).slice(0, mostQuotes)

  if (quotes.length === 0) {
    return undefined
  }

  const [match] = await db.select({ forumThread: matches.forumThread }).from(matches).where(eq(matches.id, matchId))
  const thread = match?.forumThread ?? null

  return { quotes, thread: thread !== null && isForumAddress(thread) ? thread : null }
}

/** The card for a page of a match, or nothing. A failed reading leaves it out and logs it. */
export async function readMatchQuotes(matchId: number) {
  try {
    return await loadMatchQuotes(getDatabase().db, matchId)
  } catch (error) {
    logFailedPart(`Could not read the quotes of match ${matchId}: ${reasonOf(error)}`)

    return undefined
  }
}

/** Whether an address is one on our own forum, as an editor can enter it. */
const isForumAddress = (address: string) => address.startsWith(forumPrefix) && address.length > forumPrefix.length
