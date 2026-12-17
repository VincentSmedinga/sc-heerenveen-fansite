import type { Database } from '@fansite/db/client'

import { groupCopies, linkedCopy, sourcesOfCopies } from '@fansite/db/doubtful-mail'
import { lockEveryHiddenStory } from '@fansite/db/hidden-stories'
import {
  adminUsers,
  doubtfulMailItems,
  doubtfulMails,
  hiddenStories,
  type ItemRelevance,
  items,
  sources,
} from '@fansite/db/schema'
import { and, asc, eq, exists, inArray, isNotNull, or } from 'drizzle-orm'
import { alias } from 'drizzle-orm/mysql-core'

import { accountName } from './account-name'
import {
  approveInTransaction,
  hideInTransaction,
  showInTransaction,
  type Transaction,
  unapproveInTransaction,
} from './items'
import { retryOnDeadlock } from './retry-deadlock'

// The page of a mail about doubtful items (issue 2091): the lines of the mail and the decisions
// on them. Every change is found through the lines the database has for the mail, never through
// what a form sends, and goes through the same functions as the buttons of Berichten. The page
// leaves a copy of a story that an editor hid in Berichten as it is (issue 2157): only "Toon
// weer" there brings it back.

/** The reason of "Niet plaatsen", and what tells the page that it may take a hide back. */
export const notPlacedReason = 'Niet over de club'

/** What "Op de site zetten" and "Niet plaatsen" decide. */
export type Decision = 'approve' | 'reject'

/**
 * What a decision did: it changed the line, the line already was decided, or the mail has no
 * such line.
 */
export type LineOutcome = 'done' | 'missing' | 'skipped'

/** Where a line stands: nobody decided, it is on the site, or it is hidden. */
export type LineState = 'hidden' | 'on-site' | 'open'

/** A line as the page shows it: the headline, the sources and where it stands. */
export type MailLine = {
  copies: MailCopy[]
  /** The number of the first copy, which the anchor and the forms use. */
  id: number
  /**
   * The copy the headline and the link are of: one that the page decides on, when the line has
   * one, so the buttons name what they change.
   */
  linked: MailCopy
  sources: string[]
  state: LineState
  /**
   * The hide of each story, when every copy is of a story that an editor hid, the story of the
   * linked copy first. The line then has no decision to make or to take back. Else empty.
   */
  storyHides: StoryHideShown[]
}

type MailCopy = {
  approvedAt: Date | null
  approvedByName: null | string
  hiddenAt: Date | null
  hiddenByName: null | string
  hiddenReason: null | string
  id: number
  paywalled: boolean
  publishedAt: Date
  relevance: ItemRelevance
  source: string
  /** The hide of the story of the copy, when an editor hid that story. */
  storyHide: null | StoryHideShown
  title: string
  url: string
}

/**
 * When, by whom and why an editor hid a story, as the page says it, and which story: the same
 * for every copy of one.
 */
type StoryHideShown = { hiddenAt: Date; hiddenByName: null | string; hiddenReason: string; story: string }

/** The copy that says who approved a line that is on the site, when an editor did. */
export function approvalOf(line: MailLine) {
  return decidableCopies(line.copies).find((copy) => copy.hiddenAt === null && copy.approvedAt !== null)
}

/**
 * Whether the page can take the decision on a line back: an approval, or a hide of "Niet
 * plaatsen". A line that is hidden for another reason is shown again under Berichten, and so is
 * a hidden story.
 */
export function canUndo(line: MailLine) {
  if (line.state === 'on-site') {
    return approvalOf(line) !== undefined
  }

  return line.state === 'hidden' && decidableCopies(line.copies).some((copy) => copy.hiddenReason === notPlacedReason)
}

/** Decides one line of a mail. A line that somebody decided already is left as it is. */
export function decideLine(
  db: Database,
  userId: number,
  mailId: number,
  lineId: number,
  decision: Decision,
  now = new Date(),
): Promise<LineOutcome> {
  return withLockedLines(db, mailId, async (transaction, lines) => {
    const line = lines.find((found) => found.id === lineId)

    if (line === undefined) {
      return 'missing'
    }

    if (line.state !== 'open') {
      return 'skipped'
    }

    await apply(transaction, userId, line, decision, now)

    return 'done'
  })
}

/** Decides every open line of a mail, and nothing outside it. Returns how many and how few. */
export function decideOpenLines(db: Database, userId: number, mailId: number, decision: Decision, now = new Date()) {
  return withLockedLines(db, mailId, async (transaction, lines) => {
    const open = lines.filter((line) => line.state === 'open')

    for (const line of open) {
      await apply(transaction, userId, line, decision, now)
    }

    return { done: open.length, skipped: lines.length - open.length }
  })
}

