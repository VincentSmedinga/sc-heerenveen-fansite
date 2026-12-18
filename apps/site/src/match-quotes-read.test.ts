import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { matches, matchQuotes } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { loadMatchQuotes } from './match-quotes-read'

// The quotes of forum members for the page of a match (#2188): what an editor entered, in the
// order entered, and only what has the address of a post on our own forum as its source.

let database: TestDatabase
let matchId: number
let otherMatchId: number

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

const thread = 'https://forum.heerenveen.org/discussion/7/verzonnen-draad'
const quote = (number: number) => ({
  screenName: `Verzonnen lid ${number}`,
  text: `Een verzonnen citaat ${number}.`,
  url: `https://forum.heerenveen.org/discussion/7/verzonnen-draad/p${number}`,
})
const shown = (number: number) => quote(number)

/** Adds quotes the way the admin does: one row each, in the order given. */
const add = async (id: number, ...numbers: number[]) => {
  for (const number of numbers) {
    await database.db.insert(matchQuotes).values({ ...quote(number), addedAt: new Date(), matchId: id })
  }
}

beforeEach(async () => {
  await database.pool.query('DELETE FROM matches')

  const rows = await withClubs(database.db, [
    {
      competition: 'Eredivisie',
      home: true,
      kickoffAt: new Date('2026-10-31T17:45:00Z'),
      matchDate: '2026-10-31',
      opponent: 'N.E.C.',
      round: 'Speelronde 11',
      season: '2026/27',
      status: 'scheduled',
    },
    {
      competition: 'Eredivisie',
      home: false,
      kickoffAt: new Date('2026-11-07T17:45:00Z'),
      matchDate: '2026-11-07',
      opponent: 'FC Twente',
      round: 'Speelronde 12',
      season: '2026/27',
      status: 'scheduled',
    },
  ])
  const ids = await database.db.insert(matches).values(rows).$returningId()

  matchId = ids[0]?.id ?? 0
  otherMatchId = ids[1]?.id ?? 0
})

describe('loadMatchQuotes', () => {
  it('has nothing for a match without a quote, also when it has a link to a thread', async () => {
    await database.db.update(matches).set({ forumThread: thread }).where(eq(matches.id, matchId))

    expect(await loadMatchQuotes(database.db, matchId)).toBeUndefined()
    expect(await loadMatchQuotes(database.db, matchId + 1000)).toBeUndefined()
  })

  it('gives the quotes in the order they were entered, with the text and the source as they are', async () => {
    await add(matchId, 2, 1, 3)
    await database.db
      .update(matchQuotes)
      .set({ text: 'Goed begin […] niet verwacht <b>nee</b>.' })
      .where(eq(matchQuotes.url, quote(1).url))

    expect(await loadMatchQuotes(database.db, matchId)).toEqual({
      quotes: [shown(2), { ...shown(1), text: 'Goed begin […] niet verwacht <b>nee</b>.' }, shown(3)],
      thread: null,
    })
  })

  it('gives the link to the thread when the match has one', async () => {
    await add(matchId, 1)
    await database.db.update(matches).set({ forumThread: thread }).where(eq(matches.id, matchId))

    expect(await loadMatchQuotes(database.db, matchId)).toEqual({ quotes: [shown(1)], thread })
  })

  it('gives only the quotes of the match that is asked for', async () => {
    await add(matchId, 1)
    await add(otherMatchId, 2)

    expect(await loadMatchQuotes(database.db, otherMatchId)).toEqual({ quotes: [shown(2)], thread: null })
  })

  it('shows no more than three quotes', async () => {
    await add(matchId, 1, 2, 3, 4)

    expect((await loadMatchQuotes(database.db, matchId))?.quotes).toEqual([shown(1), shown(2), shown(3)])
  })

  it('leaves out a quote whose source is not a post on our own forum, and a thread that is not either', async () => {
    await add(matchId, 1, 2, 3)
    await database.db
      .update(matchQuotes)
      .set({ url: '' })
      .where(eq(matchQuotes.url, quote(1).url))
    await database.db
      .update(matchQuotes)
      .set({ url: 'javascript:alert(1)' })
      .where(eq(matchQuotes.url, quote(2).url))
    await database.db
      .update(matches)
      .set({ forumThread: 'https://forum.example.test/draad' })
      .where(eq(matches.id, matchId))

    expect(await loadMatchQuotes(database.db, matchId)).toEqual({ quotes: [shown(3)], thread: null })
  })

  it('has nothing when no quote has a source', async () => {
    await add(matchId, 1)
    await database.db.update(matchQuotes).set({ url: 'https://forum.heerenveen.org/' })

    expect(await loadMatchQuotes(database.db, matchId)).toBeUndefined()
  })

  it('reads the database on every call, so a quote that is taken away is gone at once', async () => {
    await add(matchId, 1, 2)

    expect((await loadMatchQuotes(database.db, matchId))?.quotes).toHaveLength(2)

    await database.db.delete(matchQuotes).where(eq(matchQuotes.url, quote(1).url))

    expect((await loadMatchQuotes(database.db, matchId))?.quotes).toEqual([shown(2)])

    await database.db.delete(matchQuotes)

    expect(await loadMatchQuotes(database.db, matchId)).toBeUndefined()
  })
})
