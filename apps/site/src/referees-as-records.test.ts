// The site counts and shows a referee from his own record (#2241), so two spellings of one man
// are one: on the card Scheidsrechters, on the list page and in the search of matches.
import type { NewMatch } from '@fansite/db/schema'
import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { listSearchableMatches } from '@fansite/db/match-search'
import { listAllMatches } from '@fansite/db/queries'
import { linkMatchesToReferees } from '@fansite/db/referees'
import { matches } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { countReferees, findMatches, parseFilters, refereeNamesOf } from './match-search'
import { comparedRefereesOf, refereesOf } from './referees'

let database: TestDatabase

const made = (round: number, referee: null | string): Omit<NewMatch, 'clubId'> => ({
  competition: 'Eredivisie',
  goalsAgainst: 0,
  goalsFor: 1,
  home: true,
  kickoffAt: new Date('2001-09-01T15:00:00Z'),
  matchDate: '2001-09-01',
  opponent: 'Testdorp FC',
  referee,
  round: `Speelronde ${round}`,
  season: '2001/02',
  status: 'played',
})

beforeAll(async () => {
  database = await createTestDatabase()

  const texts = [
    ...Array.from({ length: 3 }, () => 'Jan van der Proef (Oos)'),
    ...Array.from({ length: 2 }, () => 'Jan van der Proef'),
    'Karel Bos',
    null,
  ]

  await database.db.insert(matches).values(
    await withClubs(
      database.db,
      texts.map((text, index) => made(index, text)),
    ),
  )
  await linkMatchesToReferees(database.db)
})

afterAll(async () => {
  await database?.drop()
})

describe('a referee with two spellings', () => {
  it('is one man on the card and the list page, and a match without a referee is unknown', async () => {
    const all = await listAllMatches(database.db)

    expect(refereesOf(all, 'all')).toMatchObject({
      known: 6,
      played: 7,
      referees: 2,
      rows: [
        { name: 'Jan van der Proef', played: 5, sortName: 'Proef' },
        { name: 'Karel Bos', played: 1, sortName: 'Bos' },
      ],
    })
    expect(comparedRefereesOf(all, 'all').rows).toMatchObject([{ name: 'Jan van der Proef', played: 5 }])
  })

  it('is one choice in the search, with the number the link shows', async () => {
    const all = await listSearchableMatches(database.db)
    const world = { clubs: [], countries: [], referees: refereeNamesOf(all), seasons: [] }
    const filters = parseFilters({ scheidsrechter: 'Jan van der Proef' }, world)

    // By family name without its prefix.
    expect(world.referees).toEqual(['Karel Bos', 'Jan van der Proef'])
    expect(countReferees(all, filters, undefined)).toEqual([
      { count: 1, name: 'Karel Bos' },
      { count: 5, name: 'Jan van der Proef' },
    ])
    expect(findMatches(all, filters, undefined)).toHaveLength(5)
    // The text of a source is not a name of the search.
    expect(parseFilters({ scheidsrechter: 'Jan van der Proef (Oos)' }, world).referee).toBeUndefined()
  })
})
