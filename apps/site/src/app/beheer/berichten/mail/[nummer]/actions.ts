'use server'

import { editorRoles } from '@fansite/db/schema'
import { redirect } from 'next/navigation'

import { decideLine, decideOpenLines, type Decision, undoLine } from '#src/beheer/doubtful-mail'
import { parseItemId } from '#src/beheer/items'
import { requireRole, sendToLoginForMail } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'

import { mailPagePath } from './paths'

// The actions of the page of a mail about doubtful items (issue 2091). The page binds the
// number of the mail and of the line to each action, which Next.js keeps encrypted in the form.
// They are input from outside all the same, so they are checked again, and the lines they
// change are those the database has for the mail. Every action posts: opening a link never
// changes anything.

/** "Op de site zetten" on one line. */
export async function submitDoubtfulApprove(mailNumber: number, lineNumber: number) {
  await decideOne(mailNumber, lineNumber, 'approve')
}

/** "Alles op de site zetten": the open lines of this mail. */
export async function submitDoubtfulApproveAll(mailNumber: number) {
  await decideAll(mailNumber, 'approve')
}

/** "Niet plaatsen" on one line: the copies are hidden, with a fixed reason. */
export async function submitDoubtfulReject(mailNumber: number, lineNumber: number) {
  await decideOne(mailNumber, lineNumber, 'reject')
}

/** "Alles niet plaatsen": the open lines of this mail. */
export async function submitDoubtfulRejectAll(mailNumber: number) {
  await decideAll(mailNumber, 'reject')
}

/** "Herstellen": takes an approval or a "Niet plaatsen" back. */
export async function submitDoubtfulUndo(mailNumber: number, lineNumber: number) {
  const { mailId, userId } = await editorAndMail(mailNumber)
  const lineId = parseItemId(lineNumber)
  const outcome = lineId === undefined ? 'missing' : await undoLine(getDatabase().db, userId, mailId, lineId)

  redirect(
    outcome === 'missing'
      ? mailPagePath(mailId, { fout: 'weg' })
      : mailPagePath(mailId, { gedaan: outcome === 'skipped' ? 'al-besloten' : 'teruggedraaid', regel: lineId! }),
  )
}

async function decideAll(mailNumber: unknown, decision: Decision) {
  const { mailId, userId } = await editorAndMail(mailNumber)
  const { done, skipped } = await decideOpenLines(getDatabase().db, userId, mailId, decision)

  redirect(
    mailPagePath(mailId, {
      aantal: done,
      gedaan: decision === 'approve' ? 'alles-geplaatst' : 'alles-niet-geplaatst',
      over: skipped,
    }),
  )
}

async function decideOne(mailNumber: unknown, lineNumber: unknown, decision: Decision) {
  const { mailId, userId } = await editorAndMail(mailNumber)
  const lineId = parseItemId(lineNumber)
  const outcome =
    lineId === undefined ? 'missing' : await decideLine(getDatabase().db, userId, mailId, lineId, decision)

  redirect(
    outcome === 'missing'
      ? mailPagePath(mailId, { fout: 'weg' })
      : mailPagePath(mailId, {
          gedaan: outcome === 'skipped' ? 'al-besloten' : decision === 'approve' ? 'geplaatst' : 'niet-geplaatst',
          regel: lineId!,
        }),
  )
}

/** The number of the mail and the account: without a session the login leads back here. */
async function editorAndMail(mailNumber: unknown) {
  const mailId = parseItemId(mailNumber)

  await sendToLoginForMail(mailId)

  const { userId } = await requireRole(...editorRoles)

  if (mailId === undefined) {
    redirect('/beheer')
  }

  return { mailId, userId }
}
