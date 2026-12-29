'use server'

import { oldSiteGoalsReason, secondSourceOf } from '@fansite/db/match-conflicts'
import { contentsToken, describeContents, readMatchContents } from '@fansite/db/match-contents'
import { editorRoles } from '@fansite/db/schema'
import { redirect } from 'next/navigation'

import type { AddFormState } from '#src/beheer/match-add-fields'

import { adminFailure } from '#src/beheer/failure'
import { parseItemId, parseReason } from '#src/beheer/items'
import { addMatch, deleteAddedMatch, listClubChoices, readAddValues, validateAdd } from '#src/beheer/match-additions'
import {
  decideDifference,
  decideHeldChange,
  findDifference,
  findHeldChange,
  findMatch,
  saveEntry,
  storedEntryGoals,
  undoEntry,
} from '#src/beheer/match-entries'
import {
  addGoalId,
  type FormPart,
  formParts,
  goalFieldId,
  isUntouchedGoal,
  type MatchFormState,
  mergePart,
  padGoals,
} from '#src/beheer/match-fields'
import { newGoal, readButton, readValues, validate, valuesOf } from '#src/beheer/match-form'
import { hideReport, showReport } from '#src/beheer/match-reports'
import {
  columnParts,
  type FormColumn,
  isFormColumn,
  nextWithGap,
  readMatchGaps,
  seasonTablePath,
} from '#src/beheer/quality-table'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'
import { forgettingPlayerPages } from '#src/player-cache'

import { backPathOf, matchesPath, matchPartPath, matchPath, reportPath } from './paths'

// The actions of the matches. Only an editor fills in a match, as with the articles. The
// number of the match is bound to the action (`submitMatch.bind(null, id)`) and is input from
// outside all the same, so each action checks it again. A form that is wrong returns to the
// form with the values kept, and one that works ends on the page of the match with a notice:
// both work without JavaScript. Adding and removing a goal are buttons of the same form, which
// the server answers with the form again.

/** Where the form that decides a difference comes back to, with its error. */
export type ConflictFormState = { error?: string }

/** Where the form that decides a held change of Wikipedia comes back to, with its error. */
export type HeldChangeFormState = {
  /** What goes with the match when it is taken away, which the editor still has to confirm. */
  confirm?: { lost: string; token: string }
  error?: string
  /** The reason as it was sent, so it stays in the field for the confirmation. */
  reason?: string | undefined
}

/** Where the form for removing the entry of a match comes back to, with its error. */
export type RemoveFormState = { error?: string }

/**
 * Adds a match that no import reads (issue 970). A form that is wrong comes back with the
 * values kept and an error at each field, and one that works ends on the form of the new match,
 * where the goals and the record are filled in as for any other match.
 */
export async function submitAddMatch(_previous: AddFormState, formData: FormData): Promise<AddFormState> {
  const { userId } = await requireRole('owner', 'editor')
  const { db } = getDatabase()
  const values = readAddValues(formData)
  const checked = validateAdd(values, await listClubChoices(db))

  if (checked.errors !== undefined) {
    return { errors: checked.errors, values }
  }

  let outcome: Awaited<ReturnType<typeof addMatch>>

  try {
    outcome = await forgettingPlayerPages(() => addMatch(db, userId, checked.entry))
  } catch (error) {
    console.error(adminFailure('add a match', error))

    return { errors: { algemeen: 'De wedstrijd is niet opgeslagen. Probeer het nog eens.' }, values }
  }

  if (outcome.status === 'refused') {
    return { errors: outcome.errors, values }
  }

  redirect(matchPath(outcome.id, 'toegevoegd'))
}

/**
 * Decides a difference between Wikipedia and the entry of the editors, or between two sources
 * of a match: "overnemen" takes the other value over for that part, "houden" keeps the match.
 * The reason is optional. The number of the difference is bound to the
 * action and checked again, and one that is decided already (by someone else, or by the import
 * after seven days) ends on the list with a notice.
 */
