import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import {
  matchAppearances,
  matchCoachRatings,
  matches,
  matchPlayerRatings,
  matchReports,
  oldSeasonRatings,
  persons,
  players,
  staff,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { readPlayerRatingList, readPlayerRatings } from './player-ratings'

let database: TestDatabase

vi.mock('./database', () => ({ getDatabase: () => ({ db: database.db }) }))

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM old_season_ratings')
  await database.pool.query('DELETE FROM players')
  await database.pool.query('DELETE FROM persons')
})

async function match(season: string, day: number) {
  const [{ insertId }] = await database.db.insert(matches).values(
    await withClubs(database.db, [
      {
        competition: 'Eredivisie' as const,
        goalsAgainst: 1,
        goalsFor: 2,
        home: true,
        kickoffAt: new Date(`2026-09-${String(day).padStart(2, '0')}T12:30:00Z`),
        matchDate: `2026-09-${String(day).padStart(2, '0')}`,
        opponent: 'Oefenstad AZ',
        round: `Speelronde ${day}`,
        season,
        status: 'played' as const,
      },
    ]),
  )

  return insertId
}

async function person(name: string, seasons: string[]) {
  const [{ insertId: personId }] = await database.db.insert(persons).values({ name })
  const ids: Record<string, number> = {}

  for (const season of seasons) {
    const [{ insertId }] = await database.db
      .insert(players)
      .values({ personId, searchTerm: name.toLowerCase(), season, shirtNumber: 9, sourceName: name })

    ids[season] = insertId
  }

  return { ids, personId }
}

const rate = (matchId: number, playerId: number, average: string, ratingCount: number) =>
  database.db
    .insert(matchPlayerRatings)
    .values({ average, matchId, playerId, ratingCount, source: 'fans', spread: '1.00' })

describe('reading the ratings of a person', () => {
  it('works out seasons, last matches and the Útblinker from the stored averages', async () => {
    const him = await person('Verzonnen Spits', ['2026/27'])
    const other = await person('Verzonnen Back', ['2026/27'])
    const first = await match('2026/27', 1)
    const second = await match('2026/27', 2)
    const third = await match('2026/27', 3)

    for (const [id, average] of [
      [first, '7.00'],
      [second, '8.00'],
      [third, '6.00'],
    ] as const) {
      await rate(id, him.ids['2026/27']!, average, 10)
    }
    // He is the Uitblinker where nobody has more, and not where another has a higher average.
    await rate(second, other.ids['2026/27']!, '8.50', 10)
    await rate(third, other.ids['2026/27']!, '9.50', 4)

    const ratings = await readPlayerRatings(him.personId)

    expect(ratings?.seasons).toEqual([{ average: '7,0', count: 30, matches: 3, season: '2026/27' }])
    expect(ratings?.last.map(({ average, winner }) => [average, winner])).toEqual([
      ['6,0', true],
      ['8,0', false],
      ['7,0', true],
    ])
  })

  it('counts a match that the head coach wins for no player (#2682)', async () => {
    const him = await person('Verzonnen Aanvaller', ['2026/27'])
    const [{ insertId: staffId }] = await database.db
      .insert(staff)
      .values({ name: 'Verzonnen Trainer', role: 'coach', startDate: '2026-01-01', startPrecision: 'day' })
    const won = await match('2026/27', 21)
    const lost = await match('2026/27', 22)
    // With fewer than five ratings the coach counts for nothing.
    const thin = await match('2026/27', 23)

    for (const id of [won, lost, thin]) {
      await rate(id, him.ids['2026/27']!, '7.00', 10)
    }

    await database.db.insert(matchCoachRatings).values(
      [
        { average: '8.00', matchId: won, ratingCount: 10 },
        { average: '6.00', matchId: lost, ratingCount: 10 },
        { average: '9.00', matchId: thin, ratingCount: 4 },
      ].map((row) => ({ ...row, source: 'fans' as const, spread: '1.00', staffId })),
    )

    const ratings = await readPlayerRatings(him.personId)

    expect(ratings?.last.map(({ id, winner }) => [id, winner])).toEqual([
      [thin, true],
      [lost, true],
      [won, false],
    ])
  })

  it('gives the Útblinker to the player with more ratings when the averages are equal', async () => {
    const him = await person('Verzonnen Linksbuiten', ['2026/27'])
    const other = await person('Verzonnen Rechtsback', ['2026/27'])
    const fewer = await match('2026/27', 11)
    const more = await match('2026/27', 12)
    // A season shows from three matches.
    const alone = await match('2026/27', 13)

    // Equal averages: he has fewer ratings in the first match and more in the second.
    await rate(fewer, him.ids['2026/27']!, '7.50', 10)
    await rate(fewer, other.ids['2026/27']!, '7.50', 20)
    await rate(more, him.ids['2026/27']!, '7.50', 20)
    await rate(more, other.ids['2026/27']!, '7.50', 10)
    await rate(alone, him.ids['2026/27']!, '7.00', 10)

    const ratings = await readPlayerRatings(him.personId)

    expect(ratings?.last.map(({ id, winner }) => [id, winner]).toSorted((a, b) => Number(a[0]) - Number(b[0]))).toEqual(
      [
        [fewer, false],
        [more, true],
        [alone, true],
      ],
    )
  })

  it('gives an equal Útblinker to the first of the line-up by place, not by id (#1937)', async () => {
    const him = await person('Verzonnen Middenvelder', ['2026/27'])
    const other = await person('Verzonnen Doelman', ['2026/27'])
    const days = [21, 22, 23]

    for (const day of days) {
      const matchId = await match('2026/27', day)

      await database.db.insert(matchReports).values({ matchId, status: 'klaar' })
      // His row comes first, so it has the lower id, and the other stands before him.
      for (const [playerId, place] of [
        [him.ids['2026/27']!, 2],
        [other.ids['2026/27']!, 1],
      ] as const) {
        await database.db
          .insert(matchAppearances)
          .values({ matchId, ours: true, place, playerId, sourceName: `Speler ${place}`, starter: true })
        await rate(matchId, playerId, '7.50', 10)
      }
    }

    expect((await readPlayerRatings(him.personId))?.last.map(({ winner }) => winner)).toEqual([false, false, false])
    expect((await readPlayerRatings(other.personId))?.last.map(({ winner }) => winner)).toEqual([true, true, true])
  })

  it('finds the season ratings of the old seasons and nothing for a player without any', async () => {
    const him = await person('Verzonnen Oud', ['2000/01'])
    const nobody = await person('Verzonnen Niemand', ['2026/27'])

    await database.db
      .insert(oldSeasonRatings)
      .values({ average: '6.80', name: 'Verzonnen Oud', playerId: him.ids['2000/01']!, season: '2000/01' })

    expect((await readPlayerRatings(him.personId))?.seasons).toEqual([
      { average: '6,8', count: undefined, matches: undefined, season: '2000/01' },
    ])
    expect(await readPlayerRatings(nobody.personId)).toBeUndefined()
  })

  it('knows the Útblinker of a best match that is not one of the last five (#2728)', async () => {
    const him = await person('Verzonnen Spits', ['2026/27'])

    for (const day of [1, 2, 3, 4, 5, 6]) {
      // His best is the oldest, which the last five leave out.
      await rate(await match('2026/27', day), him.ids['2026/27']!, day === 1 ? '9.00' : '6.00', 10)
    }

    const ratings = await readPlayerRatings(him.personId)

    expect(ratings?.best[0]).toMatchObject({ average: '9,0', day: '2026-09-01', winner: true })
  })
})

