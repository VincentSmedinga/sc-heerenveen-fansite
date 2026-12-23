import type { Database } from '@fansite/db/client'

import { forgetHiddenStory, rememberHiddenStory, sourcesOfStory, type StoryKey } from '@fansite/db/hidden-stories'
import { isShownHeadline } from '@fansite/db/queries'
import { adminUsers, hiddenStories, type ItemRelevance, items, sources } from '@fansite/db/schema'
import {
  and,
  count,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  lte,
  or,
  type SQL,
  sql,
  TransactionRollbackError,
} from 'drizzle-orm'
import { alias } from 'drizzle-orm/mysql-core'

import { accountName } from './account-name'
import {
  approveInTransaction,
  hideInTransaction,
  type ItemGroup,
  type Outcome,
  showInTransaction,
  type Transaction,
  unapproveInTransaction,
} from './items'
import { retryOnDeadlock } from './retry-deadlock'

// The list of Berichten in the admin (#2145): one line for each story, and the changes, which
// each cover every item of a story. A story is what the pages of visitors show once: the items
// that the sources of one publisher have under one key (`publisher` and `thread_key`), and for
// a source without a publisher the items of that source under one key. An item without a key is
// a story of its own. The items stay rows of their own: only the list puts them together. What
// the database does keep of a story is that an editor hid it (`hidden_stories`), so the
// importer hides what comes for it later (issue 2147).

/** How many stories a page of the list shows. */
export const listLength = 50

/** A story as the list shows it. */
export type Story = {
  /** The latest approval among the items, if an editor approved one. */
  approvedAt: Date | null
  approvedByName: null | string
  /** Whether "Op de site zetten" would change something: see `toStory`. */
  canApprove: boolean
  /** How many items the story has, and how many names of sources they have together. */
  count: number
  /** The latest hide among the items, if an editor hid one. */
  hiddenAt: Date | null
  hiddenByName: null | string
  hiddenReason: null | string
  /** The number of the item that the line shows, which the forms send. */
  id: number
  /** The numbers of all its items. */
  itemIds: number[]
  onSite: boolean
  paywalled: boolean
  publishedAt: Date
  /** The most that the filter made of any item: `relevant`, then `doubtful`. */
  relevance: ItemRelevance
  /** The names of the sources, the one of the line first and the others from A to Z. */
  sources: string[]
  /** Whether the importer hides what comes for this story later: see `hidden_stories`. */
  staysHidden: boolean
  title: string
  url: string
  /** The headlines, the newest first. */
  versions: Version[]
  /** Whether an item waits for its publication time, after which it is on the site. */
  waiting: boolean
}

/** Which stories the list shows: the group, and under `not-on-site` only what editors hid. */
export type StoryFilter = {
  /** Only the stories with an item an editor hid. It has an effect under `not-on-site` only. */
  editorsOnly?: boolean
  group?: ItemGroup
  /** When it is: an item is not on the site before its publication time. */
  now?: Date
  /** How many stories come before the page: `(page - 1) * listLength`. */
  offset?: number
}

/** A headline of a story, with every source that has it. */
export type Version = {
  paywalled: boolean
  publishedAt: Date
  sources: string[]
  /** `hidden` when an editor hid every item with this headline, else what the filter said. */
  state: 'hidden' | ItemRelevance
  title: string
  url: string
}

type StoryItem = Awaited<ReturnType<typeof selectItems>>[number]

/** `isOnSite` for an item that is read already. */
export function isItemOnSite(item: StoryItem, now: Date) {
  return item.hiddenAt === null && isWanted(item) && item.publishedAt <= now
}

/**
 * The condition that makes an item one that puts its story on the site: no editor hid it, the
 * importer found it `relevant` or an editor approved it, and it is published already. Every
 * other item does not: the hidden ones (hiding wins over approving), the `doubtful` and
 * `irrelevant` ones nobody approved, and the ones with a time to come.
 */
function isOnSite(now: Date) {
  return sql`(${isNull(items.hiddenAt)} and (${eq(items.relevance, 'relevant')} or ${isNotNull(items.approvedAt)}) and ${lte(items.publishedAt, now)})`
}

