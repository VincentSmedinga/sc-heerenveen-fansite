'use server'

import { editorRoles } from '@fansite/db/schema'
import { redirect } from 'next/navigation'

import { parseItemId } from '#src/beheer/items'
import { handleMessage, readNote, removeMessage, saveNote } from '#src/beheer/reader-messages'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'

import { confirmPath, noticePath, readerMessagesPath } from './paths'

// The buttons of Lezerspost. The page binds the number of the message to each, which is input
// from outside all the same. Every one ends on the screen with a notice, so it works without
// JavaScript.

/** The first "Verwijderen": it only asks to confirm, so nothing changes yet. */
export async function askToRemoveMessage(id: number) {
  redirect(confirmPath(await check(id)))
}

export async function markMessageHandled(id: number, formData: FormData) {
  const number = await check(id)
  const note = readNote(formData.get('notitie'))

  if (note === undefined) {
    redirect(noticePath('te-lang', number))
  }

  const done = await handleMessage(getDatabase().db, number, note)

  redirect(noticePath(done ? 'afgehandeld' : 'weg', number))
}

export async function removeReaderMessage(id: number) {
  const number = await check(id)
  const done = await removeMessage(getDatabase().db, number)

  redirect(noticePath(done ? 'verwijderd' : 'weg', number))
}

export async function saveMessageNote(id: number, formData: FormData) {
  const number = await check(id)
  const note = readNote(formData.get('notitie'))

  if (note === undefined) {
    redirect(noticePath('te-lang', number))
  }

  const found = await saveNote(getDatabase().db, number, note)

  redirect(noticePath(found ? 'opgeslagen' : 'weg', number))
}

/** Who may press the button, and which message it is about. */
async function check(id: number) {
  await requireRole(...editorRoles)

  const number = parseItemId(id)

  if (number === undefined) {
    redirect(readerMessagesPath)
  }

  return number
}
