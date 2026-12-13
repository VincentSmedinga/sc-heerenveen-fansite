'use server'

import { editorRoles } from '@fansite/db/schema'
import { redirect } from 'next/navigation'

import { type MailChoice, setMailChoice } from '#src/beheer/account-management'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'

import { myAccountPath } from './paths'

/** The fields of the form and the choice each one is about. */
const fields = [
  ['mail', 'conflictMail'],
  ['twijfelmail', 'doubtfulMail'],
] as const satisfies readonly (readonly [string, MailChoice])[]

/**
 * Turns the mails about a difference with Wikipedia (issue 1156) and about doubtful items
 * (issue 2091) on or off for the account that is logged in. Only an owner or an editor gets
 * those mails, so an author is refused. A value that is neither `aan` nor `uit` changes
 * nothing.
 */
export async function submitMailChoices(formData: FormData) {
  const { userId } = await requireRole(...editorRoles)
  let changed = false

  for (const [field, choice] of fields) {
    const value = formData.get(field)

    if (value === 'aan' || value === 'uit') {
      changed = (await setMailChoice(getDatabase().db, userId, choice, value === 'aan')) || changed
    }
  }

  redirect(`${myAccountPath}?gedaan=${changed ? 'opgeslagen' : 'ongewijzigd'}`)
}