/**
 * The mail with this number, or `undefined` when there is none. A moment with nothing to mail
 * has a row too, never sent and without lines: that is no mail. A mail that is being sent has
 * its lines already.
 */
export async function findMail(db: Pick<Database, 'select'>, id: number) {
  const lines = db
    .select({ itemId: doubtfulMailItems.itemId })
    .from(doubtfulMailItems)
    .where(eq(doubtfulMailItems.mailId, doubtfulMails.id))
  const [mail] = await db
    .select({ id: doubtfulMails.id, moment: doubtfulMails.moment })
    .from(doubtfulMails)
    .where(and(eq(doubtfulMails.id, id), or(isNotNull(doubtfulMails.sentAt), exists(lines))))

  return mail
}

/** The copy that says who hid a hidden line: preferably the hide of this page. */
export function hideOf(line: MailLine) {
  const copies = decidableCopies(line.copies)

  return copies.find((copy) => copy.hiddenReason === notPlacedReason) ?? copies[0]!
}

/**
 * The lines of a mail, the headline the importer saw first first. A copy whose item is gone is
 * not in it, and a line without copies is not there.
 */
export async function listMailLines(db: Pick<Database, 'select'>, mailId: number): Promise<MailLine[]> {
  const approver = alias(adminUsers, 'approver')
  const rows = await db
    .select({
      copy: {
        approvedAt: items.approvedAt,
        approvedByName: accountName(approver),
        hiddenAt: items.hiddenAt,
        hiddenByName: accountName(adminUsers),
        hiddenReason: items.hiddenReason,
        id: items.id,
        paywalled: items.paywalled,
        publishedAt: items.publishedAt,
        relevance: items.relevance,
        source: sources.name,
        title: items.title,
        url: items.url,
      },
      // The headline as it was mailed.
      title: doubtfulMailItems.title,
    })
    .from(doubtfulMailItems)
    .innerJoin(items, eq(doubtfulMailItems.itemId, items.id))
    .innerJoin(sources, eq(items.sourceId, sources.id))
    .leftJoin(adminUsers, eq(items.hiddenBy, adminUsers.id))
    .leftJoin(approver, eq(items.approvedBy, approver.id))
    .where(eq(doubtfulMailItems.mailId, mailId))
    .orderBy(asc(items.firstSeenAt), asc(items.id))

  const hides = await storyHides(db, mailId)

  // Grouped on the headline as it was mailed; what the line shows is the headline of now.
  return groupCopies(rows).map(({ copies }) => {
    const found: MailCopy[] = copies.map(({ copy }) => ({ ...copy, storyHide: hides.get(copy.id) ?? null }))
    const decidable = decidableCopies(found)
    const linked = linkedCopy(decidable.length > 0 ? decidable : found)

    return {
      copies: found,
      id: found[0]!.id,
      linked,
      sources: sourcesOfCopies(found).map((source) => source.name),
      state: stateOf(decidable),
      storyHides: decidable.length === 0 ? eachStory([linked, ...found]) : [],
    }
  })
}

/**
 * Takes the decision on a line back: an approval, or a hide of "Niet plaatsen". Anything else
 * is left as it is.
 */
export function undoLine(
  db: Database,
  userId: number,
  mailId: number,
  lineId: number,
  now = new Date(),
): Promise<LineOutcome> {
  return withLockedLines(db, mailId, async (transaction, lines) => {
    const line = lines.find((found) => found.id === lineId)

    if (line === undefined) {
      return 'missing'
    }

    if (!canUndo(line)) {
      return 'skipped'
    }

    for (const copy of decidableCopies(line.copies)) {
      if (line.state === 'hidden' && copy.hiddenReason === notPlacedReason) {
        await showInTransaction(transaction, userId, copy.id, now)

        // An approval from before the hide would put it on the site again.
        if (copy.approvedAt !== null) {
          await unapproveInTransaction(transaction, userId, copy.id, now)
        }
      } else if (line.state === 'on-site' && copy.hiddenAt === null && copy.approvedAt !== null) {
        await unapproveInTransaction(transaction, userId, copy.id, now)
      }
    }

    return 'done'
  })
}

