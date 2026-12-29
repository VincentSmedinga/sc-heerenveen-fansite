'use server'

import { redirect } from 'next/navigation'

import { matchesPath, recordPath } from '#src/app/beheer/wedstrijden/paths'
import { parseItemId, parseReason } from '#src/beheer/items'
import {
  contextOf,
  findPreviousLineUp,
  findPreviousOpponentLineUp,
  findRecordScreen,
  finishMatch,
  removeRecord,
  saveRecord,
} from '#src/beheer/match-records'
import {
  applyRecordButton,
  isEmptyLineUp,
  listId,
  readRecordButton,
  readRecordValues,
  type RecordFormState,
} from '#src/beheer/record-fields'
import { checkRecordForm } from '#src/beheer/record-form'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'
import { forgettingPlayerPages } from '#src/player-cache'

// The actions of the screen of a match record. Only an editor fills in a record, as with the
// matches. The number of the match is bound to the action and is input from outside all the
// same, so each action checks it again. A form that is wrong returns to the form with the
// values kept, and one that works ends on the screen with a notice: both work without
// JavaScript. Adding and removing a row are buttons of the same form, which the server answers
// with the form again.

/** Where the form that ends the match comes back to, with an error for each score. */
export type FinishFormState = {
  errors?: Partial<Record<'uitslag-wij' | 'uitslag-zij', string>>
  /** What the editor typed, which the form shows again with the errors. */
  values?: Record<'uitslag-wij' | 'uitslag-zij', string>
}

/** Where the form for taking the record away comes back to, with its error. */
export type RemoveRecordFormState = { error?: string }

/**
 * What a button of the form does: a row is added or removed and the form comes back with the
 * values kept, or the record is checked and saved. A record that can not be stored comes back
 * with its errors and is not saved. One that can be stored is saved as `klaar` only when the
 * rules have nothing to say; otherwise it is saved as `bezig` and the screen says why. A match
 * that is gone, or was not played, ends on the list with a notice. `basis` is what stands for
 * the record the form was opened on (`recordBasis`): a record that changed since is not
 * overwritten, and the form comes back with what was typed. The page binds it to the action.
 */
export async function submitRecord(
  matchId: number,
  basis: string | undefined,
  previous: RecordFormState,
  formData: FormData,
): Promise<RecordFormState> {
  const { userId } = await requireRole('owner', 'editor')
  const id = parseItemId(matchId)
  const { db } = getDatabase()
  const screen = id === undefined ? undefined : await findRecordScreen(db, id)

  if (id === undefined || screen === undefined) {
    redirect(`${matchesPath}?fout=weg`)
  }

  const values = readRecordValues(formData)
  const button = readRecordButton(formData)
  const version = previous.version + 1

  if (button.kind === 'previous') {
    // The line-up of the previous match goes in only while ours is empty, so nothing is written
    // over. The match is looked up again here: the form only says that the button was pressed.
    const previous = isEmptyLineUp(values) ? await findPreviousLineUp(db, screen.match, screen.squad) : undefined

    if (previous === undefined) {
      return { errors: {}, values, version, warnings: {} }
    }

    return {
      errors: {},
      focus: listId('speler', 'wij'),
      takenFrom: previous.label,
      values: {
        ...values,
        formatie: { ...values.formatie, wij: previous.formatie },
        wij: { ...values.wij, speler: previous.speler },
      },
      version,
      warnings: {},
    }
  }

  if (button.kind === 'previous-opponent') {
    // The same for the opponent: only while his line-up is empty, and nothing is written.
    const previous = isEmptyLineUp(values, 'zij') ? await findPreviousOpponentLineUp(db, screen.match) : undefined

    if (previous === undefined) {
      return { errors: {}, values, version, warnings: {} }
    }

    return {
      errors: {},
      focus: listId('speler', 'zij'),
      takenFromOpponent: previous.label,
      values: {
        ...values,
        formatie: { ...values.formatie, zij: previous.formatie },
        zij: { ...values.zij, speler: previous.speler },
      },
      version,
      warnings: {},
    }
  }

  if (button.kind !== 'save') {
    const moved = applyRecordButton(values, button)

    return {
      errors: {},
      focus: moved.focus,
      ...(moved.moved === undefined ? {} : { moved: moved.moved }),
      values: moved.values,
      version,
      warnings: {},
    }
  }

  const checked = checkRecordForm(values, contextOf(screen))

  if (checked.plan === undefined) {
    return { errors: checked.errors, values, version, warnings: checked.warnings }
  }

  // `klaar` only without errors; the record is kept as `bezig` otherwise.
  const downgraded = checked.plan.status === 'klaar' && Object.keys(checked.errors).length > 0
  const plan = downgraded ? { ...checked.plan, status: 'bezig' as const } : checked.plan
  const outcome = await forgettingPlayerPages(() => saveRecord(db, userId, id, plan, new Date(), basis))

  if (outcome.status === 'missing' || outcome.status === 'not-played') {
    redirect(`${matchesPath}?fout=weg`)
  }
  if (outcome.status === 'stale') {
    // Someone else saved the record since this form was opened: nothing is written, and the
    // form keeps what was typed so it is not lost.
    return {
      errors: {
        gegevens:
          'Sinds jij de gegevens opende, heeft iemand ze bewaard of kreeg een speler een andere persoon. Er is niets opgeslagen en je gegevens staan nog in het formulier. Open de gegevens in een nieuw tabblad om te zien wat er veranderde, en pas ze hier aan.',
      },
      values,
      version,
      warnings: checked.warnings,
    }
  }

  redirect(
    recordPath(
      id,
      // A save that asked for klaar and could not have it says so, even if nothing changed.
      downgraded
        ? 'nog-niet-klaar'
        : outcome.status === 'unchanged'
          ? 'ongewijzigd'
          : checked.plan.status === 'klaar'
            ? 'klaar'
            : 'opgeslagen',
    ),
  )
}

