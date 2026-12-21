import type { TestDatabase } from '@fansite/db/test-database'

import { clubs, matches, predictions, supporters } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { savePredictionAction, savePredictionsAction } from './actions'

const { holder, requireSupporter } = vi.hoisted(() => ({
  holder: { db: undefined as unknown },
  requireSupporter: vi.fn(),
}))

vi.mock('#src/database', () => ({
  getDatabase: () => {
    if (holder.db === undefined) {
      throw new Error('The database was used.')
    }

    return { db: holder.db }
  },
}))
vi.mock('#src/fans/require-supporter', () => ({ requireSupporter }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
}))

let database: TestDatabase
let matchId: number
let supporterId: number

const form = (entries: Record<string, string>, matchId: number | undefined = undefined) => {
  const data = new FormData()

  if (matchId !== undefined) {
    data.set('wedstrijd', String(matchId))
  }

  for (const [name, value] of Object.entries(entries)) {
    data.set(name, value)
  }

  return data
}

const filled = { fullTimeAway: '1', fullTimeHome: '2', halftimeAway: '0', halftimeHome: '1' }
const empty = { errors: {}, values: {} }
const noResults = { results: {} }

beforeAll(async () => {
  database = await createTestDatabase()
  holder.db = database.db
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  await database.db.delete(predictions)
  await database.db.delete(matches)
  await database.db.delete(supporters)
  await database.db.delete(clubs)
  await database.db.insert(clubs).values({ name: 'FC Twente', slug: 'fc-twente' })
  await database.db
    .insert(supporters)
    .values({ email: 'tjalle@example.test', screenName: 'Tjalle99', screenNameKey: 'tjalle99' })

  const [club] = await database.db.select().from(clubs)
  const [supporter] = await database.db.select().from(supporters)
  const [match] = await database.db.insert(matches).values({
    clubId: club?.id ?? 0,
    competition: 'Eredivisie',
    home: true,
    kickoffAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    matchDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    opponent: 'FC Twente',
    round: 'Speelronde 14',
    season: '2026/27',
    status: 'scheduled',
  })

  matchId = match.insertId
  supporterId = supporter?.id ?? 0
  requireSupporter.mockResolvedValue({
    blocked: false,
    email: 'tjalle@example.test',
    screenName: 'Tjalle99',
    supporterId,
  })
})

afterEach(() => {
  vi.unstubAllEnvs()
  requireSupporter.mockReset()
})

