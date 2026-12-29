import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { matches, matchReports } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { loadMatchReport } from './match-report-read'

// The written report of the old fansite for the page of a match (#2872).

let database: TestDatabase
let matchId: number

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

const text = {
  conclusion: null,
  firstHalf: 'Een verzonnen eerste helft.',
  reactions: null,
  secondHalf: null,
  summary: 'Een verzonnen samenvatting.',
}

beforeEach(async () => {
  await database.pool.query('DELETE FROM matches')

  const rows = await withClubs(database.db, [
    {
      competition: 'Eredivisie',
      goalsAgainst: 1,
      goalsFor: 2,
      home: true,
      kickoffAt: new Date('2000-10-14T16:30:00Z'),
      matchDate: '2000-10-14',
      opponent: 'Testdorp FC',
      round: 'Speelronde 9',
      season: '2000/01',
      status: 'played',
    },
  ])

  await database.db.insert(matches).values(rows)
  const [match] = await database.db.select({ id: matches.id }).from(matches)

  matchId = match?.id ?? 0
})

describe('the text of a match', () => {
  it('is read for its own match', async () => {
    await database.db.insert(matchReports).values({ matchId, ...text })

    expect(await loadMatchReport(database.db, matchId)).toEqual(text)
    expect(await loadMatchReport(database.db, matchId + 1)).toBeUndefined()
  })

  it('is not there without a text, or when it is hidden', async () => {
    expect(await loadMatchReport(database.db, matchId)).toBeUndefined()

    await database.db.insert(matchReports).values({ hiddenAt: new Date(), matchId, ...text })

    expect(await loadMatchReport(database.db, matchId)).toBeUndefined()
  })
})