/**
 * Takes the record of a match away: its rows go and the goals go back to what Wikipedia said.
 * The reason is optional.
 */
export async function submitRemoveRecord(
  matchId: number,
  _previous: RemoveRecordFormState,
  formData: FormData,
): Promise<RemoveRecordFormState> {
  const { userId } = await requireRole('owner', 'editor')
  const id = parseItemId(matchId)

  if (id === undefined) {
    redirect(`${matchesPath}?fout=weg`)
  }

  const reason = parseReason(formData.get('reden'))

  if ('error' in reason) {
    return {
      error: 'Schrijf hoogstens 300 tekens.',
    }
  }

  const outcome = await forgettingPlayerPages(() => removeRecord(getDatabase().db, userId, id, reason.reason))

  redirect(
    outcome === 'missing'
      ? `${matchesPath}?fout=weg`
      : recordPath(id, outcome === 'done' ? 'weggehaald' : 'geen-gegevens'),
  )
}

/** The most goals a team scores in a match we accept, as the form of the match has it. */
const mostGoals = 99

/**
 * Ends a match that is still being played with the score the editor confirmed: the match gets
 * its result as an entry of the editors and is `played` from then on. The record stays as is.
 * A score that is not a whole number comes back with an error at its field. If the match is not
 * being played any more, such as when the import was first, nothing is written and the screen
 * of the record says so.
 */
export async function submitFinish(
  matchId: number,
  _previous: FinishFormState,
  formData: FormData,
): Promise<FinishFormState> {
  const { userId } = await requireRole('owner', 'editor')
  const id = parseItemId(matchId)

  if (id === undefined) {
    redirect(`${matchesPath}?fout=weg`)
  }

  const read = (name: 'uitslag-wij' | 'uitslag-zij') => {
    const value = formData.get(name)
    const text = typeof value === 'string' ? value.trim() : ''

    return /^\d{1,2}$/u.test(text) && Number(text) <= mostGoals ? Number(text) : undefined
  }
  const goalsFor = read('uitslag-wij')
  const goalsAgainst = read('uitslag-zij')

  if (goalsFor === undefined || goalsAgainst === undefined) {
    const error = `Vul een aantal doelpunten in, een heel getal van 0 tot ${mostGoals}.`

    const typed = (name: 'uitslag-wij' | 'uitslag-zij') => {
      const value = formData.get(name)

      return typeof value === 'string' ? value : ''
    }

    return {
      errors: {
        ...(goalsFor === undefined ? { 'uitslag-wij': error } : {}),
        ...(goalsAgainst === undefined ? { 'uitslag-zij': error } : {}),
      },
      values: { 'uitslag-wij': typed('uitslag-wij'), 'uitslag-zij': typed('uitslag-zij') },
    }
  }

  const outcome = await forgettingPlayerPages(() =>
    finishMatch(getDatabase().db, userId, id, { goalsAgainst, goalsFor }),
  )

  redirect(
    outcome === 'missing'
      ? `${matchesPath}?fout=weg`
      : recordPath(id, outcome === 'done' ? 'afgelopen' : 'al-afgelopen'),
  )
}
