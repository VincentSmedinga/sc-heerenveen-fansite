'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { parseLastDay, parseMessage, switchBlackThemeOff, switchBlackThemeOn } from '#src/beheer/black-theme'
import { adminFailure } from '#src/beheer/failure'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'

import type { themeNotices } from './paths'

import { themePath } from './paths'

/** The page with its notice. The moment makes each notice a new one, so it gets the focus. */
const noticePath = (notice: keyof typeof themeNotices) => `${themePath}?melding=${notice}&keer=${Date.now()}`

/** What the form shows after a save that did not work, with what was filled in. */
export type ThemeFormState = {
  errors?: { lastDay?: string; message?: string }
  failure?: string
  lastDay?: string
  message?: string
}

/** Switches the black theme off. For the owner only. */
export async function submitOff() {
  const { userId } = await requireRole('owner')

  await switchBlackThemeOff(getDatabase().db, userId)
  revalidatePath('/', 'layout')
  redirect(noticePath('uit'))
}

/**
 * Switches the black theme on until and including the day of the form, or saves another day or
 * another text under the menu (issue 3081). For the owner only.
 */
export async function submitTheme(_previous: ThemeFormState, formData: FormData): Promise<ThemeFormState> {
  const { userId } = await requireRole('owner')
  const day = formData.get('dag')
  const text = formData.get('tekst')
  const filled = { lastDay: typeof day === 'string' ? day : '', message: typeof text === 'string' ? text : '' }
  const parsedDay = parseLastDay(day)
  const parsedText = parseMessage(text)

  if ('error' in parsedDay || 'error' in parsedText) {
    return {
      ...filled,
      errors: {
        ...('error' in parsedDay && { lastDay: parsedDay.error }),
        ...('error' in parsedText && { message: parsedText.error }),
      },
    }
  }

  try {
    await switchBlackThemeOn(getDatabase().db, userId, parsedDay.lastDay, parsedText.message)
  } catch (error) {
    console.error(adminFailure('switch the black theme on', error))

    return { ...filled, failure: 'Er is niets veranderd. Probeer het nog eens.' }
  }

  // The header of every page follows the theme.
  revalidatePath('/', 'layout')
  redirect(noticePath('aan'))
}
