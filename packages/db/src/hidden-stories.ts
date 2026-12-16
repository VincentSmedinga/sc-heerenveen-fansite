import { and, eq, inArray, isNull } from 'drizzle-orm'

import type { Database } from './client.ts'

import { recordAction } from './audit-log.ts'
import { hiddenStories, items, sources } from './schema.ts'

// The stories that an editor hid in Berichten (issue 2147). The site writes the row on
// "Verberg" and removes it on "Toon weer"; the importer reads it and hides what is new for such
// a story, and the page of a mail about doubtful items leaves such a story hidden (issue 2157).
// A story is what the site shows once: the items of one key at the sources of one
// publisher, or at one source without a publisher. Each call gets a transaction that is open,
// so a change and its rows go together.

/** Why, by whom and when an editor hid a story. */
export type StoryHide = { hiddenAt: Date; hiddenBy: number; hiddenReason: string }

/** What says which story an item is of, for an item with a key. */
export type StoryKey = { publisher: null | string; sourceId: number; threadKey: string }

/**
 * Forgets that a story is hidden, whichever of its sources the row is of. Takes those sources
 * from `sourcesOfStory`, called before the transaction: a plain read inside it would fix what
 * the transaction sees, and it would miss what an import that it waits for stores.
 */
export async function forgetHiddenStory(
  db: Pick<Database, 'delete'>,
  { sourceIds, threadKey }: { sourceIds: number[]; threadKey: string },
) {
  await db
    .delete(hiddenStories)
    .where(and(inArray(hiddenStories.sourceId, sourceIds), eq(hiddenStories.threadKey, threadKey)))
}

/**
 * Hides an item of a story that an editor hid, with the editor's reason, account and time, and
 * writes `item.hide` in the log as an action of the import. An item that is hidden already is
 * left as it is and writes nothing.
 */
export async function hideNewVersion(
  db: Pick<Database, 'insert' | 'update'>,
  itemId: number,
  { hiddenAt, hiddenBy, hiddenReason }: StoryHide,
  now: Date,
) {
  const [result] = await db
    .update(items)
    .set({ hiddenAt, hiddenBy, hiddenReason })
    .where(and(eq(items.id, itemId), isNull(items.hiddenAt)))

  if (result.affectedRows === 1) {
    await recordAction(db, { action: 'item.hide', itemId, reason: hiddenReason, userId: null }, now)
  }
}

/**
 * Locks every hidden story, and the room for a new one, until the transaction is over, so
 * "Verberg" and "Toon weer" wait. It is for a change of items whose stories aren't known yet.
 * Call it before the first item is locked, which is the order of "Verberg", and before the
 * first plain read, so that read has the hide it waited for.
 */
export async function lockEveryHiddenStory(db: Pick<Database, 'select'>) {
  // Every column, so it goes through the primary key, where a new row asks for its place.
  await db.select().from(hiddenStories).for('update')
}

/**
 * The hidden stories among these keys of a source, by key. It locks what it reads, also where
 * there is no row: an editor who writes a row for such a story waits until the transaction is
 * over, and then sees its new items. "Verberg" and "Toon weer" both write one, because removing
 * a row that isn't there waits for nobody. It is also not held to what the transaction has seen
 * so far, so a hide of a moment ago is found.
 */
export async function lockHiddenStories(
  db: Pick<Database, 'select'>,
  sourceId: number,
  threadKeys: string[],
): Promise<Map<string, StoryHide>> {
  if (threadKeys.length === 0) {
    return new Map()
  }

  const [source] = await db.select({ publisher: sources.publisher }).from(sources).where(eq(sources.id, sourceId))
  const found = await db
    .select()
    .from(hiddenStories)
    .where(
      and(
        inArray(hiddenStories.sourceId, await sourcesOfStory(db, { publisher: source?.publisher ?? null, sourceId })),
        inArray(hiddenStories.threadKey, threadKeys),
      ),
    )
    .for('update')

  return new Map(found.map(({ threadKey, ...hide }) => [threadKey, hide]))
}

/**
 * Remembers that a story is hidden. A story that is remembered already takes the latest hide.
 * The row is locked until the transaction is over, so an import that is busy with the story is
 * waited for, or waits.
 */
export async function rememberHiddenStory(
  db: Pick<Database, 'insert'>,
  { sourceId, threadKey }: Pick<StoryKey, 'sourceId' | 'threadKey'>,
  hide: StoryHide,
) {
  await db
    .insert(hiddenStories)
    .values({ ...hide, sourceId, threadKey })
    .onDuplicateKeyUpdate({ set: hide })
}

/** The sources whose items can be of one story with those of this source: its publisher's. */
export async function sourcesOfStory(
  db: Pick<Database, 'select'>,
  { publisher, sourceId }: Pick<StoryKey, 'publisher' | 'sourceId'>,
): Promise<number[]> {
  if (publisher === null) {
    return [sourceId]
  }

  const found = await db
    .select({ id: sources.id })
    .from(sources)
    .where(eq(sources.publisher, publisher))
    .orderBy(sources.id)

  return found.map((source) => source.id)
}