export async function submitConflict(
  changeId: number,
  _previous: ConflictFormState,
  formData: FormData,
): Promise<ConflictFormState> {
  const { userId } = await requireRole('owner', 'editor')
  const id = parseItemId(changeId)
  const difference = id === undefined ? undefined : await findDifference(getDatabase().db, id)

  if (id === undefined || difference === undefined || difference.matchId === null) {
    redirect(`${matchesPath}?fout=besloten`)
  }

  const decision = formData.get('besluit')
  // The kept goals of the archive of the Fansite (#2856) have words of their own.
  const keptGoals = difference.reason === oldSiteGoalsReason

  if (decision !== 'overnemen' && decision !== 'houden') {
    return {
      error: keptGoals
        ? 'Kies of je de lijst overneemt of niet.'
        : 'Kies of je Wikipedia overneemt of je invoer houdt.',
    }
  }

  const reason = parseReason(formData.get('reden'))

  if ('error' in reason) {
    return {
      error: 'Schrijf hoogstens 300 tekens.',
    }
  }

  // A difference between two sources (#974) has its own notice: no entry is involved.
  const notice = keptGoals ? 'lijst-' : secondSourceOf(difference.reason) === undefined ? '' : 'bron-'
  const outcome = await forgettingPlayerPages(() =>
    decideDifference(getDatabase().db, userId, id, decision === 'overnemen' ? 'take-over' : 'keep', reason.reason),
  )

  redirect(
    outcome === 'done'
      ? matchPath(difference.matchId, `${notice}${decision === 'overnemen' ? 'overgenomen' : 'gehouden'}`)
      : outcome === 'no-proposal'
        ? matchPath(difference.matchId, keptGoals ? 'lijst-niet-gelukt' : 'niet-gelukt')
        : outcome === 'record'
          ? matchPath(difference.matchId, 'van-de-gegevens')
          : `${matchesPath}?fout=besloten`,
  )
}

/**
 * Deletes a match the editors added, after the reason is given. Only a match with the source
 * `redactie` goes: the answer for any other match is the page of the match with a notice.
 */
export async function submitDeleteMatch(
  matchId: number,
  _previous: RemoveFormState,
  formData: FormData,
): Promise<RemoveFormState> {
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

  const outcome = await forgettingPlayerPages(() => deleteAddedMatch(getDatabase().db, userId, id, reason.reason))

  redirect(
    outcome === 'missing'
      ? `${matchesPath}?fout=weg`
      : outcome === 'not-ours'
        ? matchPath(id, 'niet-van-ons')
        : `${matchesPath}?gedaan=wedstrijd-weg`,
  )
}

/**
 * Decides a change that Wikipedia holds back: "overnemen" makes the match what Wikipedia says
 * now (or removes it, when the page does not name it any more), "afwijzen" leaves the match as
 * it is. The reason is optional. The number of the change is bound to the
 * action and checked again, and one that is decided already (by someone else, by the command or
 * by the import after seven days) or whose match is gone ends on the list with a notice.
 */
