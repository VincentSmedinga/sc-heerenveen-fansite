'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { parseLastDay, switchBlackThemeOff, switchBlackThemeOn } from '#src/beheer/black-theme'
import { adminFailure } from '#src/beheer/failure'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'

import type { themeNotices } from './paths'

import { themePath } from './paths'

/** The page with its notice. The moment makes each notice a new one, so it gets the focus. */
const noticePath = (notice: keyof typeof themeNotices) => `${themePath}?melding=${notice}&keer=${Date.now()}`

/** What the form of the last day shows after a save that did not work. */
export type ThemeFormState = { error?: string; failure?: string; lastDay?: string }

/**
 * Switches the black theme on until and including the day of the form, or changes that day
 * (issue 3081). For the owner only.
 */
export async function submitLastDay(_previous: ThemeFormState, formData: FormData): Promise<ThemeFormState> {
  const { userId } = await requireRole('owner')
  const value = formData.get('dag')
  const parsed = parseLastDay(value)

  if ('error' in parsed) {
    return { error: parsed.error, lastDay: typeof value === 'string' ? value : '' }
  }

  try {
    await switchBlackThemeOn(getDatabase().db, userId, parsed.lastDay)
  } catch (error) {
    console.error(adminFailure('switch the black theme on', error))

    return { failure: 'Er is niets veranderd. Probeer het nog eens.', lastDay: parsed.lastDay }
  }

  // The header of every page follows the theme.
  revalidatePath('/', 'layout')
  redirect(noticePath('aan'))
}

/** Switches the black theme off. For the owner only. */
export async function submitOff() {
  const { userId } = await requireRole('owner')

  await switchBlackThemeOff(getDatabase().db, userId)
  revalidatePath('/', 'layout')
  redirect(noticePath('uit'))
}
