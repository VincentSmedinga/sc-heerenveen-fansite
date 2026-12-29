import type { Metadata } from 'next'

import { Page } from '@fansite/design-system'
import { notFound } from 'next/navigation'
import { cache } from 'react'

import { recordPath } from '#src/app/beheer/wedstrijden/paths'
import { adminAreas } from '#src/beheer/areas'
import { findClubColour } from '#src/beheer/club-colour'
import { compact } from '#src/beheer/density'
import { parseItemId } from '#src/beheer/items'
import { findRecordScreen, valuesOfRecord } from '#src/beheer/match-records'
import { previewMatchOf } from '#src/beheer/record-preview-match'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'
import { readMatchQuotes } from '#src/match-quotes-read'

import { RecordWindowPreview, RecordWindowShortcuts } from '../RecordWindow'

// Render on each request: the saved record changes with every entry and every import.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: 'Voorbeeld van de wedstrijdgegevens',
}

// The preview of the record of one match in a window of its own (issue 2219), with the same
// login and roles as the form. The server renders the saved record; with JavaScript the window
// then follows the form of this match that is open in the same browser.
export default async function RecordPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const props = await readRecordPreview((await params).id)

  if (props === undefined) {
    notFound()
  }

  return (
    <Page.Main areas={adminAreas} className={compact}>
      <RecordWindowPreview {...props} />
    </Page.Main>
  )
}

/**
 * The bar of the preview (see `RecordWindowShortcuts`), after the same check of the role as
 * the page. Without a login, for another role, without the match or without the data there is
 * no bar: the page says which of them it is.
 */
export async function recordPreviewShortcuts(param: string) {
  try {
    const props = await readRecordPreview(param)

    return props === undefined ? null : <RecordWindowShortcuts {...props} />
  } catch {
    return null
  }
}

/** What the window shows, or `undefined` for no match. Read once per request. */
const readRecordPreview = cache(async (param: string) => {
  await requireRole('owner', 'editor')

  const id = parseItemId(param)
  const screen = id === undefined ? undefined : await findRecordScreen(getDatabase().db, id)

  if (id === undefined || screen === undefined) {
    return undefined
  }

  const { goals, match, record, squad } = screen

  return {
    formHref: recordPath(match.id),
    match: previewMatchOf(
      match,
      new Date(),
      await findClubColour(getDatabase().db, match.clubId),
      await readMatchQuotes(match.id),
    ),
    matchId: match.id,
    saved: valuesOfRecord(record, goals, squad, match),
    squad,
  }
})