/** Whether the filter or an editor wants an item on the site. */
function isWanted(item: StoryItem) {
  return item.relevance === 'relevant' || item.approvedAt !== null
}

// The columns that together say which story an item is of. They say the same as `storyKey`.
const storyColumns = [
  sql`if(${items.threadKey} is null, ${items.id}, 0)`,
  sql`${items.threadKey}`,
  sql`if(${items.threadKey} is null, null, ${sources.publisher})`,
  sql`if(${items.threadKey} is null or ${sources.publisher} is not null, 0, ${items.sourceId})`,
] as const

/** Approves every item of a story that the importer did not find `relevant`. */
export function approveStory(db: Database, userId: number, id: number, now = new Date()) {
  return changeStory(db, id, (transaction, itemId) => approveInTransaction(transaction, userId, itemId, now))
}

/** How many stories the list holds in all, for the pages: the same filter as `listStories`. */
export async function countStories(
  db: Pick<Database, 'select'>,
  search: string,
  { editorsOnly = false, group = 'on-site', now = new Date() }: StoryFilter = {},
) {
  const stories = db
    .select({ one: sql`1`.as('one') })
    .from(items)
    .innerJoin(sources, eq(items.sourceId, sources.id))
    .groupBy(...storyColumns)
    .having(storyFilter(search, { editorsOnly, group, now }))
    .as('stories')

  const [row] = await db.select({ total: count() }).from(stories)

  return row?.total ?? 0
}

/**
 * Every item of the story of an item, the newest first, and nothing for a number that is no
 * item. Which items these are comes from the database alone.
 */
export async function findStoryItems(db: Pick<Database, 'select'>, id: number) {
  const item = await findStory(db, id)

  if (item === undefined) {
    return []
  }

  if (item.threadKey === null) {
    return selectItems(db, eq(items.id, id))
  }

  // By the numbers of the sources, so the index on the source and the key is used.
  return selectItems(
    db,
    and(
      inArray(items.sourceId, await sourcesOfStory(db, item)),
      isNotNull(items.threadKey),
      eq(items.threadKey, item.threadKey),
    )!,
  )
}

/**
 * Hides every item of a story that is not hidden yet, with one reason, account and time, and
 * remembers that the story is hidden, so the importer hides what comes for it later. A story of
 * one item without a key gets nothing to remember: no item joins it.
 */
export function hideStory(db: Database, userId: number, id: number, reason: string, now = new Date()) {
  return changeStory(
    db,
    id,
    (transaction, itemId) => hideInTransaction(transaction, userId, itemId, reason, now),
    async (transaction, story) => {
      // One row per story: a row of an earlier hide can be of another paper of the publisher.
      await forgetHiddenStory(transaction, story)
      await rememberHiddenStory(transaction, story, { hiddenAt: now, hiddenBy: userId, hiddenReason: reason })
    },
  )
}

/**
 * The stories of a page of a group, `listLength` of them from `offset`. A story is on the site
 * when one of its items is (see `isOnSite`), and then its line shows the item that the pages of
 * visitors show (`isShownHeadline`), or the newest one on the site when they show none, such as
 * for a source that is switched off. A story that is not on the site shows its newest item. The
 * stories are sorted on the time of that item, the newest first. With a search, only the
 * stories with an item whose headline or link contains the text, in any case. The text is a
 * plain text and no pattern: `%` and `_` stand for themselves.
 */