export async function submitHeldChange(
  changeId: number,
  _previous: HeldChangeFormState,
  formData: FormData,
): Promise<HeldChangeFormState> {
  const { userId } = await requireRole('owner', 'editor')
  const id = parseItemId(changeId)
  const change = id === undefined ? undefined : await findHeldChange(getDatabase().db, id)

  if (id === undefined || change === undefined) {
    redirect(`${matchesPath}?fout=besloten`)
  }

  const decision = formData.get('besluit')

  if (decision !== 'overnemen' && decision !== 'afwijzen') {
    return { error: 'Kies of je Wikipedia overneemt of de wijziging afwijst.' }
  }

  const reason = parseReason(formData.get('reden'))

  if ('error' in reason) {
    return {
      error: 'Schrijf hoogstens 300 tekens.',
    }
  }

  const confirmed = formData.get('bevestigd')
  const outcome = await forgettingPlayerPages(() =>
    decideHeldChange(
      getDatabase().db,
      userId,
      id,
      decision === 'overnemen' ? 'take-over' : 'keep',
      reason.reason,
      new Date(),
      typeof confirmed === 'string' ? confirmed : undefined,
    ),
  )

  // Taking the match away also takes what hangs on it: the editor confirms that first, and
  // once more when something was added since (issue 2431).
  if (outcome === 'needs-confirmation') {
    const contents = (await readMatchContents(getDatabase().db, [change.matchId])).get(change.matchId)

    if (contents !== undefined) {
      return { confirm: { lost: describeContents(contents), token: contentsToken(contents) }, reason: reason.reason }
    }
  }

  redirect(
    outcome === 'done'
      ? decision === 'overnemen' && change.newValue === null
        ? `${matchesPath}?gedaan=verwijderd`
        : matchPath(change.matchId, decision === 'overnemen' ? 'wikipedia-overgenomen' : 'wijziging-afgewezen')
      : outcome === 'no-proposal'
        ? matchPath(change.matchId, 'wijziging-niet-gelukt')
        : outcome === 'gone'
          ? `${matchesPath}?fout=weg`
          : `${matchesPath}?fout=besloten`,
  )
}

/**
 * Takes the written report of a match off the site (issue 2873). The page of the match on the
 * site reads it on each request, so it is gone at once.
 */
export async function submitHideReport(matchId: number) {
  await setReport(matchId, 'verbergen')
}

/**
 * What a button of the form of a match does: a goal is added or removed and the form comes back
 * with the values kept, or the form is checked and saved. A match that is gone ends on the list
 * with a notice.
 */
export async function submitMatch(
  matchId: number,
  _previous: MatchFormState,
  formData: FormData,
): Promise<MatchFormState> {
  return submitForm(matchId, undefined, undefined, formData)
}

/**
 * The same for one part of the form (issue 1162): only the fields of that part come from the
 * form, and the others are what the database holds now. A save ends on the page of the part,
 * with the address the editor came from (`back`) kept for "Annuleren".
 */
export async function submitMatchPart(
  matchId: number,
  part: FormPart,
  back: string | undefined,
  column: string | undefined,
  _previous: MatchFormState,
  formData: FormData,
): Promise<MatchFormState> {
  // The role first, so a call without a session goes to the login page whatever it sends.
  await requireRole('owner', 'editor')

  if (!formParts.includes(part)) {
    redirect(`${matchesPath}?fout=weg`)
  }

  return submitForm(matchId, part, backPathOf(back), formData, isFormColumn(column) ? column : undefined)
}

/**
 * Takes the entry of a match away: the match goes back to what it was before the first entry,
 * and the import reads what Wikipedia says again. The reason is optional.
 */
export async function submitRemoveEntry(
  matchId: number,
  _previous: RemoveFormState,
  formData: FormData,
): Promise<RemoveFormState> {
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

  const outcome = await forgettingPlayerPages(() => undoEntry(getDatabase().db, userId, id, reason.reason))

  redirect(
    outcome === 'missing'
      ? `${matchesPath}?fout=weg`
      : matchPath(id, outcome === 'done' ? 'weggehaald' : 'geen-invoer'),
  )
}

/** Puts a hidden written report on the site again. */
export async function submitShowReport(matchId: number) {
  await setReport(matchId, 'tonen')
}

async function setReport(matchId: number, what: 'tonen' | 'verbergen') {
  const { userId } = await requireRole(...editorRoles)
  const id = parseItemId(matchId)

  if (id === undefined) {
    redirect(`${matchesPath}?fout=weg`)
  }

  const { db } = getDatabase()
  const found = what === 'verbergen' ? await hideReport(db, userId, id) : await showReport(db, userId, id)

  redirect(
    found
      ? reportPath(id, what === 'verbergen' ? 'verslag-verborgen' : 'verslag-getoond')
      : matchPath(id, 'geen-geschreven-verslag'),
  )
}

