import { and, asc, eq, gte, inArray, isNotNull, type SQL } from 'drizzle-orm'

import type { Database } from './client.ts'
import type { AuditAction } from './schema.ts'

import { adminUsers, auditDetailMaxLength, auditLog } from './schema.ts'

/**
 * What a row of the log says: who did what to which item, article or match, and why. Nothing
 * else of the request goes in.
 */
export type AuditEntry = {
  action: AuditAction
  /** What changed, for an action that changes values: the part and its values. */
  detail?: string
  itemId: number
  /** Why, for an action that has a reason, such as hiding an item. */
  reason?: string | undefined
  /**
   * The account that did it: its id, not its address. `null` is the importer, which has no
   * account: the log then says "de import".
   */
  userId: null | number
}

/**
 * Whether the log has a row for this item with one of these actions, for a step that must
 * leave alone what an editor did, as `migrateClubNamePeriods`.
 */
export async function hasLoggedAction(
  db: Pick<Database, 'select'>,
  itemId: number,
  actions: readonly AuditAction[],
): Promise<boolean> {
  return (await listLoggedActions(db, [itemId], actions)).length > 0
}

/**
 * The rows of the log from this moment on that an account made, the oldest first: what the
 * editors did. The lines of the importer are left out, because it has no account.
 */
export async function listAccountActionsSince(db: Pick<Database, 'select'>, since: Date) {
  return readLog(db, and(gte(auditLog.createdAt, since), isNotNull(auditLog.userId)))
}

/**
 * The rows of the log with one of these actions for these items, the oldest first, with the
 * action, the detail, the id and the first name of the account that did each; the id and the
 * name are `null` for a row of the importer, which has no account.
 */
export async function listLoggedActions(
  db: Pick<Database, 'select'>,
  itemIds: readonly number[],
  actions: readonly AuditAction[],
) {
  return readLog(db, and(inArray(auditLog.itemId, [...itemIds]), inArray(auditLog.action, [...actions])))
}

/**
 * The one function that writes to the log of the admin, and the only code that touches the
 * table `audit_log`: every action of the admin calls it, in the same transaction as the change
 * itself, so there is no change without a row and no row without a change. The importer calls
 * it too, for what it does to a match an editor filled in, and when it hides a new version of
 * a story that an editor hid. It only adds. Nothing in the site or the importer changes or
 * removes a row, and a test of the site keeps it that way. The one read of the log is
 * `readLog` above.
 *
 * It copies the five fields it knows and nothing else, so a request body or a token can't end
 * up in the log by accident. A `detail` that is too long is cut off with an ellipsis.
 */
export async function recordAction(
  db: Pick<Database, 'insert'>,
  { action, detail, itemId, reason, userId }: AuditEntry,
  now = new Date(),
) {
  await db.insert(auditLog).values({
    action,
    createdAt: now,
    detail: detail === undefined ? null : shorten(detail),
    itemId,
    reason: reason ?? null,
    userId,
  })
}

/** The one read of the log, which the functions above narrow. */
async function readLog(db: Pick<Database, 'select'>, where: SQL | undefined) {
  return db
    .select({
      action: auditLog.action,
      at: auditLog.createdAt,
      detail: auditLog.detail,
      firstName: adminUsers.firstName,
      itemId: auditLog.itemId,
      userId: auditLog.userId,
    })
    .from(auditLog)
    .leftJoin(adminUsers, eq(adminUsers.id, auditLog.userId))
    .where(where)
    .orderBy(asc(auditLog.id))
}

/** The text, or its start and an ellipsis when it does not fit in a `detail`. */
function shorten(text: string): string {
  return text.length <= auditDetailMaxLength ? text : `${text.slice(0, auditDetailMaxLength - 1)}…`
}
