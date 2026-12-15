'use server'

import { redirect } from 'next/navigation'

import { getDatabase } from '#src/database'
import { reminderOffPaths, turnOffWithCode } from '#src/fans/reminder'

/**
 * The button "Herinnering uitzetten" of the link in a reminder: it turns the reminder off for
 * the supporter in the code, without logging in. A wrong or expired code changes nothing and
 * goes back to the page, which says so.
 */
export async function turnOffReminder(formData: FormData) {
  const code = formData.get('code')
  const done = await turnOffWithCode(getDatabase().db, code)

  redirect(
    done
      ? reminderOffPaths.done
      : `${reminderOffPaths.page}?code=${encodeURIComponent(typeof code === 'string' ? code : '')}`,
  )
}