export async function listStories(
  db: Pick<Database, 'select'>,
  search: string,
  { editorsOnly = false, group = 'on-site', now = new Date(), offset = 0 }: StoryFilter = {},
): Promise<Story[]> {
  // The items that the pages of visitors show, one for each story that they have, asked first:
  // asked for every item inside the grouping below, the same takes several times as long. Only
  // a story on the site can have one.
  const shownIds =
    group === 'on-site'
      ? (
          await db
            .select({ id: items.id })
            .from(items)
            .innerJoin(sources, eq(items.sourceId, sources.id))
            .where(isShownHeadline(now))
        ).map((row) => row.id)
      : []
  const shown = shownIds.length > 0 ? inArray(items.id, shownIds) : sql`false`
  const time =
    group === 'on-site'
      ? sql`coalesce(max(if(${shown}, ${items.publishedAt}, null)), max(if(${isOnSite(now)}, ${items.publishedAt}, null)))`
      : sql`max(${items.publishedAt})`

  const page = await db
    .select({
      id: sql<number>`min(${items.id})`.mapWith(Number),
      publisher: sql<null | string>`min(${sources.publisher})`,
      shownId: sql<null | number>`max(if(${shown}, ${items.id}, null))`,
      sourceId: sql<number>`min(${items.sourceId})`.mapWith(Number),
      threadKey: sql<null | string>`min(${items.threadKey})`,
    })
    .from(items)
    .innerJoin(sources, eq(items.sourceId, sources.id))
    .groupBy(...storyColumns)
    .having(storyFilter(search, { editorsOnly, group, now }))
    .orderBy(desc(time), desc(sql`max(${items.id})`))
    .limit(listLength)
    .offset(offset)

  if (page.length === 0) {
    return []
  }

  // The items of these stories: by number for a story without a key, and else by key. A key
  // can be in another story too, which the grouping below leaves out again.
  const singles = page.filter((story) => story.threadKey === null).map((story) => story.id)
  const keys = page.flatMap((story) => (story.threadKey === null ? [] : [story.threadKey]))
  const found = await selectItems(
    db,
    or(
      singles.length > 0 ? inArray(items.id, singles) : undefined,
      keys.length > 0 ? inArray(items.threadKey, keys) : undefined,
    )!,
  )
  const byStory = groupBy(found, storyKey)
  const remembered = await rememberedStories(db, keys)

  return page.flatMap((story) => {
    const members = byStory.get(storyKey(story))

    return members === undefined
      ? []
      : [
          {
            ...toStory(members, story.shownId === null ? undefined : Number(story.shownId), now),
            staysHidden: remembered.has(storyKey(story)),
          },
        ]
  })
}

/** Shows every hidden item of a story again, and the importer hides no new ones any more. */
export function showStory(db: Database, userId: number, id: number, now = new Date()) {
  return changeStory(
    db,
    id,
    (transaction, itemId) => showInTransaction(transaction, userId, itemId, now),
    async (transaction, story) => {
      // Written before it is removed. A story can be hidden without a row, and removing a row
      // that isn't there waits for nobody: the importer and this action would then lock the
      // items at the same time, in another order. Writing waits for an importer that holds the
      // story. No other transaction ever sees the row.
      await rememberHiddenStory(transaction, story, { hiddenAt: now, hiddenBy: userId, hiddenReason: '' })
      await forgetHiddenStory(transaction, story)
    },
  )
}

/** Takes back every approval of the items of a story. */
export function unapproveStory(db: Database, userId: number, id: number, now = new Date()) {
  return changeStory(db, id, (transaction, itemId) => unapproveInTransaction(transaction, userId, itemId, now))
}

/**
 * The most that the filter made of the items: `relevant`, then `doubtful`, then `irrelevant`.
 */
function bestRelevance(found: StoryItem[]): ItemRelevance {
  return (
    (['relevant', 'doubtful'] as const).find((relevance) => found.some((item) => item.relevance === relevance)) ??
    'irrelevant'
  )
}

/**
 * Changes every item of the story of an item, in one transaction. Each item that changes writes
 * its own row in the log, as for one item, and an item that is as asked already is left as it
 * is: a hidden one keeps its first reason. `ofStory` writes what is kept of the story itself,
 * for a story with a key.
 */