describe('the action of the prediction', () => {
  it('asks for the session of a supporter, with this page to come back to', async () => {
    await savePredictionAction(empty, form(filled, matchId))

    expect(requireSupporter).toHaveBeenCalledWith({ from: '/fans/foarsizzing' })
  })

  it('stores the prediction and says so', async () => {
    expect(await savePredictionAction(empty, form(filled, matchId))).toEqual({
      errors: {},
      saved: { changed: false },
      values: filled,
    })
    expect(await database.db.select().from(predictions)).toMatchObject([
      { fullTimeAway: 1, fullTimeHome: 2, halftimeAway: 0, halftimeHome: 1, matchId, supporterId },
    ])
  })

  it('says it changed an earlier prediction', async () => {
    await savePredictionAction(empty, form(filled, matchId))

    expect(await savePredictionAction(empty, form({ ...filled, fullTimeHome: '3' }, matchId))).toMatchObject({
      saved: { changed: true },
      values: { fullTimeHome: '3' },
    })
    expect(await database.db.select().from(predictions)).toHaveLength(1)
  })

  it('stores nothing and names the field for a number that is missing, and keeps the rest', async () => {
    const result = await savePredictionAction(empty, form({ ...filled, fullTimeAway: '' }, matchId))

    expect(result).toEqual({
      errors: { fullTimeAway: 'Vul de goals van FC Twente bij de eindstand in.' },
      values: { ...filled, fullTimeAway: '' },
    })
    expect(await database.db.select().from(predictions)).toEqual([])
  })

  it('stores nothing for a number above 9, and for a form without fields', async () => {
    expect(await savePredictionAction(empty, form({ ...filled, halftimeHome: '10' }, matchId))).toHaveProperty(
      'errors.halftimeHome',
    )
    expect(await savePredictionAction(empty, form({}, matchId))).toHaveProperty('errors.fullTimeHome')
    expect(await database.db.select().from(predictions)).toEqual([])
  })

  it('refuses a form without the number of a match', async () => {
    expect(await savePredictionAction(empty, form(filled))).toMatchObject({ failure: 'closed' })
  })

  it('refuses a match that does not exist', async () => {
    expect(await savePredictionAction(empty, form(filled, matchId + 100))).toMatchObject({ failure: 'closed' })
    expect(await database.db.select().from(predictions)).toEqual([])
  })

  it('stores the second and the third match to come, and refuses the fourth', async () => {
    const [club] = await database.db.select().from(clubs)
    const later = async (days: number, opponent: string) => {
      const kickoffAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000)
      const [match] = await database.db.insert(matches).values({
        clubId: club?.id ?? 0,
        competition: 'KNVB Beker',
        home: false,
        kickoffAt,
        matchDate: kickoffAt.toISOString().slice(0, 10),
        opponent,
        round: `Ronde ${days}`,
        season: '2026/27',
        status: 'scheduled',
      })

      return match.insertId
    }
    const second = await later(5, 'Go Ahead Eagles')
    const third = await later(9, 'PEC Zwolle')
    const fourth = await later(12, 'NEC')

    expect(await savePredictionAction(empty, form(filled, second))).toMatchObject({ saved: { changed: false } })
    // The errors name the clubs of that match, sc Heerenveen away.
    expect(await savePredictionAction(empty, form({ ...filled, halftimeHome: '' }, third))).toEqual({
      errors: { halftimeHome: 'Vul de goals van PEC Zwolle bij de ruststand in.' },
      values: { ...filled, halftimeHome: '' },
    })
    expect(await savePredictionAction(empty, form(filled, third))).toMatchObject({ saved: { changed: false } })
    expect(await savePredictionAction(empty, form(filled, fourth))).toMatchObject({ failure: 'closed' })
    expect((await database.db.select().from(predictions)).map((row) => row.matchId).toSorted()).toEqual(
      [second, third].toSorted(),
    )
  })

  it('refuses after the kick-off', async () => {
    await database.db.update(matches).set({ kickoffAt: new Date(Date.now() - 60 * 1000) })

    expect(await savePredictionAction(empty, form(filled, matchId))).toMatchObject({ failure: 'closed' })
    expect(await database.db.select().from(predictions)).toEqual([])
  })
})