async function submitForm(
  matchId: number,
  part: FormPart | undefined,
  back: string | undefined,
  formData: FormData,
  column?: FormColumn,
): Promise<MatchFormState> {
  const { userId } = await requireRole('owner', 'editor')
  const id = parseItemId(matchId)
  const found = id === undefined ? undefined : await findMatch(getDatabase().db, id)

  if (id === undefined || found === undefined) {
    redirect(`${matchesPath}?fout=weg`)
  }

  const read = readValues(formData)
  const sent =
    part === undefined ? read : mergePart(part, read, valuesOf(found.match, found.goals, found.stadiumBesideText))
  // The goals of a match with a record are the record's: the form shows them, and sends none.
  const values = found.hasRecord ? { ...sent, doelpunten: [] } : sent
  const button = readButton(formData)

  if (button.kind === 'add') {
    return {
      errors: {},
      focus: goalFieldId(values.doelpunten.length + 1, 'minuut'),
      values: { ...values, doelpunten: [...values.doelpunten, newGoal()] },
    }
  }
  if (button.kind === 'remove') {
    const doelpunten = values.doelpunten.filter((_goal, index) => index + 1 !== button.number)

    return {
      errors: {},
      // The focus goes to the goal that took the place of the removed one, or else to the
      // button that adds one: the button that was pressed is gone.
      focus: doelpunten.length >= button.number ? goalFieldId(button.number, 'minuut') : addGoalId,
      values: { ...values, doelpunten },
    }
  }

  // A goal nobody filled in is a row the form made for the result, and is not a goal.
  const given = { ...values, doelpunten: values.doelpunten.filter((goal) => !isUntouchedGoal(goal)) }
  const checked = validate(given, {
    competition: found.match.competition,
    dataSource: found.match.dataSource,
    home: found.match.home,
    opponent: found.match.opponent,
    squad: found.squad,
    stadiumIds: found.stadiums.map((stadium) => stadium.id),
  })

  if (checked.errors !== undefined) {
    // The form comes back with as many goals as the result asks for, as the page opens.
    return { errors: checked.errors, values: found.hasRecord ? given : padGoals(given) }
  }
  // A match with a record is played, or still being played: it is `scheduled` until the button
  // "Wedstrijd afgelopen" or the import gives it a result.
  const keepsRecord =
    checked.entry.result.status === 'played' ||
    (checked.entry.result.status === 'scheduled' && found.match.status === 'scheduled')

  if (found.hasRecord && !keepsRecord) {
    return {
      errors: {
        status:
          'Een wedstrijd met wedstrijdgegevens blijft gespeeld, of wordt nog gespeeld. Haal eerst de gegevens weg.',
      },
      values: given,
    }
  }

  // The goals stay what the record made them.
  const entry = found.hasRecord ? { ...checked.entry, goals: storedEntryGoals(found.goals) } : checked.entry
  const outcome = await forgettingPlayerPages(() => saveEntry(getDatabase().db, userId, id, entry, checked.reason))

  const done = outcome.status === 'saved' ? 'opgeslagen' : 'ongewijzigd'

  // "Opslaan en volgende" (issue 1163) goes on to the next match of the season with a gap in
  // the column of the table, or back to the table when the column is complete.
  if (outcome.status !== 'missing' && column !== undefined && formData.get('knop') === 'volgende') {
    const next = nextWithGap(await readMatchGaps(getDatabase().db, found.match.season), id, column)

    redirect(
      next === undefined
        ? seasonTablePath(found.match.season, undefined, 'kolom-compleet')
        : matchPartPath(next.id, columnParts[column], { back, column, done: `volgende-${done}` }),
    )
  }

  redirect(
    outcome.status === 'missing'
      ? `${matchesPath}?fout=weg`
      : part === undefined
        ? matchPath(id, done)
        : matchPartPath(id, part, { back, done }),
  )
}