function changeStory(
  db: Database,
  id: number,
  change: (transaction: Transaction, itemId: number) => Promise<Outcome>,
  ofStory?: (transaction: Transaction, story: StoryKey & { sourceIds: number[] }) => Promise<unknown>,
): Promise<Outcome> {
  return retryOnDeadlock(async () => {
    // Both read before the transaction: a plain read inside it would fix what it sees, and an
    // item that the importer stores while it waits for the story would be missed.
    for (;;) {
      const story = ofStory === undefined ? undefined : await findStory(db, id)
      const sourceIds = story === undefined ? [] : await sourcesOfStory(db, story)

      try {
        return await db.transaction(async (transaction) => {
          if (story !== undefined) {
            if (story.threadKey !== null) {
              await ofStory!(transaction, { ...story, sourceIds, threadKey: story.threadKey })
            }

            // The importer can have given the item another key since it was read above. What is
            // kept of the story is then of the wrong one, so undo it and start again. A locking
            // read, which sees what is stored now.
            if ((await lockThreadKey(transaction, id)) !== story.threadKey) {
              transaction.rollback()
            }
          }

          const found = await findStoryItems(transaction, id)
          let outcome: Outcome = found.length === 0 ? 'missing' : 'unchanged'

          // In the order of the numbers, so two editors lock the items in the same order.
          for (const itemId of found.map((item) => item.id).toSorted((one, other) => one - other)) {
            if ((await change(transaction, itemId)) === 'done') {
              outcome = 'done'
            }
          }

          return outcome
        })
      } catch (error) {
        if (!(error instanceof TransactionRollbackError)) {
          throw error
        }
      }
    }
  })
}

/** What says which story the item of a number is of, or `undefined` for a number of no item. */
async function findStory(db: Pick<Database, 'select'>, id: number) {
  const [story] = await db
    .select({ publisher: sources.publisher, sourceId: items.sourceId, threadKey: items.threadKey })
    .from(items)
    .innerJoin(sources, eq(items.sourceId, sources.id))
    .where(eq(items.id, id))

  return story
}

/** The items by key, in the order in which each key comes first. */
function groupBy(found: StoryItem[], key: (item: StoryItem) => string) {
  const groups = new Map<string, StoryItem[]>()

  for (const item of found) {
    const group = groups.get(key(item))

    if (group === undefined) {
      groups.set(key(item), [item])
    } else {
      group.push(item)
    }
  }

  return groups
}

/** Of the items that have a time, the one with the latest, or `undefined` when none has one. */
function latest(found: StoryItem[], time: (item: StoryItem) => Date | null) {
  return found
    .filter((item) => time(item) !== null)
    .toSorted((one, other) => time(other)!.getTime() - time(one)!.getTime())[0]
}

/** The key of the story of an item as it is stored now, with a lock on the item. */
async function lockThreadKey(db: Pick<Database, 'select'>, id: number) {
  const [item] = await db.select({ threadKey: items.threadKey }).from(items).where(eq(items.id, id)).for('update')

  return item?.threadKey
}

/** Of the stories with these keys, the ones an editor hid, each as `storyKey` writes it. */
async function rememberedStories(db: Pick<Database, 'select'>, threadKeys: string[]) {
  if (threadKeys.length === 0) {
    return new Set<string>()
  }

  const found = await db
    .select({ publisher: sources.publisher, sourceId: hiddenStories.sourceId, threadKey: hiddenStories.threadKey })
    .from(hiddenStories)
    .innerJoin(sources, eq(hiddenStories.sourceId, sources.id))
    .where(inArray(hiddenStories.threadKey, threadKeys))

  return new Set(found.map((story) => storyKey({ ...story, id: 0 })))
}

/** The items that match, with what the list shows of them. */
function selectItems(db: Pick<Database, 'select'>, condition: SQL) {
  const approver = alias(adminUsers, 'approver')

  return db
    .select({
      approvedAt: items.approvedAt,
      approvedByName: accountName(approver),
      hiddenAt: items.hiddenAt,
      hiddenByName: accountName(adminUsers),
      hiddenReason: items.hiddenReason,
      id: items.id,
      paywalled: items.paywalled,
      publishedAt: items.publishedAt,
      publisher: sources.publisher,
      relevance: items.relevance,
      sourceId: items.sourceId,
      sourceName: sources.name,
      threadKey: items.threadKey,
      title: items.title,
      url: items.url,
    })
    .from(items)
    .innerJoin(sources, eq(items.sourceId, sources.id))
    .leftJoin(adminUsers, eq(items.hiddenBy, adminUsers.id))
    .leftJoin(approver, eq(items.approvedBy, approver.id))
    .where(condition)
    .orderBy(desc(items.publishedAt), desc(items.id))
}