describe('reading every rating of a person (#2647)', () => {
  it('has every match that counts, with the Útblinker of each, also beyond the last five', async () => {
    const him = await person('Verzonnen Spits', ['2026/27'])
    const other = await person('Verzonnen Back', ['2026/27'])

    for (const day of [1, 2, 3, 4, 5, 6, 7]) {
      const id = await match('2026/27', day)

      await rate(id, him.ids['2026/27']!, '7.00', 10)
      // The other has more in the first match only, which the card does not list.
      await rate(id, other.ids['2026/27']!, day === 1 ? '8.00' : '6.00', 10)
    }

    const list = await readPlayerRatingList(him.personId)
    const matches = list?.seasons.flatMap((season) => season.matches)

    expect(matches?.map(({ winner }) => winner)).toEqual([true, true, true, true, true, true, false])
    expect(await readPlayerRatingList((await person('Niemand', ['2026/27'])).personId)).toBeUndefined()
  })

  it('has nothing for a player whose card does not link to it', async () => {
    const few = await person('Verzonnen Invaller', ['2026/27'])
    const spread = await person('Verzonnen Huurling', ['2024/25', '2025/26', '2026/27'])

    for (const day of [1, 2, 3, 4, 5]) {
      await rate(await match('2026/27', day), few.ids['2026/27']!, '7.00', 10)
    }
    // Six matches, two in each season, so no season has the three that a card needs.
    for (const [index, season] of ['2024/25', '2025/26', '2026/27'].entries()) {
      for (const day of [10, 11]) {
        await rate(await match(season, day + index * 2), spread.ids[season]!, '7.00', 10)
      }
    }

    expect(await readPlayerRatingList(few.personId)).toBeUndefined()
    expect(await readPlayerRatingList(spread.personId)).toBeUndefined()
  })
})
