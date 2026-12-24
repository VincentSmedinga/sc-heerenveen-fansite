import { getDatabase } from '#src/database'

import { sessionToken } from './require-role'
import { findSession } from './sessions'

/**
 * Whether who looks may open the report of a match, as its pages check with
 * `requireRole('owner', 'editor')`. It redirects nobody: the slot of the bar draws nothing
 * for another role, and leaves the answer to the page.
 */
export async function mayEditReports() {
  const token = await sessionToken()
  const session = token === undefined ? undefined : await findSession(getDatabase().db, token)

  return session !== undefined && session.role !== 'author'
}
