import type { Metadata } from 'next'

import { describeEntryKickoff } from '@fansite/db/match-edits'
import { Heading, Link, Page, Text } from '@fansite/design-system'
import { notFound } from 'next/navigation'

import { matchPath, recordPath } from '#src/app/beheer/wedstrijden/paths'
import { toolbarAreas } from '#src/beheer/areas'
import { BookNotice } from '#src/beheer/BookNotice'
import { compact } from '#src/beheer/density'
import { parseItemId } from '#src/beheer/items'
import { findRecordScreen, recordBasis, seriesOf } from '#src/beheer/match-records'
import { describeStored } from '#src/beheer/record-paste'
import { requireRole } from '#src/beheer/require-role'
import { scoreSides } from '#src/beheer/up-next'
import { getDatabase } from '#src/database'
import { shownHalfTime } from '#src/half-time'
import { describeShowDelay } from '#src/matches'

import { submitPaste } from './actions'
import { PasteBody, PasteProvider, PasteToolbar } from './PasteScreen'

// Render on each request: the record changes with every entry and every import.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Gegevens plakken' }

type Props = { params: Promise<{ id: string }> }

// The screen "Tekst plakken" of a match record: a field for a text in a simple format, and
// after the text is read the form of the record with everything filled in (see PasteScreen). It
// reads and stores nothing by itself; the form saves with the same action as the form typed by
// hand.
export default async function PasteRecordPage({ params }: Props) {
  await requireRole('owner', 'editor')

  const id = parseItemId((await params).id)
  const screen = id === undefined ? undefined : await findRecordScreen(getDatabase().db, id)

  if (id === undefined || screen === undefined) {
    notFound()
  }

  const { match, record, squad } = screen
  const shownSource = shownHalfTime({ match, stored: record })?.source
  const clubs = match.home ? `sc Heerenveen - ${match.opponent}` : `${match.opponent} - sc Heerenveen`

  return (
    <PasteProvider
      action={submitPaste.bind(null, match.id, recordBasis(record))}
      cancelHref={recordPath(match.id)}
      choices={{
        halfTimeSource: shownSource === 'redactie' ? undefined : shownSource,
        home: match.home,
        matchHref: matchPath(match.id),
        opponent: match.opponent,
        series: seriesOf(match),
        showDelay: describeShowDelay(match.season),
        squad,
      }}
      existing={record === undefined ? undefined : describeStored(record)}
    >
      <Page.Main areas={toolbarAreas} className={compact}>
        <Page.Cell area="head">
          <Text>
            <Link href={recordPath(match.id)} icon="arrow-left">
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
          <BookNotice match={match} />
          <PasteBody />
        </Page.Cell>
      </Page.Main>
    </PasteProvider>
  )
}
