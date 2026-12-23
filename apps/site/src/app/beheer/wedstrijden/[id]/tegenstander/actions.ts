'use server'

import { redirect } from 'next/navigation'

import type { Namesake } from '#src/beheer/namesakes'

import { matchesPath, opponentsPath } from '#src/app/beheer/wedstrijden/paths'
import { parseItemId } from '#src/beheer/items'
import { namesakeOptions, type NewProfileState, readNewProfile } from '#src/beheer/new-profile'
import {
  type ChoiceOutcome,
  type ChoiceTarget,
  chooseNewProfile,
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
  return keepChoice(matchId, rowId, formData, 'bewaard', (db, userId, id, row, personId, keepSpelling) =>
    chooseOpponentPerson(db, userId, { keepSpelling, matchId: id, personId, rowId: row }),
  )
}

export async function submitLetImportChoose(matchId: number, rowId: number): Promise<void> {
  await removeChoice(matchId, rowId, (db, id, row) => letImportChoose(db, { matchId: id, rowId: row }))
}

export async function submitLetImportChooseScorer(matchId: number, goalId: number): Promise<void> {
  await removeChoice(matchId, goalId, (db, id, goal) => letImportChooseScorer(db, { goalId: goal, matchId: id }))
}

export async function submitNewProfile(
  matchId: number,
  rowId: number,
  previous: NewProfileState,
  formData: FormData,
): Promise<NewProfileState> {
  return keepNewProfile(matchId, rowId, previous, formData, 'bewaard', (id) => ({ rowId: id }))
}

export async function submitNewScorerProfile(
  matchId: number,
  goalId: number,
  previous: NewProfileState,
  formData: FormData,
): Promise<NewProfileState> {
  return keepNewProfile(matchId, goalId, previous, formData, 'bewaard-doelpunt', (id) => ({ goalId: id }))
}

export async function submitScorerChoice(
  matchId: number,
  goalId: number,
  _previous: ChoiceFormState,
  formData: FormData,
): Promise<ChoiceFormState> {
  return keepChoice(matchId, goalId, formData, 'bewaard-doelpunt', (db, userId, id, goal, personId, keepSpelling) =>
    chooseScorerPerson(db, userId, { goalId: goal, keepSpelling, matchId: id, personId }),
  )
}

/** Keeps the choice of the form for a row or a scorer of this match. */
async function keepChoice(
  matchId: number,
  targetId: number,
  formData: FormData,
  done: string,
  keep: (
    db: Db,
    userId: number,
    matchId: number,
    targetId: number,
    personId: null | number,
    keepSpelling: boolean,
  ) => Promise<ChoiceOutcome>,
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

  // Only the box of the chosen profile counts: without JavaScript others can be checked too.
  const keepSpelling = personId !== null && formData.getAll('bewaar').includes(String(personId))
  const outcome = await forgettingPlayerPages(() => keep(getDatabase().db, userId, id, target, personId, keepSpelling))

  redirect(
    opponentsPath(id, {
      done: outcome === 'missing' ? 'weg' : outcome === 'done' ? done : `${done}-schrijfwijze`,
    }),
  )
}

/**
 * Makes the profile of the form and gives it to the player, or gives him the profile with the
 * same name that the editor chose.
 */
async function keepNewProfile(
  matchId: number,
  targetId: number,
  previous: NewProfileState,
  formData: FormData,
  done: string,
  targetOf: (id: number) => ChoiceTarget,
): Promise<NewProfileState> {
  const { userId } = await requireRole('owner', 'editor')
  const id = parseItemId(matchId)
  const target = parseItemId(targetId)

  if (id === undefined || target === undefined) {
    redirect(`${matchesPath}?fout=weg`)
  }

  const { db } = getDatabase()
  const form = readNewProfile(formData)

  if (form.errors !== undefined) {
    // The question about the name and its answer stay, next to the error of a field.
    return { errors: form.errors, options: previous.options, values: form.values, who: form.who }
  }

  const chosen = targetOf(target)
  const outcome = await forgettingPlayerPages(async (): Promise<ChoiceOutcome | { namesakes: Namesake[] }> =>
    form.existing === undefined
      ? chooseNewProfile(db, userId, { matchId: id, profile: form.profile, target: chosen })
      : chosen.rowId === undefined
        ? chooseScorerPerson(db, userId, { goalId: chosen.goalId, matchId: id, personId: form.existing })
        : chooseOpponentPerson(db, userId, { matchId: id, personId: form.existing, rowId: chosen.rowId }),
  )

  if (typeof outcome === 'object') {
    return {
      errors: { wie: 'Er is al een profiel met deze naam. Kies dat profiel, of zeg dat het iemand anders is.' },
      options: namesakeOptions(outcome.namesakes),
      values: form.values,
    }
  }

  redirect(opponentsPath(id, { done: outcome === 'missing' ? 'weg' : done }))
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
