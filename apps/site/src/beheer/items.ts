import type { Database } from '@fansite/db/client'

import { hiddenReasonMaxLength, items } from '@fansite/db/schema'
import { and, eq, isNotNull, isNull, ne } from 'drizzle-orm'

import { recordAction } from './audit-log'

// Hiding, showing and approving one item, and what the address of the list says. A change and
// its row in the log of the admin are one transaction. The list itself, one line for each story
// with changes that cover every item of it, is in `stories.ts`.

/** A transaction that is open: what the changes of an item below write in. */
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/**
 * What a change of one item needs: a transaction of its own, which inside another transaction
 * is a savepoint (the decisions from the mail about doubtful items make several in one). A
 * change of many items calls the functions that end in `InTransaction` instead: after a
 * deadlock the savepoint is gone, and the error of that would hide the deadlock from the retry.
 */
type Transactions = Pick<Database, 'transaction'>

/** The most characters of a search. A longer one is cut off. */
export const searchMaxLength = 100

/**
 * The two groups of the list: the stories that are on the site and the stories that are not.
 * The address says `?toon=niet-op-de-site` for the second.
 */
export type ItemGroup = 'not-on-site' | 'on-site'

/**
 * What a hide, a show, an approval or a withdrawal did: the item was changed, it already was as
 * asked, or there is no such item.
 */
export type Outcome = 'done' | 'missing' | 'unchanged'

/** The same as `hideItem`, in a transaction that is open. */
export async function hideInTransaction(
  transaction: Transaction,
  userId: number,
  id: number,
  reason: string,
  now = new Date(),
): Promise<Outcome> {
  const [result] = await transaction
    .update(items)
    .set({ hiddenAt: now, hiddenBy: userId, hiddenReason: reason })
    .where(and(eq(items.id, id), isNull(items.hiddenAt)))

  if (result.affectedRows === 1) {
    await recordAction(transaction, { action: 'item.hide', itemId: id, reason, userId }, now)

    return 'done'
  }

  return (await itemExists(transaction, id)) ? 'unchanged' : 'missing'
}

/**
 * Hides an item, and writes `item.hide` with the reason in the log. An item that is hidden
 * already is left as it is, with its first reason, and writes nothing: two editors who hide
 * the same item don't make two rows.
 */
export async function hideItem(
  db: Transactions,
  userId: number,
  id: number,
  reason: string,
  now = new Date(),
): Promise<Outcome> {
  return db.transaction((transaction) => hideInTransaction(transaction, userId, id, reason, now))
}

/** The value of `toon` in the address for the group of items that are not on the site. */
export const notOnSiteValue = 'niet-op-de-site'

/** The same as `approveItem`, in a transaction that is open. */
export async function approveInTransaction(
  transaction: Transaction,
  userId: number,
  id: number,
  now = new Date(),
): Promise<Outcome> {
  const [result] = await transaction
    .update(items)
    .set({ approvedAt: now, approvedBy: userId })
    .where(and(eq(items.id, id), isNull(items.approvedAt), ne(items.relevance, 'relevant')))

  if (result.affectedRows === 1) {
    await recordAction(transaction, { action: 'item.approve', itemId: id, userId }, now)

    return 'done'
  }

  return (await itemExists(transaction, id)) ? 'unchanged' : 'missing'
}

/**
 * Puts an item on the site that the importer judged `doubtful` or `irrelevant`, and writes
 * `item.approve` in the log. An item that is approved already, or that the importer found
 * `relevant`, is left as it is and writes nothing. The importer never changes the approval.
 */
export async function approveItem(db: Transactions, userId: number, id: number, now = new Date()): Promise<Outcome> {
  return db.transaction((transaction) => approveInTransaction(transaction, userId, id, now))
}

/**
 * Whether the list keeps to what editors hid: `redactie=1` under `not-on-site`. Under `on-site`
 * nothing is hidden, so the box is not there and the value is ignored.
 */
export function parseEditorsOnly(value: string | string[] | undefined, group: ItemGroup) {
  return group === 'not-on-site' && value === '1'
}

/**
 * The group from the address: `niet-op-de-site` for `not-on-site`, and anything else, such as
 * no value, an unknown one or more than one, for `on-site`.
 */
