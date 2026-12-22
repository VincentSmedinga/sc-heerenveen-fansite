'use server'

import { redirect } from 'next/navigation'

import { matchesPath, opponentsPath } from '#src/app/beheer/wedstrijden/paths'
import { parseItemId } from '#src/beheer/items'
import { chooseOpponentPerson, letImportChoose, nobodyValue } from '#src/beheer/opponent-choices'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'
import { forgettingPlayerPages } from '#src/player-cache'

// The actions of the screen with the opponent's players of a report (#2356). Only who may edit
// the report may use them. The numbers bound to an action are input from outside all the same.

/** Where the form that keeps a choice comes back to, with its error. */
export type ChoiceFormState = { error?: string }

export async function submitChoice(
  matchId: number,
  rowId: number,
  _previous: ChoiceFormState,
  formData: FormData,
): Promise<ChoiceFormState> {
  const { userId } = await requireRole('owner', 'editor')
  const id = parseItemId(matchId)
  const row = parseItemId(rowId)

  if (id === undefined || row === undefined) {
    redirect(`${matchesPath}?fout=weg`)
  }

  const value = formData.get('persoon')
  const personId = value === nobodyValue ? null : typeof value === 'string' ? parseItemId(value) : undefined

  if (personId === undefined) {
    return { error: 'Kies een persoon, of niemand die we kennen.' }
  }

  const outcome = await forgettingPlayerPages(() =>
    chooseOpponentPerson(getDatabase().db, userId, { matchId: id, personId, rowId: row }),
  )

  redirect(opponentsPath(id, { done: outcome === 'done' ? 'bewaard' : 'weg' }))
}

export async function submitLetImportChoose(matchId: number, rowId: number): Promise<void> {
  await requireRole('owner', 'editor')
  const id = parseItemId(matchId)
  const row = parseItemId(rowId)

  if (id === undefined || row === undefined) {
    redirect(`${matchesPath}?fout=weg`)
  }

  const outcome = await forgettingPlayerPages(() => letImportChoose(getDatabase().db, { matchId: id, rowId: row }))

  redirect(opponentsPath(id, { done: outcome === 'done' ? 'import' : 'weg' }))
}
