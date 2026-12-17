'use server'

import { redirect } from 'next/navigation'

import { matchesPath, quotesPath } from '#src/app/beheer/wedstrijden/paths'
import { parseItemId } from '#src/beheer/items'
import { addQuote, removeQuote, setForumThread } from '#src/beheer/match-quotes'
import {
  addQuoteFormErrorId,
  type AddQuoteFormState,
  addQuoteSummaryId,
  fullQuotesMessage,
  type ThreadFormState,
} from '#src/beheer/quote-fields'
import { checkQuote, checkThread, readQuoteValues } from '#src/beheer/quote-form'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'

// The actions of the screen of the quotes of forum members at a match. Only an editor, and the
// owner, enter them. The number of the match is bound to the action and is input from outside
// all the same, so each action checks it again. A form that is wrong returns to the form with
// the values kept; one that works ends on the screen with a notice. Both work without
// JavaScript.

/**
 * Adds a quote. Each field that is wrong gets its own error and nothing is stored. A match that
 * has the most quotes already, also when another editor filled the last place a moment ago,
 * comes back with an error that belongs to no field.
 */
export async function submitAddQuote(
  matchId: number,
  _previous: AddQuoteFormState,
  formData: FormData,
): Promise<AddQuoteFormState> {
  const { userId } = await requireRole('owner', 'editor')
  const id = parseItemId(matchId)
  const values = readQuoteValues(formData)

  if (id === undefined) {
    redirect(`${matchesPath}?fout=weg`)
  }

  const checked = checkQuote(values)

  if ('errors' in checked) {
    return { errors: checked.errors, focus: addQuoteSummaryId, values }
  }

  const outcome = await addQuote(getDatabase().db, userId, id, checked.quote)

  if (outcome === 'missing') {
    redirect(`${matchesPath}?fout=weg`)
  }
  if (outcome === 'full') {
    return { errors: { formulier: fullQuotesMessage }, focus: addQuoteFormErrorId, values }
  }

  redirect(quotesPath(id, 'toegevoegd'))
}

/**
 * Takes the quote of the button that was pressed away. A quote that is gone already, or that
 * belongs to another match, changes nothing, and the screen says so.
 */
export async function submitRemoveQuote(matchId: number, formData: FormData): Promise<void> {
  const { userId } = await requireRole('owner', 'editor')
  const id = parseItemId(matchId)

  if (id === undefined) {
    redirect(`${matchesPath}?fout=weg`)
  }

  const quoteId = parseItemId(formData.get('haal-weg'))
  const outcome = quoteId === undefined ? 'missing' : await removeQuote(getDatabase().db, userId, id, quoteId)

  redirect(quotesPath(id, outcome === 'removed' ? 'weggehaald' : 'al-weg'))
}

/**
 * Sets, changes or empties the link to the forum thread of a match. An address that is not an
 * address of the forum comes back to the field with an error and nothing is stored.
 */
export async function submitThread(
  matchId: number,
  _previous: ThreadFormState,
  formData: FormData,
): Promise<ThreadFormState> {
  const { userId } = await requireRole('owner', 'editor')
  const id = parseItemId(matchId)
  const typed = formData.get('draad')
  const value = typeof typed === 'string' ? typed : ''

  if (id === undefined) {
    redirect(`${matchesPath}?fout=weg`)
  }

  const checked = checkThread(value)

  if ('error' in checked) {
    return { error: checked.error, value }
  }

  const outcome = await setForumThread(getDatabase().db, userId, id, checked.thread)

  redirect(
    outcome === 'missing'
      ? `${matchesPath}?fout=weg`
      : quotesPath(
          id,
          outcome === 'unchanged' ? 'draad-ongewijzigd' : checked.thread === null ? 'draad-gewist' : 'draad-opgeslagen',
        ),
  )
}