/** The names of the sources of items, from A to Z, without doubles. */
function sourceNames(found: StoryItem[]) {
  return [...new Set(found.map((item) => item.sourceName))].toSorted((one, other) => one.localeCompare(other, 'nl'))
}

/**
 * The condition on a whole story, after grouping: the group, the box for what editors hid, and
 * a search that one of its items matches, in its headline or its link.
 */
function storyFilter(search: string, { editorsOnly, group, now }: Required<Omit<StoryFilter, 'offset'>>) {
  const pattern = `%${search.replaceAll(/[%_|]/gu, '|$&')}%`
  const matches = sql`(${items.title} like ${pattern} escape '|' or ${items.url} like ${pattern} escape '|')`

  return and(
    sql`max(${isOnSite(now)}) = ${group === 'on-site' ? 1 : 0}`,
    group === 'not-on-site' && editorsOnly ? sql`max(${items.hiddenAt} is not null) = 1` : undefined,
    search === '' ? undefined : sql`max(${matches}) = 1`,
  )
}

/** The story of an item that is read already: two items with the same text are one story. */
function storyKey({
  id,
  publisher,
  sourceId,
  threadKey,
}: {
  id: number
  publisher: null | string
  sourceId: number
  threadKey: null | string
}) {
  if (threadKey === null) {
    return `item ${id}`
  }

  return publisher === null ? `source ${sourceId} ${threadKey}` : `publisher ${publisher} ${threadKey}`
}

/**
 * What the list shows of the items of one story, the newest first. `shownId` is the item that
 * the pages of visitors show, when they show one.
 */
function toStory(found: StoryItem[], shownId: number | undefined, now: Date): Omit<Story, 'staysHidden'> {
  const onSite = found.some((item) => isItemOnSite(item, now))
  const shown = found.find((item) => item.id === shownId)
  const line = shown ?? (onSite ? found.find((item) => isItemOnSite(item, now)) : undefined) ?? found[0]!
  const approved = latest(found, (item) => item.approvedAt)
  const hidden = latest(found, (item) => item.hiddenAt)
  const unwanted = found.filter((item) => !isWanted(item))
  // Approving changes nothing for a story that only waits for its time. It does when an item
  // that the filter keeps off is published already.
  const onlyWaits = found.some(isWanted) && !unwanted.some((item) => item.publishedAt <= now)

  return {
    approvedAt: approved?.approvedAt ?? null,
    approvedByName: approved?.approvedByName ?? null,
    // An approval does nothing for an item the filter found `relevant`, and hiding wins over
    // it, so the button is there for a story that no editor hid and that an approval can
    // change.
    canApprove: !onSite && hidden === undefined && unwanted.length > 0 && !onlyWaits,
    count: found.length,
    hiddenAt: hidden?.hiddenAt ?? null,
    hiddenByName: hidden?.hiddenByName ?? null,
    hiddenReason: hidden?.hiddenReason ?? null,
    id: line.id,
    itemIds: found.map((item) => item.id),
    onSite,
    paywalled: line.paywalled,
    publishedAt: line.publishedAt,
    relevance: bestRelevance(found),
    sources: [line.sourceName, ...sourceNames(found).filter((name) => name !== line.sourceName)],
    title: line.title,
    url: line.url,
    versions: versionsOf(found),
    waiting: !onSite && found.some((item) => item.hiddenAt === null && isWanted(item)),
  }
}

/**
 * The headlines of a story, each once, in the order of the items (the newest first). A headline
 * takes the link and the time of the newest item of it that no editor hid, or of the newest
 * one when all of them are hidden.
 */
function versionsOf(found: StoryItem[]): Version[] {
  return [...groupBy(found, (item) => item.title).values()]
    .map((copies) => {
      const visible = copies.filter((item) => item.hiddenAt === null)
      const first = visible[0] ?? copies[0]!

      return {
        paywalled: first.paywalled,
        publishedAt: first.publishedAt,
        sources: sourceNames(copies),
        state: visible.length === 0 ? ('hidden' as const) : bestRelevance(visible),
        title: first.title,
        url: first.url,
      }
    })
    .toSorted((one, other) => other.publishedAt.getTime() - one.publishedAt.getTime())
}
