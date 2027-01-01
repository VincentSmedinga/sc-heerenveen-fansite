import type { Database } from '@fansite/db/client'
import type { Metadata } from 'next'

import { countFigures, yesterdayOf } from '@fansite/db/day-figures'
import { adminRoles } from '@fansite/db/schema'
import { Heading, Page, Text } from '@fansite/design-system'

import { roleLabels } from '#src/beheer/account-fields'
import { adminAreas, homeAreas, ownerHomeAreas } from '#src/beheer/areas'
import { listRecentArticles } from '#src/beheer/articles'
import { readDataSummary } from '#src/beheer/dashboard/data'
import { readTasks } from '#src/beheer/dashboard/todo'
import { compact } from '#src/beheer/density'
import { requireRole } from '#src/beheer/require-role'
import { readSiteStatusPage, type SiteStatus } from '#src/beheer/site-status-page'
import { readVisitsFigure, visitorsYesterday } from '#src/beheer/visits-page'
import { getDatabase } from '#src/database'

import { DataCard } from './DataCard'
import { OwnArticlesCard } from './OwnArticlesCard'
import { SiteCard } from './SiteCard'
import { TodoCard } from './TodoCard'
import { YesterdayCard, type YesterdayVisits } from './YesterdayCard'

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
// doen, Gisteren and Gegevens, for the owner also the card Site (issue 3064), for an author the
// card Jouw artikelen and nothing else, and then nothing else is counted. The menu is the map
// of the admin (screens.ts). Each card has a file of its own.
export default async function AdminPage() {
  const { email, firstName, role, userId } = await requireRole(...adminRoles)
  const author = role === 'author'
  const now = new Date()
  const { db } = getDatabase()

  // How the site runs is for the owner only: no one else gets it read.
  const site = role === 'owner' ? await readSiteStatusPage(db, now) : undefined
  // Both are functions and not components: they wait for the database here, before the page is
  // put together.
  const cards = author ? await ownCard(db, userId, now) : await dashboard(db, site, now)
  const areas = author ? adminAreas : site === undefined ? homeAreas : ownerHomeAreas

  return (
    <Page.Main areas={areas} className={compact}>
      <Page.Cell area="head">
        <Heading level={1}>Beheer</Heading>
        <Text appearance="meta">
          {todayText(now)} · ingelogd als {firstName === '' ? email : firstName} ({roleLabels[role]})
        </Text>
      </Page.Cell>
      {cards}
    </Page.Main>
  )
}

/** The cards of the owner and an editor, each in an area of its own. */
async function dashboard(db: Database, site: SiteStatus | undefined, now: Date) {
  const tasks = await readTasks(db, site, now)
  const { fans } = await countFigures(db, yesterdayOf(now))
  const summary = await readDataSummary(db, now)
  // The visits are the owner's only.
  const visits = role === 'owner' ? await ownerVisits(db, now) : undefined

  return (
    <>
      <Page.Cell area="todo">
        <TodoCard tasks={tasks} />
      </Page.Cell>
      {site && (
        <Page.Cell area="site">
          <SiteCard now={now} status={site} />
        </Page.Cell>
      )}
      <Page.Cell area="yesterday">
        <YesterdayCard fans={fans} {...(visits && { visits })} />
      </Page.Cell>
      <Page.Cell area="data">
        <DataCard summary={summary} />
      </Page.Cell>
    </>
  )
}

/** The card of an author: their own articles. */
async function ownCard(db: Database, userId: number, now: Date) {
  const articles = await listRecentArticles(db, userId, ownArticles)

  return (
    <Page.Cell area="main">
      <OwnArticlesCard articles={articles} now={now} />
    </Page.Cell>
  )
}

/** The visitors of yesterday, or the words for why they are not there. */
async function ownerVisits(db: Database, now: Date): Promise<YesterdayVisits> {
  const figure = await readVisitsFigure(db)
  const visitors = visitorsYesterday(figure, now)

  if (visitors !== undefined) return { visitors }
  if (figure.failed) return { problem: 'De cijfers van GoatCounter waren niet op te halen.' }
  if (figure.known?.value.configured === false) return { problem: 'GoatCounter is op deze omgeving niet ingesteld.' }

  return {}
}

/** "Vrijdag 1 januari". */
function todayText(now: Date) {
  const text = weekdayAndDate.format(now)

  return text.charAt(0).toUpperCase() + text.slice(1)
}
