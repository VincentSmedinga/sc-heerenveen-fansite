import type { TestDatabase } from '@fansite/db/test-database'
import type { ReactElement, ReactNode } from 'react'

import { withClubs } from '@fansite/db/clubs'
import { dailyVisitors, matches } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { createTestDatabase } from '@fansite/db/test-database'
import { visitDay } from '@fansite/db/visits'
import { DataTable } from '@fansite/design-system'
import { isValidElement } from 'react'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { addQualitySeason } from '#src/beheer/quality-fixtures'

import VisitPage from './bezoek/page'
import SeasonQualityPage from './wedstrijden/kwaliteit/[seizoen]/page'
import QualityPage from './wedstrijden/kwaliteit/page'
import MatchesPage from './wedstrijden/page'

// The tables of the admin that stand on a day or a season say that their first column is a
// date, so a screen reader hears old and new when it is sorted, not A to Z (#1762). The words
// themselves are tested with `DataTable`.

vi.mock('#src/database', () => ({ getDatabase: () => database }))
vi.mock('#src/beheer/require-role', () => ({
  requireRole: () => Promise.resolve({ email: 'sanne@example.org', role: 'editor', userId: 1 }),
}))

let database: TestDatabase

const dayBefore = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000)

beforeAll(async () => {
  database = await createTestDatabase()
  await addQualitySeason(database.db)
  await database.db.insert(dailyVisitors).values({ day: visitDay(dayBefore(0)), visitors: 2 })
  await database.db.insert(matches).values(
    await withClubs(database.db, [
      {
        competition: 'Eredivisie',
        home: true,
        kickoffAt: dayBefore(1),
        matchDate: visitDay(dayBefore(1)),
        opponent: 'Testclub',
        round: 'Speelronde 1',
        season: seasonOf(new Date()),
        status: 'scheduled',
      },
    ]),
  )
})

afterAll(async () => {
  await database?.drop()
})

type Column = string | { date?: boolean; name: string }

/** The columns of every table in what a page returns, without drawing its components. */
function tablesIn(node: ReactNode): Column[][] {
  if (Array.isArray(node)) {
    return node.flatMap(tablesIn)
  }

  if (!isValidElement(node)) {
    return []
  }

  const { children, columns } = (node as ReactElement<{ children?: ReactNode; columns?: Column[] }>).props

  return node.type === DataTable && columns !== undefined ? [columns] : tablesIn(children)
}

describe.each([
  { column: 'Dag', name: 'Bezoek', page: () => VisitPage() },
  { column: 'Wedstrijd', name: 'Wedstrijden', page: () => MatchesPage({ searchParams: Promise.resolve({}) }) },
  { column: 'Seizoen', name: 'Kwaliteit van wedstrijden', page: () => QualityPage() },
  {
    column: 'Wedstrijd',
    name: 'Kwaliteit van een seizoen',
    page: () =>
      SeasonQualityPage({ params: Promise.resolve({ seizoen: '2005-06' }), searchParams: Promise.resolve({}) }),
  },
])('the page $name', ({ column, page }) => {
  it(`says that the column ${column} is a date`, async () => {
    const first = tablesIn(await page())
      .map(([head]) => head)
      .filter((head) => (typeof head === 'string' ? head : head?.name) === column)

    expect(first.length).toBeGreaterThan(0)

    for (const head of first) {
      expect(head).toEqual({ date: true, name: column })
    }
  })
})
