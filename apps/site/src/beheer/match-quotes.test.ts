import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { adminUsers, auditLog, matches, matchQuotes } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { createAccount } from './accounts'
import { addQuote, findQuoteScreen, removeQuote, setForumThread } from './match-quotes'

let database: TestDatabase
let userId: number
let matchId: number
let otherMatchId: number

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

const draad = 'https://forum.heerenveen.org/discussion/7/verzonnen-draad'
const quote = (number: number) => ({
  screenName: `Verzonnen lid ${number}`,
  text: `Een verzonnen citaat ${number}.`,
  url: `https://forum.heerenveen.org/discussion/7/verzonnen-draad/p${number}`,
})

beforeEach(async () => {
  await database.pool.query('DELETE FROM audit_log')
  await database.pool.query('DELETE FROM matches')
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'sanne@example.org', 'editor', '')
  userId = (await database.db.select().from(adminUsers))[0]?.id ?? 0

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

const log = () => database.db.select().from(auditLog).orderBy(asc(auditLog.id))
const stored = (id = matchId) =>
  database.db.select().from(matchQuotes).where(eq(matchQuotes.matchId, id)).orderBy(asc(matchQuotes.id))

describe('addQuote', () => {
  it('stores the quote with who added it and when, and writes it in the log', async () => {
    const now = new Date('2026-12-17T12:00:00Z')

    expect(await addQuote(database.db, userId, matchId, quote(1), now)).toBe('added')
    expect(await stored()).toMatchObject([{ addedAt: now, addedBy: userId, matchId, ...quote(1) }])
    expect(await log()).toMatchObject([
      {
        action: 'quote.add',
        createdAt: now,
        detail: `Verzonnen lid 1: "Een verzonnen citaat 1." (${quote(1).url})`,
        itemId: matchId,
        userId,
      },
    ])
  })

  it('allows three quotes and refuses a fourth, without a row or a line in the log', async () => {
    for (const number of [1, 2, 3]) {
      expect(await addQuote(database.db, userId, matchId, quote(number))).toBe('added')
    }

    expect(await addQuote(database.db, userId, matchId, quote(4))).toBe('full')
    expect(await stored()).toHaveLength(3)
    expect(await log()).toHaveLength(3)
  })

  it('counts the quotes of each match on their own', async () => {
    for (const number of [1, 2, 3]) {
      await addQuote(database.db, userId, matchId, quote(number))
    }

    expect(await addQuote(database.db, userId, otherMatchId, quote(4))).toBe('added')
  })

  it('lets only one of two editors who add the last place at the same time in', async () => {
    await addQuote(database.db, userId, matchId, quote(1))
    await addQuote(database.db, userId, matchId, quote(2))

    const outcomes = await Promise.all([
      addQuote(database.db, userId, matchId, quote(3)),
      addQuote(database.db, userId, matchId, quote(4)),
      addQuote(database.db, userId, matchId, quote(5)),
    ])

    expect(outcomes.toSorted()).toEqual(['added', 'full', 'full'])
    expect(await stored()).toHaveLength(3)
    expect(await log()).toHaveLength(3)
  })

  it('says a match is missing, and writes nothing', async () => {
    expect(await addQuote(database.db, userId, matchId + 1000, quote(1))).toBe('missing')
    expect(await database.db.select().from(matchQuotes)).toEqual([])
    expect(await log()).toEqual([])
  })
})

describe('removeQuote', () => {
  it('takes the quote away and writes its text, its screen name and its address and who removed it in the log', async () => {
    await addQuote(database.db, userId, matchId, quote(1))
    await addQuote(database.db, userId, matchId, quote(2))

    const [first] = await stored()
    const now = new Date('2026-12-17T13:00:00Z')

    expect(await removeQuote(database.db, userId, matchId, first!.id, now)).toBe('removed')
    expect(await stored()).toMatchObject([{ screenName: 'Verzonnen lid 2' }])
    expect((await log()).at(-1)).toMatchObject({
      action: 'quote.remove',
      createdAt: now,
      detail: `Verzonnen lid 1: "Een verzonnen citaat 1." (${quote(1).url})`,
      itemId: matchId,
      userId,
    })
  })

  it('makes room for another quote', async () => {
    for (const number of [1, 2, 3]) {
      await addQuote(database.db, userId, matchId, quote(number))
    }

    await removeQuote(database.db, userId, matchId, (await stored())[0]!.id)

    expect(await addQuote(database.db, userId, matchId, quote(4))).toBe('added')
  })

  it('leaves a quote of another match alone, and one that is gone already, without a line in the log', async () => {
    await addQuote(database.db, userId, otherMatchId, quote(1))

    const [other] = await stored(otherMatchId)

    expect(await removeQuote(database.db, userId, matchId, other!.id)).toBe('missing')
    expect(await removeQuote(database.db, userId, matchId, other!.id + 1000)).toBe('missing')
    expect(await stored(otherMatchId)).toHaveLength(1)
    expect(await log()).toHaveLength(1)
  })
})

describe('setForumThread', () => {
  it('sets the link, changes it and empties it, each with a line in the log with the link before and after', async () => {
    const other = `${draad}-2`

    expect(await setForumThread(database.db, userId, matchId, draad)).toBe('changed')
    expect(await setForumThread(database.db, userId, matchId, other)).toBe('changed')
    expect(await setForumThread(database.db, userId, matchId, null)).toBe('changed')
    expect(await database.db.select().from(matches).where(eq(matches.id, matchId))).toMatchObject([
      { forumThread: null },
    ])
    expect((await log()).map((line) => [line.action, line.itemId, line.userId, line.detail])).toEqual([
      ['forum-thread.set', matchId, userId, `van leeg naar ${draad}`],
      ['forum-thread.set', matchId, userId, `van ${draad} naar ${other}`],
      ['forum-thread.set', matchId, userId, `van ${other} naar leeg`],
    ])
  })

  it('writes nothing when the link is the same', async () => {
    await setForumThread(database.db, userId, matchId, draad)

    expect(await setForumThread(database.db, userId, matchId, draad)).toBe('unchanged')
    expect(await setForumThread(database.db, userId, otherMatchId, null)).toBe('unchanged')
    expect(await log()).toHaveLength(1)
  })

  it('leaves the other matches alone, and says a match is missing', async () => {
    await setForumThread(database.db, userId, matchId, draad)

    expect(await database.db.select().from(matches).where(eq(matches.id, otherMatchId))).toMatchObject([
      { forumThread: null },
    ])
    expect(await setForumThread(database.db, userId, matchId + 1000, draad)).toBe('missing')
  })
})

describe('findQuoteScreen', () => {
  it('finds the match with its quotes in the order they were added, and nothing for a number no match has', async () => {
    await addQuote(database.db, userId, matchId, quote(2))
    await addQuote(database.db, userId, matchId, quote(1))
    await addQuote(database.db, userId, otherMatchId, quote(3))

    const screen = await findQuoteScreen(database.db, matchId)

    expect(screen?.match.id).toBe(matchId)
    expect(screen?.quotes.map((row) => row.screenName)).toEqual(['Verzonnen lid 2', 'Verzonnen lid 1'])
    expect(await findQuoteScreen(database.db, matchId + 1000)).toBeUndefined()
  })
})
