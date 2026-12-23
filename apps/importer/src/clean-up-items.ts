import type { Database } from '@fansite/db/client'

import { listLoggedActions } from '@fansite/db/audit-log'
import { problemCode } from '@fansite/db/doubtful-mail'
import { lockEveryHiddenStory, sourcesOfStory } from '@fansite/db/hidden-stories'
import { auditActions, doubtfulMailItems, feeds, hiddenStories, items, sources } from '@fansite/db/schema'
import { and, eq, gte, inArray, isNull, lt, or } from 'drizzle-orm'

// The clean-up of irrelevant stories (issue 2429), a step of the first import of the day. It
// removes rows for good, so it keeps a story whenever there is a doubt: a story goes only when
// every one of its items passes every condition below.

/** How long after the feed last listed an item its story may go. */
export const keepIrrelevantDays = 14

/** How many stories one transaction removes at most, so no lock is held for long. */
export const storiesPerTransaction = 200

export type CleanUpItemsReport = {
  /** The items that were removed. */
  items: number
  /** The code of the error that stopped the clean-up, when one did. */
  problem?: string
  /** The stories they were. */
  stories: number
}

/**
 * A story as the pages see it: the items of one key at the sources of one publisher, or at one
 * source without a publisher. An item without a key is a story of its own.
 */
type Story = { id: number; sourceIds: number[]; threadKey: null | string }

/** The transaction that removes one batch. */
type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/**
 * Removes the stories of which every item is `irrelevant` and was last listed by its feed more
 * than `keepIrrelevantDays` ago. The names of clubs of an item (`item_clubs`) go with it.
 *
 * A story stays when one of its items is `relevant` or `doubtful`, approved or hidden, was in a
 * mail about doubtful items or has a line about it in the log of the admin, and when an editor
 * hid the story. It also stays when one of its items is of a source that is switched off, or of
 * a source with a feed that fails now or listed nothing in the last `keepIrrelevantDays`: such
 * a feed says nothing about what it no longer has.
 *
 * It removes a batch of stories per transaction and looks at each again inside it, with the
 * items locked, so an editor who approves or hides one meanwhile keeps the story. A failure
 * stops the clean-up and is in the report; what was removed before it stays removed. Only the
 * run of the import may call it: it counts on nobody else storing items meanwhile.
 */
export async function cleanUpItems(
  db: Database,
  now: Date,
  { batchSize = storiesPerTransaction }: { batchSize?: number } = {},
): Promise<CleanUpItemsReport> {
  const report: CleanUpItemsReport = { items: 0, stories: 0 }

  try {
    const cutoff = new Date(now.getTime() - keepIrrelevantDays * 24 * 60 * 60 * 1000)
    // Both read once: only the importer changes them, and this is the importer.
    const feedIds = await listListingFeeds(db, cutoff)
    const stories = feedIds.length === 0 ? [] : await listCandidates(db, cutoff, feedIds)

    for (let start = 0; start < stories.length; start += batchSize) {
      const removed = await removeStories(db, stories.slice(start, start + batchSize), cutoff, new Set(feedIds))

      report.items += removed.items
      report.stories += removed.stories
    }
  } catch (error) {
    // The code only: a message of the database can quote a headline.
    report.problem = problemCode(error)
  }

  return report
}

/** The lines of the output of the import. Nothing when there was nothing to remove. */
export function describeCleanUpItems({ items: removed, problem, stories }: CleanUpItemsReport): string[] {
  return [
    ...(removed === 0 ? [] : [`Irrelevant items: ${removed} removed, of ${stories} stories`]),
    ...(problem === undefined ? [] : [`Irrelevant items: warning, clean-up stopped (${problem})`]),
  ]
}

/**
 * The stories with an item that could go, each once. Whether the whole story can is looked at
 * later, inside the transaction that removes it.
 */
