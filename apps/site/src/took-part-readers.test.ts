import type { TestDatabase } from '@fansite/db/test-database'

import { persons, personSlugs, players } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { readPlayerNames } from './fans/player-names'
import { readStorySubjects } from './fans/story-subject'
import { readPlayerPage } from './player-page'
import { readPlayerSeasonFacts } from './player-seasons'
import { getPlayersOverview } from './players-overview'

// The readings of the site of a season in which a player did not take part (issue 2412). The
// readings of `@fansite/db` have their own tests, in `took-part.test.ts` of that package.

vi.mock('#src/database', () => ({ getDatabase: () => database }))

let database: TestDatabase
/** Loaned the whole of 2004/05, and in the squad of 2005/06. */
let back: { personId: number; rowId: number }
/** Loaned the whole of his only season. */
let away: { personId: number; rowId: number }

const add = async (name: string, slug: string, seasons: Record<string, boolean>) => {
  const [{ insertId: personId }] = await database.db.insert(persons).values({ familyName: name, name, slug })
  let rowId = 0

  await database.db.insert(personSlugs).values({ personId, slug })

  for (const [season, inSquad] of Object.entries(seasons)) {
    const [result] = await database.db
      .insert(players)
      .values({ inSquad, personId, searchTerm: name, season, sourceName: name })

    rowId ||= result.insertId
  }

  return { personId, rowId }
}

beforeAll(async () => {
  database = await createTestDatabase()
  back = await add('Lars Leen', 'lars-leen', { '2004/05': false, '2005/06': true })
  away = await add('Bram Bank', 'bram-bank', { '2004/05': false })
})

afterAll(async () => {
  await database?.drop()
})

describe('what the site reads of a season in which a player did not take part', () => {
  it('leaves it out of the overview of the players, and him with it without another season', async () => {
    const { players: list } = await getPlayersOverview()

    expect(list.map(({ seasons, slug }) => ({ seasons, slug }))).toEqual([{ seasons: ['2005/06'], slug: 'lars-leen' }])
  })

  it('leaves it out of his page, and has no page without another season', async () => {
    expect(await readPlayerPage('lars-leen')).toMatchObject({ kind: 'found', page: { seasons: ['2005/06'] } })
    expect(await readPlayerPage('bram-bank')).toEqual({ kind: 'unknown' })
  })

  it('leaves it out of the figures of his seasons', async () => {
    expect((await readPlayerSeasonFacts(back.personId)).players).toMatchObject([{ season: '2005/06' }])
    expect((await readPlayerSeasonFacts(away.personId)).players).toEqual([])
  })

  it('gives no link to the page that does not exist, by his row or by a story about him', async () => {
    const names = await readPlayerNames(
      database.db,
      new Map([
        [away.rowId, 'Bram Bank'],
        [back.rowId, 'Lars Leen'],
      ]),
    )

    expect(names.get(back.rowId)?.href).toContain('lars-leen')
    expect(names.get(away.rowId)?.href).toBeUndefined()

    const [subject, own] = await readStorySubjects(database.db, [
      { matchId: null, personId: away.personId },
      { matchId: null, personId: back.personId },
    ])

    expect(subject).toMatchObject({ formPath: '/fans/fan-e-tribune/spelers/bram-bank', name: 'Bram Bank' })
    expect(subject).toHaveProperty('publicPath', undefined)
    expect(own).toMatchObject({ formPath: '/fans/fan-e-tribune/spelers/lars-leen', publicPath: '/spelers/lars-leen' })
  })
})
