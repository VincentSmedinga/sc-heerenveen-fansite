import type { Metadata } from 'next'

import { Page } from '@fansite/design-system'
import { notFound } from 'next/navigation'
import { cache } from 'react'

import { reportPath } from '#src/app/beheer/wedstrijden/paths'
import { adminAreas } from '#src/beheer/areas'
import { findClubColour } from '#src/beheer/club-colour'
import { compact } from '#src/beheer/density'
import { parseItemId } from '#src/beheer/items'
import { findReportScreen, valuesOfReport } from '#src/beheer/match-reports'
import { previewMatchOf } from '#src/beheer/report-preview-match'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'
import { readMatchQuotes } from '#src/match-quotes-read'

import { ReportWindowPreview, ReportWindowShortcuts } from '../ReportWindow'

// Render on each request: the saved report changes with every entry and every import.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: 'Voorbeeld van de wedstrijdgegevens',
}

// The preview of the report of one match in a window of its own (issue 2219), with the same
// login and roles as the form. The server renders the saved report; with JavaScript the window
// then follows the form of this match that is open in the same browser.
export default async function ReportPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const props = await readReportPreview((await params).id)

  if (props === undefined) {
    notFound()
  }

  return (
    <Page.Main areas={adminAreas} className={compact}>
      <ReportWindowPreview {...props} />
    </Page.Main>
  )
}

/**
 * The bar of the preview (see `ReportWindowShortcuts`), after the same check of the role as
 * the page. Without a login, for another role, without the match or without the data there is
 * no bar: the page says which of them it is.
 */
export async function reportPreviewShortcuts(param: string) {
  try {
    const props = await readReportPreview(param)

    return props === undefined ? null : <ReportWindowShortcuts {...props} />
  } catch {
    return null
  }
}

/** What the window shows, or `undefined` for no match. Read once per request. */
const readReportPreview = cache(async (param: string) => {
  await requireRole('owner', 'editor')

  const id = parseItemId(param)
  const screen = id === undefined ? undefined : await findReportScreen(getDatabase().db, id)

  if (id === undefined || screen === undefined) {
    return undefined
  }

  const { goals, match, report, squad } = screen

  return {
    formHref: reportPath(match.id),
    match: previewMatchOf(
      match,
      new Date(),
      await findClubColour(getDatabase().db, match.clubId),
      await readMatchQuotes(match.id),
    ),
    matchId: match.id,
    saved: valuesOfReport(report, goals, squad, match),
    squad,
  }
})
