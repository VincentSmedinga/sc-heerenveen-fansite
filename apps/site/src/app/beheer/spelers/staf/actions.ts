'use server'

import { redirect } from 'next/navigation'

import type { StaffFormState } from '#src/beheer/staff-fields'

import { adminFailure } from '#src/beheer/failure'
import { parseItemId } from '#src/beheer/items'
import { requireRole } from '#src/beheer/require-role'
import {
  addStaffMember,
  changeStaffMember,
  findStaffMember,
  listStaffSeasons,
  readStaffValues,
  removeStaffMember,
  validateStaff,
} from '#src/beheer/season-staff'
import { getDatabase } from '#src/database'
import { forgettingPlayerPages } from '#src/player-cache'

import { staffPagePath, staffPath } from '../paths'

// The actions of the staff of a season (issue 3050). Only an editor keeps it. The season and
// the number of the line are bound to the action and are input from outside all the same. A
// form that is wrong comes back with the values kept, and one that works ends on the list of
// the season with a notice: both work without JavaScript. A write forgets the kept readings
// of the pages of players, which the staff on the page Spelers is cleared with.

export async function submitAddStaff(
  season: string,
  _previous: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const { userId } = await requireRole('owner', 'editor')
  const { db } = getDatabase()

  if (!(await listStaffSeasons(db)).includes(season)) {
    redirect(`${staffPagePath}?fout=seizoen`)
  }

  const values = readStaffValues(formData)
  const checked = validateStaff(values)

  if ('errors' in checked) {
    return { errors: checked.errors, values }
  }

  let outcome: Awaited<ReturnType<typeof addStaffMember>>

  try {
    outcome = await forgettingPlayerPages(() => addStaffMember(db, userId, season, checked.entry))
  } catch (error) {
    console.error(adminFailure('add a member of the staff', error))

    return { errors: { algemeen: 'Het staflid is niet opgeslagen. Probeer het nog eens.' }, values }
  }

  if (outcome.status === 'refused') {
    return { errors: outcome.errors, values }
  }

  redirect(staffPath(season, 'toegevoegd', outcome.status === 'missing' ? undefined : outcome.id))
}

export async function submitChangeStaff(
  memberId: number,
  _previous: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const { userId } = await requireRole('owner', 'editor')
  const id = parseItemId(memberId)

  if (id === undefined) {
    redirect(`${staffPagePath}?fout=weg`)
  }

  const values = readStaffValues(formData)
  const checked = validateStaff(values)

  if ('errors' in checked) {
    return { errors: checked.errors, values }
  }

  const { db } = getDatabase()
  let season: string | undefined
  let outcome: Awaited<ReturnType<typeof changeStaffMember>>

  try {
    season = (await findStaffMember(db, id))?.season
    outcome = await forgettingPlayerPages(() => changeStaffMember(db, userId, id, checked.entry))
  } catch (error) {
    console.error(adminFailure(`change member ${id} of the staff`, error))

    return { errors: { algemeen: 'Het staflid is niet opgeslagen. Probeer het nog eens.' }, values }
  }

  if (outcome.status === 'refused') {
    return { errors: outcome.errors, values }
  }

  redirect(
    outcome.status === 'missing'
      ? `${staffPagePath}?fout=weg`
      : staffPath(season, outcome.status === 'changed' ? 'opgeslagen' : 'ongewijzigd', outcome.id),
  )
}

/** Takes a member off the staff. The form is only a button, so nothing can be wrong with it. */
export async function submitRemoveStaff(memberId: number): Promise<void> {
  const { userId } = await requireRole('owner', 'editor')
  const id = parseItemId(memberId)

  if (id === undefined) {
    redirect(`${staffPagePath}?fout=weg`)
  }

  const { db } = getDatabase()
  let season: string | undefined
  let outcome: Awaited<ReturnType<typeof removeStaffMember>>

  try {
    season = (await findStaffMember(db, id))?.season
    outcome = await forgettingPlayerPages(() => removeStaffMember(db, userId, id))
  } catch (error) {
    console.error(adminFailure(`remove member ${id} of the staff`, error))
    redirect(`${staffPath(season)}${season === undefined ? '?' : '&'}fout=niet-weggehaald`)
  }

  redirect(outcome === 'missing' ? `${staffPagePath}?fout=weg` : staffPath(season, 'weggehaald', id))
}