async function listCandidates(db: Database, cutoff: Date, feedIds: number[]): Promise<Story[]> {
  const found = await db
    .select({ id: items.id, publisher: sources.publisher, sourceId: items.sourceId, threadKey: items.threadKey })
    .from(items)
    .innerJoin(sources, eq(items.sourceId, sources.id))
    .where(
      and(
        eq(items.relevance, 'irrelevant'),
        isNull(items.approvedAt),
        isNull(items.hiddenAt),
        lt(items.lastSeenAt, cutoff),
        inArray(items.feedId, feedIds),
      ),
    )
    .orderBy(items.id)

  const sourcesOf = new Map<number, number[]>()
  const stories = new Map<string, Story>()

  for (const { id, publisher, sourceId, threadKey } of found) {
    let sourceIds = sourcesOf.get(sourceId)

    if (sourceIds === undefined) {
      sourceIds = await sourcesOfStory(db, { publisher, sourceId })
      sourcesOf.set(sourceId, sourceIds)
    }

    stories.set(storyKey({ id, sourceIds, threadKey }), { id, sourceIds, threadKey })
  }

  return [...stories.values()]
}

/**
 * The stories with an item that could go, each once. Whether the whole story can is looked at
 * later, inside the transaction that removes it.
 */
async function listCandidates(db: Database, cutoff: Date, feedIds: number[]): Promise<Story[]> {
  const found = await db
    .select({ id: items.id, publisher: sources.publisher, sourceId: items.sourceId, threadKey: items.threadKey })
    .from(items)
    .innerJoin(sources, eq(items.sourceId, sources.id))
    .where(
      and(
        eq(items.relevance, 'irrelevant'),
        isNull(items.approvedAt),
        isNull(items.hiddenAt),
        lt(items.lastSeenAt, cutoff),
        inArray(items.feedId, feedIds),
      ),
    )
    .orderBy(items.id)

  const sourcesOf = new Map<number, number[]>()
  const stories = new Map<string, Story>()

  for (const { id, publisher, sourceId, threadKey } of found) {
    let sourceIds = sourcesOf.get(sourceId)

    if (sourceIds === undefined) {
      sourceIds = await sourcesOfStory(db, { publisher, sourceId })
      sourcesOf.set(sourceId, sourceIds)
    }

    stories.set(storyKey({ id, sourceIds, threadKey }), { id, sourceIds, threadKey })
  }

  return [...stories.values()]
}

/**
 * The feeds that may lose items: those of a source that is switched on and of which no feed
 * fails or listed nothing since `cutoff`. An item of such a feed that was last listed before
 * then was left out by a later read that listed others. It looks at every feed of the source,
 * because an item that two of them list is kept under one only.
 */
async function listListingFeeds(db: Database, cutoff: Date) {
  const found = await db
    .select({
      enabled: sources.enabled,
      failures: feeds.failuresInARow,
      id: feeds.id,
      sourceId: feeds.sourceId,
    })
    .from(feeds)
    .innerJoin(sources, eq(feeds.sourceId, sources.id))
  const listed = new Set(
    (await db.selectDistinct({ feedId: items.feedId }).from(items).where(gte(items.lastSeenAt, cutoff))).map(
      (item) => item.feedId,
    ),
  )
  const doubted = new Set(
    found.filter((feed) => !feed.enabled || feed.failures > 0 || !listed.has(feed.id)).map((feed) => feed.sourceId),
  )

  return found.filter((feed) => !doubted.has(feed.sourceId)).map((feed) => feed.id)
}

/**
 * The feeds that may lose items: of a source that is switched on, not failing, and with an item
 * it listed since `cutoff`. An item of such a feed that was last listed before then was left
 * out by a later read that listed others.
 */
async function listListingFeeds(db: Database, cutoff: Date) {
  const found = await db
    .select({ id: feeds.id })
    .from(feeds)
    .innerJoin(sources, eq(feeds.sourceId, sources.id))
    .where(
      and(
        eq(sources.enabled, true),
        eq(feeds.failuresInARow, 0),
        inArray(feeds.id, db.select({ feedId: items.feedId }).from(items).where(gte(items.lastSeenAt, cutoff))),
      ),
    )

  return found.map((feed) => feed.id)
}

