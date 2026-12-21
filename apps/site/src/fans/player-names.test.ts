import type { TestDatabase } from '@fansite/db/test-database'

import { persons, players } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { readPlayerNames } from './player-names'

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

describe('the parts of the names of players', () => {
  it('takes the surname of the person, with its prefix, and the page of the player', async () => {
    const [person] = await database.db.insert(persons).values({
      familyName: 'Beek',
      familyNamePrefix: 'van',
      givenName: 'Sven',
      name: 'Sven van Beek',
      slug: 'sven-van-beek',
    })
    const [player] = await database.db
      .insert(players)
      .values({
        personId: person.insertId,
        searchTerm: 'Beek',
        season: '2026/27',
        source: 'selectie',
        sourceName: 'Sven van Beek',
      })
      .$returningId()

    const names = await readPlayerNames(database.db, new Map([[player?.id ?? 0, 'Sven van Beek']]))

    expect(names.get(player?.id ?? 0)).toMatchObject({ givenName: 'Sven', surname: 'van Beek' })
    expect(names.get(player?.id ?? 0)?.href).toContain('sven-van-beek')
  })

  it('gives a player whose parts we do not know one name in the normal weight, and nothing for no players', async () => {
    const [player] = await database.db
      .insert(players)
      .values({ searchTerm: '', season: '2026/27', source: 'selectie', sourceName: 'Pim Spits' })
      .$returningId()

    const names = await readPlayerNames(database.db, new Map([[player?.id ?? 0, 'Pim Spits']]))

    expect(names.get(player?.id ?? 0)).toMatchObject({ givenName: 'Pim Spits', surname: '' })
    expect(await readPlayerNames(database.db, new Map())).toEqual(new Map())
  })
})