/** Approves or hides every visible copy of an open line that isn't of a hidden story. */
async function apply(transaction: Transaction, userId: number, line: MailLine, decision: Decision, now: Date) {
  for (const copy of decidableCopies(line.copies).filter((found) => found.hiddenAt === null)) {
    await (decision === 'approve'
      ? approveInTransaction(transaction, userId, copy.id, now)
      : hideInTransaction(transaction, userId, copy.id, notPlacedReason, now))
  }
}

/** The copies that the page decides on: those that aren't of a story that an editor hid. */
function decidableCopies(copies: readonly MailCopy[]) {
  return copies.filter((copy) => copy.storyHide === null)
}

/** The hide of each hidden story of these copies, one for each story, in the order given. */
function eachStory(copies: readonly MailCopy[]) {
  const hides = new Map<string, StoryHideShown>()

  for (const { storyHide } of copies) {
    if (storyHide !== null && !hides.has(storyHide.story)) {
      hides.set(storyHide.story, storyHide)
    }
  }

  return [...hides.values()]
}

/**
 * Where a line stands, by the copies that the page decides on: on the site as soon as one is
 * (approved, or `relevant` since), else open while one is visible, else hidden, which is also
 * what a line without such a copy is. Hiding wins over approving, as on the site.
 */
function stateOf(copies: readonly MailCopy[]): LineState {
  const visible = copies.filter((copy) => copy.hiddenAt === null)

  if (visible.some((copy) => copy.approvedAt !== null || copy.relevance === 'relevant')) {
    return 'on-site'
  }

  return visible.length > 0 ? 'open' : 'hidden'
}

/**
 * The hide of the story of each item of a mail that is of a story an editor hid, by the number
 * of the item. A story is the items of one key at the sources of one publisher, or at one
 * source without a publisher.
 */
async function storyHides(db: Pick<Database, 'select'>, mailId: number) {
  const hiddenAtSource = alias(sources, 'hidden_at_source')
  const found = await db
    .select({
      hide: {
        hiddenAt: hiddenStories.hiddenAt,
        hiddenByName: accountName(adminUsers),
        hiddenReason: hiddenStories.hiddenReason,
      },
      id: items.id,
      publisher: sources.publisher,
      sourceId: sources.id,
      threadKey: items.threadKey,
    })
    .from(doubtfulMailItems)
    .innerJoin(items, eq(doubtfulMailItems.itemId, items.id))
    .innerJoin(sources, eq(items.sourceId, sources.id))
    .innerJoin(hiddenStories, eq(hiddenStories.threadKey, items.threadKey))
    .innerJoin(
      hiddenAtSource,
      and(
        eq(hiddenAtSource.id, hiddenStories.sourceId),
        or(eq(hiddenAtSource.id, sources.id), eq(hiddenAtSource.publisher, sources.publisher)),
      ),
    )
    .leftJoin(adminUsers, eq(hiddenStories.hiddenBy, adminUsers.id))
    .where(eq(doubtfulMailItems.mailId, mailId))
    // The latest comes last, so it is the one that stays in the map.
    .orderBy(asc(hiddenStories.hiddenAt))

  return new Map(
    found.map(({ hide, id, publisher, sourceId, threadKey }) => [
      id,
      { ...hide, story: JSON.stringify([threadKey, publisher ?? sourceId]) },
    ]),
  )
}

/**
 * Runs `run` with the lines of a mail in one transaction, one decision at a time per mail, with
 * the hidden stories and the items locked, so the state a decision looks at is the state it
 * changes. "Verberg" and "Toon weer" wait for it, or it waits for them.
 */
function withLockedLines<Result>(
  db: Database,
  mailId: number,
  run: (transaction: Parameters<Parameters<Database['transaction']>[0]>[0], lines: MailLine[]) => Promise<Result>,
) {
  return retryOnDeadlock(() =>
    db.transaction(async (transaction) => {
      // Locking reads only until the lines are read: the first plain read fixes what the
      // transaction sees.
      await transaction
        .select({ id: doubtfulMails.id })
        .from(doubtfulMails)
        .where(eq(doubtfulMails.id, mailId))
        .for('update')

      const mailed = await transaction
        .select({ id: doubtfulMailItems.itemId })
        .from(doubtfulMailItems)
        .where(eq(doubtfulMailItems.mailId, mailId))
        .for('update')

      // Before the items, in the order of "Verberg", so the two don't wait for each other.
      await lockEveryHiddenStory(transaction)

      if (mailed.length > 0) {
        await transaction
          .select({ id: items.id })
          .from(items)
          .where(
            inArray(
              items.id,
              mailed.map((row) => row.id),
            ),
          )
          .for('update')
      }

      return run(transaction, await listMailLines(transaction, mailId))
    }),
  )
}
