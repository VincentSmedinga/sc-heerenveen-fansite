import type { Metadata } from 'next'

import { describeEntryKickoff } from '@fansite/db/match-edits'
import { Heading, Link, Page, Text } from '@fansite/design-system'
import { notFound, redirect } from 'next/navigation'

import { recordPath } from '#src/app/beheer/wedstrijden/paths'
import { adminAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { parseItemId } from '#src/beheer/items'
import { findRecordScreen } from '#src/beheer/match-records'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'

import { submitFinish } from '../actions'
import { FinishForm } from './FinishForm'

// Render on each request: the record changes with every entry and every import.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Wedstrijd afgelopen' }

type Props = { params: Promise<{ id: string }> }

// The confirmation of "Wedstrijd afgelopen" for a match that is still being played: the score
// that the goals of the record give, which the editor can change before the match gets its
// result. A match that is not being played any more, or has no record, goes back to the
// screen of the record.
export default async function FinishMatchPage({ params }: Props) {
  await requireRole('owner', 'editor')

  const id = parseItemId((await params).id)
  const screen = id === undefined ? undefined : await findRecordScreen(getDatabase().db, id)

  if (id === undefined || screen === undefined) {
    notFound()
  }

  const { goals, match, record } = screen

  if (match.status !== 'scheduled' || record === undefined) {
    redirect(recordPath(id, match.status === 'played' ? 'al-afgelopen' : undefined))
  }

  const clubs = match.home ? `sc Heerenveen - ${match.opponent}` : `${match.opponent} - sc Heerenveen`
  const ours = goals.filter((goal) => goal.ours).length

  return (
    <Page.Main areas={adminAreas} className={compact}>
      <Page.Cell area="head">
        <Text>
          <Link href={recordPath(id)} icon="arrow-left">
            Terug naar de wedstrijdgegevens
          </Link>
        </Text>
        <Heading level={1}>Wedstrijd afgelopen: {clubs}</Heading>
        <Text appearance="meta">
          {match.competition}, {match.round} · {describeEntryKickoff(match)}
        </Text>
      </Page.Cell>
      <Page.Cell area="main">
        <FinishForm
          action={submitFinish.bind(null, id)}
          cancelHref={recordPath(id)}
          counted={{ against: goals.length - ours, for: ours }}
          home={match.home}
          opponent={match.opponent}
        />
      </Page.Cell>
    </Page.Main>
  )
}