/** The numbers of every item of these stories, also of the ones that make a story stay. */
async function listMembers(db: Database, stories: Story[]) {
  const keyed = new Map<string, { keys: string[]; sourceIds: number[] }>()

  for (const { sourceIds, threadKey } of stories) {
    if (threadKey === null) {
      continue
    }

    const scope = sourceIds.join(',')
    const group = keyed.get(scope) ?? { keys: [], sourceIds }

    group.keys.push(threadKey)
    keyed.set(scope, group)
  }

  const singles = stories.filter((story) => story.threadKey === null).map((story) => story.id)
  const conditions = [
    ...(singles.length === 0 ? [] : [inArray(items.id, singles)]),
    ...[...keyed.values()].map(({ keys, sourceIds }) =>
      and(inArray(items.sourceId, sourceIds), inArray(items.threadKey, keys)),
    ),
  ]
  const found = await db
    .select({ id: items.id })
    .from(items)
    .where(or(...conditions))

  return found.map((item) => item.id)
}

/** Of these items, the ones a mail about doubtful items had or the log of the admin names. */
async function listTouched(transaction: Transaction, ids: number[]) {
  const mailed = await transaction
    .select({ id: doubtfulMailItems.itemId })
    .from(doubtfulMailItems)
    .where(inArray(doubtfulMailItems.itemId, ids))
  // Every action on an item, also the ones of the import itself. `item_id` is the number of an
  // item only for these.
  const logged = await listLoggedActions(
    transaction,
    ids,
    auditActions.filter((action) => action.startsWith('item.')),
  )

  return new Set([...mailed.map((row) => row.id), ...logged.map((row) => row.itemId)])
}

/** Removes those of these stories that can go, in one transaction. */
async function removeStories(
  db: Database,
  stories: Story[],
  cutoff: Date,
  feedIds: Set<number>,
): Promise<{ items: number; stories: number }> {
  // Read before the transaction: a plain read inside it would fix what it sees, before the
  // locks are there.
  const ids = await listMembers(db, stories)

  return db.transaction(async (transaction) => {
    // The hidden stories first, then the items by number, the order of "Verberg", so the two
    // don't wait for each other.
    await lockEveryHiddenStory(transaction)

    // A locking read: it sees what an editor did up to now, and makes them wait from now on.
    const members = await transaction
      .select({
        approvedAt: items.approvedAt,
        feedId: items.feedId,
        hiddenAt: items.hiddenAt,
        id: items.id,
        lastSeenAt: items.lastSeenAt,
        relevance: items.relevance,
        sourceId: items.sourceId,
        threadKey: items.threadKey,
      })
      .from(items)
      .where(inArray(items.id, ids))
      .for('update')

    const touched = await listTouched(transaction, ids)
    const hidden = await transaction
      .select({ sourceId: hiddenStories.sourceId, threadKey: hiddenStories.threadKey })
      .from(hiddenStories)
    const sourcesById = new Map(stories.flatMap((story) => story.sourceIds.map((id) => [id, story.sourceIds])))
    const keyOf = (item: { id: number; sourceId: number; threadKey: null | string }) =>
      storyKey({ ...item, sourceIds: sourcesById.get(item.sourceId) ?? [item.sourceId] })
    const kept = new Set(hidden.map(({ sourceId, threadKey }) => keyOf({ id: 0, sourceId, threadKey })))
    const found = new Map<string, number[]>()

    for (const item of members) {
      const key = keyOf(item)
      const canGo =
        item.relevance === 'irrelevant' &&
        item.approvedAt === null &&
        item.hiddenAt === null &&
        item.lastSeenAt < cutoff &&
        feedIds.has(item.feedId) &&
        !touched.has(item.id)

      if (!canGo) {
        kept.add(key)
      }

      found.set(key, [...(found.get(key) ?? []), item.id])
    }

    const going = [...found].filter(([key]) => !kept.has(key)).map(([, storyIds]) => storyIds)
    const gone = going.flat()

    if (gone.length > 0) {
      await transaction.delete(items).where(inArray(items.id, gone))
    }

    return { items: gone.length, stories: going.length }
  })
}

/**
 * The same text for two items of one story. Spaces at the end of a key don't count, as they
 * don't for the database.
 */
function storyKey({ id, sourceIds, threadKey }: Story) {
  return threadKey === null ? `item ${id}` : JSON.stringify([sourceIds, threadKey.trimEnd()])
}
