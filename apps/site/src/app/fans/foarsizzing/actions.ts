'use server'

import { getDatabase } from '#src/database'
import {
  aheadFieldName,
  type AheadResult,
  type AheadState,
  clubsOf,
  matchField,
  openFormMatch,
  parsePrediction,
  predictionFields,
  predictionPath,
  type PredictionState,
  savePrediction,
} from '#src/fans/prediction'
import { requireSupporter } from '#src/fans/require-supporter'

/**
 * Stores the prediction of the supporter who is logged in for a match, whose number is the
 * value of the button that sent the form (`matchField`). It sends a visitor without a session
 * to log in and a blocked account to its page (`requireSupporter`), and writes only for a match
 * whose form is open now, one of the matches to come (`openFormMatch`), and only before its
 * kick-off. It returns what the form shows: the errors per field, the values that were typed,
 * and whether it stored them.
 */
export async function savePredictionAction(_previous: PredictionState, formData: FormData): Promise<PredictionState> {
  const { supporterId } = await requireSupporter({ from: predictionPath })
  const { db } = getDatabase()
  const matchId = Number(formData.get(matchField))
  const match = await openFormMatch(db, matchId)
  const entries = Object.fromEntries(predictionFields.map((field) => [field, formData.get(field)]))

  if (match === undefined) {
    return { errors: {}, failure: 'closed', values: {} }
  }

  const parsed = parsePrediction(entries, clubsOf(match))

  if (parsed.errors !== undefined) {
    return { errors: parsed.errors, values: parsed.values }
  }

  const result = await savePrediction(db, { goals: parsed.goals, matchId, supporterId })

  return result.answer === 'closed'
    ? { errors: {}, failure: 'closed', values: parsed.values }
    : { errors: {}, saved: { changed: result.changed }, values: parsed.values }
}

/** The most matches one request may name: the page shows a handful, a hand-made form more. */
const maxMatches = 10

/**
 * Stores the predictions of the supporter who is logged in for the matches after the next, in
 * one request. The numbers of the matches are the values of the hidden fields `matchField`, and
 * the numbers of match 7 are `7-halftimeHome` and so on (`aheadFieldName`). Every match is
 * checked on its own, as the action for one match does: the form of the match must be open now
 * (`openFormMatch`), and the write checks the kick-off again. A match with nothing filled in is
 * skipped and is no error; a match that is half filled in, or has begun, fails alone and
 * leaves the others stored. It returns what the form shows for each match.
 */
export async function savePredictionsAction(_previous: AheadState, formData: FormData): Promise<AheadState> {
  const { supporterId } = await requireSupporter({ from: predictionPath })
  const { db } = getDatabase()
  const ids = [...new Set(formData.getAll(matchField).map(Number))]
    .filter((id) => Number.isSafeInteger(id))
    .slice(0, maxMatches)
  const results: Record<number, AheadResult> = {}

  for (const matchId of ids) {
    const entries = Object.fromEntries(
      predictionFields.map((field) => [field, formData.get(aheadFieldName(matchId, field))]),
    )
    const typed = Object.fromEntries(predictionFields.map((field) => [field, String(entries[field] ?? '').trim()]))
    const match = await openFormMatch(db, matchId)

    if (match === undefined) {
      results[matchId] = { errors: {}, failure: 'closed', values: typed }
    } else if (Object.values(typed).every((text) => text === '')) {
      results[matchId] = { empty: true, errors: {}, values: typed }
    } else {
      const parsed = parsePrediction(entries, clubsOf(match))

      if (parsed.errors !== undefined) {
        results[matchId] = { errors: parsed.errors, values: parsed.values }
      } else {
        const result = await savePrediction(db, { goals: parsed.goals, matchId, supporterId })

        results[matchId] =
          result.answer === 'closed'
            ? { errors: {}, failure: 'closed', values: parsed.values }
            : { errors: {}, saved: { changed: result.changed }, values: parsed.values }
      }
    }
  }

  return { results }
}
