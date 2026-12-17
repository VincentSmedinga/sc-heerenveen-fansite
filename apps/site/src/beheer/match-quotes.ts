import type { Database } from '@fansite/db/client'
import type { Match, MatchQuote } from '@fansite/db/schema'

import { matches, matchQuotes } from '@fansite/db/schema'
import { and, asc, count, eq } from 'drizzle-orm'

import type { CheckedQuote } from './quote-form'

import { recordAction } from './audit-log'
import { mostQuotes } from './quote-fields'

// The quotes of forum members at a match, and the link to its thread, in the admin. An editor
// pastes a quote, and we keep only that text with the screen name and the address of the post.
// A change and its row in the log of the admin are one transaction, and the row of the match is
// locked first, so two editors who add at the same moment can't pass the limit.

/** What adding a quote did: it was added, the match has the most already, or it is missing. */
export type AddOutcome = 'added' | 'full' | 'missing'

/** The match an editor opens, with its quotes in the order they were added. */
export type QuoteScreen = { match: Match; quotes: MatchQuote[] }

/** What taking a quote away did: it was removed, or it was not there (gone, or another's). */
export type RemoveOutcome = 'missing' | 'removed'

/** What setting the link to the thread did: it changed, it was so already, or no such match. */
export type ThreadOutcome = 'changed' | 'missing' | 'unchanged'

/**
 * Adds a quote to a match and writes `quote.add` in the log. A match that has three already
 * gets nothing, also when another editor adds at the same time: the row of the match is locked
 * until the transaction ends.
 */
export async function addQuote(
  db: Pick<Database, 'transaction'>,
  userId: number,
  matchId: number,
  quote: CheckedQuote,
  now = new Date(),
): Promise<AddOutcome> {
  return db.transaction(async (transaction) => {
    const [locked] = await transaction
      .select({ id: matches.id })
      .from(matches)
      .where(eq(matches.id, matchId))
      .for('update')

    if (locked === undefined) {
      return 'missing'
    }

    const [held] = await transaction
      .select({ total: count() })
      .from(matchQuotes)
      .where(eq(matchQuotes.matchId, matchId))

    if ((held?.total ?? 0) >= mostQuotes) {
      return 'full'
    }

    await transaction.insert(matchQuotes).values({
      addedAt: now,
      addedBy: userId,
      matchId,
      screenName: quote.screenName,
      text: quote.text,
      url: quote.url,
    })
    await recordAction(transaction, { action: 'quote.add', detail: describeQuote(quote), itemId: matchId, userId }, now)

    return 'added'
  })
}

/** What the log says about a quote, so a quote that is gone can be found. */
export function describeQuote(quote: CheckedQuote) {
  return `${quote.screenName}: "${quote.text}" (${quote.url})`
}

/** The match with this number and its quotes, or undefined for a number no match has. */
export async function findQuoteScreen(db: Pick<Database, 'select'>, id: number): Promise<QuoteScreen | undefined> {
  const [match] = await db.select().from(matches).where(eq(matches.id, id))

  if (match === undefined) {
    return undefined
  }

  const quotes = await db.select().from(matchQuotes).where(eq(matchQuotes.matchId, id)).orderBy(asc(matchQuotes.id))

  return { match, quotes }
}

/**
 * Takes a quote away from a match and writes `quote.remove` in the log with its text, its
 * screen name and its address, so it can be found. A quote of another match, or one that is
 * gone already, changes nothing and writes nothing.
 */
export async function removeQuote(
  db: Pick<Database, 'transaction'>,
  userId: number,
  matchId: number,
  quoteId: number,
  now = new Date(),
): Promise<RemoveOutcome> {
  return db.transaction(async (transaction) => {
    const [quote] = await transaction
      .select()
      .from(matchQuotes)
      .where(and(eq(matchQuotes.id, quoteId), eq(matchQuotes.matchId, matchId)))
      .for('update')

    if (quote === undefined) {
      return 'missing'
    }

    await transaction.delete(matchQuotes).where(eq(matchQuotes.id, quote.id))
    await recordAction(
      transaction,
      { action: 'quote.remove', detail: describeQuote(quote), itemId: matchId, userId },
      now,
    )

    return 'removed'
  })
}

/**
 * Sets, changes or empties (`null`) the link to the forum thread of a match, and writes
 * `forum-thread.set` in the log with the link before and after. A link that is the same as the
 * one stored changes nothing and writes nothing.
 */
export async function setForumThread(
  db: Pick<Database, 'transaction'>,
  userId: number,
  matchId: number,
  thread: null | string,
  now = new Date(),
): Promise<ThreadOutcome> {
  return db.transaction(async (transaction) => {
    const [match] = await transaction
      .select({ forumThread: matches.forumThread })
      .from(matches)
      .where(eq(matches.id, matchId))
      .for('update')

    if (match === undefined) {
      return 'missing'
    }
    if (match.forumThread === thread) {
      return 'unchanged'
    }

    await transaction.update(matches).set({ forumThread: thread }).where(eq(matches.id, matchId))
    await recordAction(
      transaction,
      {
        action: 'forum-thread.set',
        detail: `van ${match.forumThread ?? 'leeg'} naar ${thread ?? 'leeg'}`,
        itemId: matchId,
        userId,
      },
      now,
    )

    return 'changed'
  })
}
