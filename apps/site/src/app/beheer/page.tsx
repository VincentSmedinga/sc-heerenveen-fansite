import type { Metadata } from 'next'

import { countFigures, yesterdayOf } from '@fansite/db/day-figures'
import { adminRoles } from '@fansite/db/schema'
import { Heading, Page, Text } from '@fansite/design-system'

import { roleLabels } from '#src/beheer/account-fields'
import { adminAreas, homeAreas } from '#src/beheer/areas'
import { listRecentArticles } from '#src/beheer/articles'
import { readDataSummary } from '#src/beheer/dashboard/data'
import { readTasks } from '#src/beheer/dashboard/todo'
import { compact } from '#src/beheer/density'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'

import { DataCard } from './DataCard'
import { OwnArticlesCard } from './OwnArticlesCard'
import { TodoCard } from './TodoCard'
import { YesterdayCard } from './YesterdayCard'

// Render on each request: who is logged in is not known when the site is built.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Beheer' }

/** How many of their own articles an author sees. */
const ownArticles = 5

const weekdayAndDate = new Intl.DateTimeFormat('nl-NL', {
  day: 'numeric',
  month: 'long',
  timeZone: 'Europe/Amsterdam',
  weekday: 'long',
})

// The start of the admin (issue 3062), a dashboard: for the owner and an editor the cards Te
// doen, Gisteren and Gegevens, for an author the card Jouw artikelen and nothing else, and then
// nothing else is counted. The menu is the map of the admin (screens.ts). Each card has a file
// of its own.
export default async function AdminPage() {
  const { email, firstName, role, userId } = await requireRole(...adminRoles)
  const author = role === 'author'
  const now = new Date()
  const { db } = getDatabase()
  const head = (
    <Page.Cell area="head">
      <Heading level={1}>Beheer</Heading>
      <Text appearance="meta">
        {todayText(now)} · ingelogd als {firstName === '' ? email : firstName} ({roleLabels[role]})
      </Text>
    </Page.Cell>
  )

  if (author) {
    const articles = await listRecentArticles(db, userId, ownArticles)

    return (
      <Page.Main areas={adminAreas} className={compact}>
        {head}
        <Page.Cell area="main">
          <OwnArticlesCard articles={articles} now={now} />
        </Page.Cell>
      </Page.Main>
    )
  }

  const tasks = await readTasks(db, role, now)
  const { fans } = await countFigures(db, yesterdayOf(now))
  const summary = await readDataSummary(db, now)

  return (
    <Page.Main areas={homeAreas} className={compact}>
      {head}
      <Page.Cell area="todo">
        <TodoCard tasks={tasks} />
      </Page.Cell>
      <Page.Cell area="yesterday">
        <YesterdayCard fans={fans} />
      </Page.Cell>
      <Page.Cell area="data">
        <DataCard summary={summary} />
      </Page.Cell>
    </Page.Main>
  )
}

/** "Vrijdag 1 januari". */
function todayText(now: Date) {
  const text = weekdayAndDate.format(now)

  return text.charAt(0).toUpperCase() + text.slice(1)
}
