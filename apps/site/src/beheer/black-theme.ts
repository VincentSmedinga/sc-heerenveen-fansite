import type { Database } from '@fansite/db/client'

import { blackTheme } from '@fansite/db/schema'
import { eq } from 'drizzle-orm'

import { blackThemeId } from '#src/black-theme'
import { dutchDay } from '#src/dutch-day'

import { recordAction } from './audit-log'

/** How many days after today the last day is filled in when the theme is switched on. */
const defaultDays = 7

/** The most characters of the text under the menu, the length of `black_theme.message`. */
export const messageLimit = 300

/** The last day from the form, or the error to show at the field. */
export function parseLastDay(value: unknown, now = new Date()): { error: string } | { lastDay: string } {
  const text = typeof value === 'string' ? value : ''
  const day = new Date(`${text}T00:00:00Z`)

  // A day that doesn't exist, such as 30 February, comes back as another one.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || Number.isNaN(day.getTime()) || !day.toISOString().startsWith(text)) {
    return { error: 'Vul de laatste dag in.' }
  }

  if (text < dutchDay(now)) {
    return { error: 'Kies vandaag of een latere dag.' }
  }

  return { lastDay: text }
}

/** The text from the form as one paragraph, or the error to show at the field. */
export function parseMessage(value: unknown): { error: string } | { message: string } {
  const message = (typeof value === 'string' ? value : '').replace(/\s+/g, ' ').trim()

  // Counted as MariaDB counts, by character, so an emoji is one.
  if ([...message].length > messageLimit) {
    return { error: `Maak de tekst korter: hoogstens ${messageLimit} tekens.` }
  }

  return { message }
}

/** The last day the form proposes: a week from today, as `2027-01-09`. */
export function proposedLastDay(now = new Date()) {
  const day = new Date(`${dutchDay(now)}T00:00:00Z`)
  day.setUTCDate(day.getUTCDate() + defaultDays)

  return day.toISOString().slice(0, 10)
}

/** Switches the theme off. Without a theme there is nothing to log. */
export async function switchBlackThemeOff(db: Database, userId: number) {
  await db.transaction(async (tx) => {
    const [result] = await tx.delete(blackTheme).where(eq(blackTheme.id, blackThemeId))

    if (result.affectedRows > 0) {
      await recordAction(tx, { action: 'theme.black-off', itemId: blackThemeId, userId })
    }
  })
}

/** Switches the theme on until and including this day, or saves another day or text. */
export async function switchBlackThemeOn(db: Database, userId: number, lastDay: string, message: string) {
  await db.transaction(async (tx) => {
    await tx
      .insert(blackTheme)
      .values({ id: blackThemeId, lastDay, message })
      .onDuplicateKeyUpdate({ set: { lastDay, message } })
    await recordAction(tx, { action: 'theme.black-on', detail: `tot en met ${lastDay}`, itemId: blackThemeId, userId })
  })
}
