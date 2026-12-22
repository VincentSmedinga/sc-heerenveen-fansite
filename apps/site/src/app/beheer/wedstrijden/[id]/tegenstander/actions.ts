'use server'

import { redirect } from 'next/navigation'

import { matchesPath, opponentsPath } from '#src/app/beheer/wedstrijden/paths'
import { parseItemId } from '#src/beheer/items'
import {
  chooseOpponentPerson,
  chooseScorerPerson,
  letImportChoose,
  letImportChooseScorer,
  nobodyValue,
} from '#src/beheer/opponent-choices'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'
import { forgettingPlayerPages } from '#src/player-cache'

// The actions of the screen with the opponent's players of a match (#2356, #2392). Only who may
// edit the match may use them. The numbers bound to an action are input from outside all the
// same.

/** Where the form that keeps a choice comes back to, with its error. */
export type ChoiceFormState = { error?: string }

type Db = ReturnType<typeof getDatabase>['db']

export async function submitChoice(
  matchId: number,
  rowId: number,
  _previous: ChoiceFormState,
  formData: FormData,
): Promise<ChoiceFormState> {
  return keepChoice(matchId, rowId, formData, 'bewaard', (db, userId, id, row, personId) =>
    chooseOpponentPerson(db, userId, { matchId: id, personId, rowId: row }),
  )
}

export async function submitLetImportChoose(matchId: number, rowId: number): Promise<void> {
  await removeChoice(matchId, rowId, (db, id, row) => letImportChoose(db, { matchId: id, rowId: row }))
}

export async function submitLetImportChooseScorer(matchId: number, goalId: number): Promise<void> {
  await removeChoice(matchId, goalId, (db, id, goal) => letImportChooseScorer(db, { goalId: goal, matchId: id }))
}

export async function submitScorerChoice(
  matchId: number,
  goalId: number,
  _previous: ChoiceFormState,
  formData: FormData,
): Promise<ChoiceFormState> {
  return keepChoice(matchId, goalId, formData, 'bewaard-doelpunt', (db, userId, id, goal, personId) =>
    chooseScorerPerson(db, userId, { goalId: goal, matchId: id, personId }),
  )
}

/** Keeps the choice of the form for a row or a scorer of this match. */
async function keepChoice(
  matchId: number,
  targetId: number,
  formData: FormData,
  done: string,
  keep: (db: Db, userId: number, matchId: number, targetId: number, personId: null | number) => Promise<string>,
): Promise<ChoiceFormState> {
  const { userId } = await requireRole('owner', 'editor')
  const id = parseItemId(matchId)
  const target = parseItemId(targetId)

  if (id === undefined || target === undefined) {
    redirect(`${matchesPath}?fout=weg`)
  }

  const value = formData.get('persoon')
  const personId = value === nobodyValue ? null : typeof value === 'string' ? parseItemId(value) : undefined

  if (personId === undefined) {
    return { error: 'Kies een profiel, of "Heeft geen profiel".' }
  }

  const outcome = await forgettingPlayerPages(() => keep(getDatabase().db, userId, id, target, personId))

  redirect(opponentsPath(id, { done: outcome === 'done' ? done : 'weg' }))
}

/** Lets the import choose again for a row or a scorer of this match. */
async function removeChoice(
  matchId: number,
  targetId: number,
  remove: (db: Db, matchId: number, targetId: number) => Promise<string>,
) {
  await requireRole('owner', 'editor')
  const id = parseItemId(matchId)
  const target = parseItemId(targetId)

  if (id === undefined || target === undefined) {
    redirect(`${matchesPath}?fout=weg`)
  }

  const outcome = await forgettingPlayerPages(() => remove(getDatabase().db, id, target))

  redirect(opponentsPath(id, { done: outcome === 'done' ? 'import' : 'weg' }))
}