export function parseGroup(value: string | string[] | undefined): ItemGroup {
  return value === notOnSiteValue ? 'not-on-site' : 'on-site'
}

/**
 * The number of an item from the form or the address: a whole number from 1, in the range of
 * the column, as a number or as digits only. Anything else, such as `0`, `-1`, `1.5`, `1e3`,
 * `abc` or a number that is too large, is `undefined`.
 */
export function parseItemId(value: unknown) {
  const id = typeof value === 'string' && /^[1-9]\d{0,9}$/u.test(value) ? Number(value) : value

  return typeof id === 'number' && Number.isSafeInteger(id) && id >= 1 && id <= 4_294_967_295 ? id : undefined
}

/**
 * The page of the list from the address: `pagina=3` is 3, and anything else, such as no value,
 * `0`, `abc` or two values, is the first page. A page beyond the last is the page's job: it
 * shows the last one.
 */
export function parsePage(value: string | string[] | undefined) {
  return typeof value === 'string' && /^[1-9]\d{0,3}$/u.test(value) ? Number(value) : 1
}

/**
 * The reason from the form, as one line: control characters and runs of spaces become one
 * space, and the ends are trimmed. A reason is optional: no reason is `reason: undefined`, and
 * nothing is stored. It is too long above `hiddenReasonMaxLength` characters (`error: 'lang'`),
 * counted as the column does, in characters and not in UTF-16 units.
 */
export function parseReason(value: unknown): { error: 'lang' } | { reason: string | undefined } {
  const reason = typeof value === 'string' ? value.replaceAll(/[\p{Cc}\s]+/gu, ' ').trim() : ''

  if (reason === '') {
    return { reason: undefined }
  }

  return [...reason].length > hiddenReasonMaxLength ? { error: 'lang' } : { reason }
}

/**
 * The search from the address: the text of a single `q`, cleaned like a reason and cut off at
 * `searchMaxLength`.
 */
export function parseSearch(value: string | string[] | undefined) {
  if (typeof value !== 'string') {
    return ''
  }

  return [...value.replaceAll(/[\p{Cc}\s]+/gu, ' ').trim()].slice(0, searchMaxLength).join('').trim()
}

/** The same as `showItem`, in a transaction that is open. */
export async function showInTransaction(
  transaction: Transaction,
  userId: number,
  id: number,
  now = new Date(),
): Promise<Outcome> {
  const [result] = await transaction
    .update(items)
    .set({ hiddenAt: null, hiddenBy: null, hiddenReason: null })
    .where(and(eq(items.id, id), isNotNull(items.hiddenAt)))

  if (result.affectedRows === 1) {
    await recordAction(transaction, { action: 'item.show', itemId: id, userId }, now)

    return 'done'
  }

  return (await itemExists(transaction, id)) ? 'unchanged' : 'missing'
}

/**
 * Shows a hidden item again, and writes `item.show` in the log. The reason it was hidden stays
 * in the log.
 */
export async function showItem(db: Transactions, userId: number, id: number, now = new Date()): Promise<Outcome> {
  return db.transaction((transaction) => showInTransaction(transaction, userId, id, now))
}

/** The same as `unapproveItem`, in a transaction that is open. */
export async function unapproveInTransaction(
  transaction: Transaction,
  userId: number,
  id: number,
  now = new Date(),
): Promise<Outcome> {
  const [result] = await transaction
    .update(items)
    .set({ approvedAt: null, approvedBy: null })
    .where(and(eq(items.id, id), isNotNull(items.approvedAt)))

  if (result.affectedRows === 1) {
    await recordAction(transaction, { action: 'item.unapprove', itemId: id, userId }, now)

    return 'done'
  }

  return (await itemExists(transaction, id)) ? 'unchanged' : 'missing'
}

/**
 * Takes an approval back, and writes `item.unapprove` in the log: the item is what the filter
 * said again.
 */
export async function unapproveItem(db: Transactions, userId: number, id: number, now = new Date()): Promise<Outcome> {
  return db.transaction((transaction) => unapproveInTransaction(transaction, userId, id, now))
}

/** Whether there is an item with this number. */
async function itemExists(db: Pick<Database, 'select'>, id: number) {
  const found = await db.select({ id: items.id }).from(items).where(eq(items.id, id))

  return found.length > 0
}
