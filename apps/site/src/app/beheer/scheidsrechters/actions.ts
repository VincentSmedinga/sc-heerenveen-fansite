'use server'

import { redirect } from 'next/navigation'

import type { RefereeFormState } from '#src/beheer/referee-fields'

import { adminFailure } from '#src/beheer/failure'
import { parseItemId } from '#src/beheer/items'
import { mergeReferees, readRefereeValues, saveReferee, validateReferee } from '#src/beheer/referees'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'

import { refereeMergePath, refereePath, refereesPath } from './paths'

// The actions of the referees. Only an editor keeps them. The numbers bound to the actions are
// input from outside all the same, so each action looks the referees up again. Both forms work
// without JavaScript.

const gone = `${refereesPath}?fout=weg`

/** What the form that merges two referees shows after a merge that did not work. */
export type MergeRefereesState = { failure?: string }

/** Merges `otherId` into `keptId` and ends on the form of the referee that stayed. */
export async function submitMergeReferees(otherId: number, keptId: number): Promise<MergeRefereesState> {
  const { userId } = await requireRole('owner', 'editor')
  const other = parseItemId(otherId)
  const kept = parseItemId(keptId)

  if (other === undefined || kept === undefined) {
    redirect(gone)
  }

  let outcome: Awaited<ReturnType<typeof mergeReferees>>

  try {
    outcome = await mergeReferees(getDatabase().db, userId, { keptId: kept, otherId: other })
  } catch (error) {
    console.error(adminFailure(`merge referee ${other} into referee ${kept}`, error))

    return { failure: 'De scheidsrechters zijn niet samengevoegd. Er is niets veranderd. Probeer het nog eens.' }
  }

  if (outcome.status !== 'done') {
    redirect(refereeMergePath({ id: other, withId: kept }))
  }

  redirect(refereePath(kept, 'samengevoegd'))
}

export async function submitReferee(
  id: number,
  _previous: RefereeFormState,
  formData: FormData,
): Promise<RefereeFormState> {
  const { userId } = await requireRole('owner', 'editor')
  const referee = parseItemId(id)

  if (referee === undefined) {
    redirect(gone)
  }

  const values = readRefereeValues(formData)
  const errors = validateReferee(values)

  if (Object.keys(errors).length > 0) {
    return { errors, values }
  }

  let outcome: Awaited<ReturnType<typeof saveReferee>>

  try {
    outcome = await saveReferee(getDatabase().db, userId, referee, values)
  } catch (error) {
    console.error(adminFailure(`save referee ${referee}`, error))

    return {
      errors: {},
      failure: 'De scheidsrechter is niet opgeslagen. Er is niets veranderd. Probeer het nog eens.',
      values,
    }
  }

  if (outcome.status === 'missing') {
    redirect(gone)
  }
  if (outcome.status === 'taken') {
    return {
      errors: { achternaam: `Deze naam hoort al bij ${outcome.other}. Voeg de twee samen als het dezelfde man is.` },
      values,
    }
  }

  redirect(refereePath(referee, outcome.status === 'done' ? 'opgeslagen' : 'niets'))
}