describe('the action of the predictions of several matches', () => {
  const later = async (days: number, opponent: string) => {
    const [club] = await database.db.select().from(clubs)
    const kickoffAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000)
    const [match] = await database.db.insert(matches).values({
      clubId: club?.id ?? 0,
      competition: 'KNVB Beker',
      home: false,
      kickoffAt,
      matchDate: kickoffAt.toISOString().slice(0, 10),
      opponent,
      round: `Ronde ${days}`,
      season: '2026/27',
      status: 'scheduled',
    })

    return match.insertId
  }
  const prefixed = (id: number, entries: Record<string, string>) =>
    Object.fromEntries(Object.entries(entries).map(([name, value]) => [`${id}-${name}`, value]))
  const several = (ids: number[], entries: Record<string, string>) => {
    const data = new FormData()

    for (const id of ids) {
      data.append('wedstrijd', String(id))
    }

    for (const [name, value] of Object.entries(entries)) {
      data.set(name, value)
    }

    return data
  }

  it('asks for the session of a supporter, with this page to come back to', async () => {
    await savePredictionsAction(noResults, several([], {}))

    expect(requireSupporter).toHaveBeenCalledWith({ from: '/fans/foarsizzing' })
  })

  it('stores each match with something filled in, in one request', async () => {
    const second = await later(5, 'Go Ahead Eagles')
    const third = await later(9, 'PEC Zwolle')
    const result = await savePredictionsAction(
      noResults,
      several([second, third], { ...prefixed(second, filled), ...prefixed(third, { ...filled, fullTimeHome: '4' }) }),
    )

    expect(result.results[second]).toEqual({ errors: {}, saved: { changed: false }, values: filled })
    expect(result.results[third]).toMatchObject({ saved: { changed: false }, values: { fullTimeHome: '4' } })
    expect((await database.db.select().from(predictions)).map((row) => row.matchId).toSorted()).toEqual(
      [second, third].toSorted(),
    )
  })

  it('skips a match that is left empty, and that is no error', async () => {
    const second = await later(5, 'Go Ahead Eagles')
    const third = await later(9, 'PEC Zwolle')
    const result = await savePredictionsAction(noResults, several([second, third], prefixed(third, filled)))

    expect(result.results[second]).toEqual({ empty: true, errors: {}, values: expect.any(Object) })
    expect(result.results[third]).toMatchObject({ saved: { changed: false } })
    expect(await database.db.select().from(predictions)).toHaveLength(1)
  })

  it('stores nothing and says so when everything is empty', async () => {
    const second = await later(5, 'Go Ahead Eagles')
    const result = await savePredictionsAction(noResults, several([second], {}))

    expect(result.results[second]).toMatchObject({ empty: true })
    expect(await database.db.select().from(predictions)).toEqual([])
  })

  it('names the field of a match that is half filled in, and stores the other match', async () => {
    const second = await later(5, 'Go Ahead Eagles')
    const third = await later(9, 'PEC Zwolle')
    const result = await savePredictionsAction(
      noResults,
      several([second, third], { ...prefixed(second, { ...filled, halftimeHome: '' }), ...prefixed(third, filled) }),
    )

    expect(result.results[second]).toMatchObject({
      errors: { halftimeHome: 'Vul de goals van Go Ahead Eagles bij de ruststand in.' },
    })
    expect(result.results[third]).toMatchObject({ saved: { changed: false } })
    expect((await database.db.select().from(predictions)).map((row) => row.matchId)).toEqual([third])
  })

  it('refuses a match that has begun when it is sent by hand, and stores the other', async () => {
    const second = await later(5, 'Go Ahead Eagles')
    const started = await later(-1, 'NEC')
    const result = await savePredictionsAction(
      noResults,
      several([started, second], { ...prefixed(started, filled), ...prefixed(second, filled) }),
    )

    expect(result.results[started]).toMatchObject({ failure: 'closed' })
    expect(result.results[second]).toMatchObject({ saved: { changed: false } })
    expect((await database.db.select().from(predictions)).map((row) => row.matchId)).toEqual([second])
  })

  it('refuses a match whose kick-off has come since the page was drawn', async () => {
    const second = await later(5, 'Go Ahead Eagles')

    await database.db
      .update(matches)
      .set({ kickoffAt: new Date(Date.now() - 60 * 1000) })
      .where(eq(matches.id, second))

    expect(
      (await savePredictionsAction(noResults, several([second], prefixed(second, filled)))).results[second],
    ).toMatchObject({
      failure: 'closed',
    })
    expect(await database.db.select().from(predictions)).toEqual([])
  })

  it('refuses a match that does not exist and a number that is not one', async () => {
    const result = await savePredictionsAction(noResults, several([matchId + 100], prefixed(matchId + 100, filled)))

    expect(result.results[matchId + 100]).toMatchObject({ failure: 'closed' })
    expect(Object.keys((await savePredictionsAction(noResults, several([], {}))).results)).toEqual([])
    expect(await database.db.select().from(predictions)).toEqual([])
  })
})
