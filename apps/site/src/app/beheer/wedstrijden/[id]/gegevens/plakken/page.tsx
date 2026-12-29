import type { Metadata } from 'next'

import { describeEntryKickoff } from '@fansite/db/match-edits'
import { Heading, Link, Page, Text } from '@fansite/design-system'
import { notFound } from 'next/navigation'

import { matchPath, reportPath } from '#src/app/beheer/wedstrijden/paths'
import { toolbarAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { parseItemId } from '#src/beheer/items'
import { findReportScreen, reportBasis, seriesOf } from '#src/beheer/match-reports'
import { describeStored } from '#src/beheer/report-paste'
import { requireRole } from '#src/beheer/require-role'
import { scoreSides } from '#src/beheer/up-next'
import { getDatabase } from '#src/database'
import { shownHalfTime } from '#src/half-time'
import { describeShowDelay } from '#src/matches'

import { submitPaste } from './actions'
import { PasteBody, PasteProvider, PasteToolbar } from './PasteScreen'

// Render on each request: the report changes with every entry and every import.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Gegevens plakken' }

type Props = { params: Promise<{ id: string }> }

// The screen "Tekst plakken" of a match report: a field for a text in a simple format, and
// after the text is read the form of the report with everything filled in (see PasteScreen). It
// reads and stores nothing by itself; the form saves with the same action as the form typed by
// hand.
export default async function PasteReportPage({ params }: Props) {
  await requireRole('owner', 'editor')

  const id = parseItemId((await params).id)
  const screen = id === undefined ? undefined : await findReportScreen(getDatabase().db, id)

  if (id === undefined || screen === undefined) {
    notFound()
  }

  const { match, report, squad } = screen
  const shownSource = shownHalfTime({ match, stored: report })?.source
  const clubs = match.home ? `sc Heerenveen - ${match.opponent}` : `${match.opponent} - sc Heerenveen`

  return (
    <PasteProvider
      action={submitPaste.bind(null, match.id, reportBasis(report))}
      cancelHref={reportPath(match.id)}
      choices={{
        halfTimeSource: shownSource === 'redactie' ? undefined : shownSource,
        home: match.home,
        matchHref: matchPath(match.id),
        opponent: match.opponent,
        series: seriesOf(match),
        showDelay: describeShowDelay(match.season),
        squad,
      }}
      existing={report === undefined ? undefined : describeStored(report)}
    >
      <Page.Main areas={toolbarAreas} className={compact}>
        <Page.Cell area="head">
          <Text>
            <Link href={reportPath(match.id)} icon="arrow-left">
              Terug naar de wedstrijdgegevens
            </Link>
          </Text>
          <Heading level={1}>Gegevens plakken: {clubs}</Heading>
          <Text appearance="meta">
            {match.competition}, {match.round} · {describeEntryKickoff(match)} ·{' '}
            {match.status === 'played'
              ? `Uitslag ${scoreSides(match, match.goalsFor ?? 0, match.goalsAgainst ?? 0).join('–')}`
              : 'Nog geen uitslag'}
          </Text>
        </Page.Cell>
        <PasteToolbar />
        <Page.Cell area="main">
          <PasteBody />
        </Page.Cell>
      </Page.Main>
    </PasteProvider>
  )
}
