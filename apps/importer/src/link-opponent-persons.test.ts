import type { TestDatabase } from '@fansite/db/test-database'

import { clubs, matchAppearances, matches, matchGoals, matchReports, persons } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { describeOpponentGoals, describeOpponentPersons, importOpponentPersons } from './link-opponent-persons.ts'

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

describe('describeOpponentGoals', () => {
  it('says nothing when no goal was linked and none waits, else how many got a person and how many did not', () => {
    expect(describeOpponentGoals({ linked: 0, missedLinked: 0, missedUnknown: 0, unknown: 0 })).toEqual([])
    expect(describeOpponentGoals({ linked: 23, missedLinked: 0, missedUnknown: 0, unknown: 2 })).toEqual([
      "Opponents' goals: 23 got a person through the page of the scorer, 2 left without (nobody has the page).",
    ])
  })

  it('has a line of its own for the missed penalties (#408)', () => {
    expect(describeOpponentGoals({ linked: 0, missedLinked: 3, missedUnknown: 1, unknown: 0 })).toEqual([
      'Missed penalties: 3 got a person through the page of the player, 1 left without (nobody has the page).',
    ])
  })
})

describe('describeOpponentPersons', () => {
  it('says nothing when there was no row to look at, else how each row ended', () => {
    expect(
      describeOpponentPersons({
        age: 0,
        club: 0,
        excepted: 0,
        fuzzyLinks: [],
        goal: 0,
        letter: 0,
        middle: 0,
        middleLinks: [],
        name: 0,
        nobody: 0,
        several: 0,
        squad: 0,
        start: 0,
      }),
    ).toEqual([])
    expect(
      describeOpponentPersons({
        age: 0,
        club: 0,
        excepted: 0,
        fuzzyLinks: [],
        goal: 2,
        letter: 0,
        middle: 0,
        middleLinks: [],
        name: 3,
        nobody: 4,
        several: 1,
        squad: 0,
        start: 0,
      }),
    ).toEqual([
      "Opponents' players: 2 got a person through a goal, 3 through the name, 4 left without (the name fits nobody), 1 left without (the name fits more than one person).",
    ])
    expect(
      describeOpponentPersons({
        age: 0,
        club: 0,
        excepted: 0,
        fuzzyLinks: [],
        goal: 0,
        letter: 0,
        middle: 0,
        middleLinks: [],
        name: 0,
        nobody: 0,
        several: 0,
        squad: 5,
        start: 0,
      })[0],
    ).toContain('5 through the squad of the club, ')
    expect(
      describeOpponentPersons({
        age: 2,
        club: 0,
        excepted: 1,
        fuzzyLinks: [],
        goal: 0,
        letter: 0,
        middle: 0,
        middleLinks: [],
        name: 0,
        nobody: 0,
        several: 0,
        squad: 0,
        start: 0,
      })[0],
    ).toContain('1 left without (on the list of namesakes), 2 left without (their age cannot be).')
  })

  it('counts and names the links of the same name at the club, the start of a name and one letter (#2355)', () => {
    const lines = describeOpponentPersons({
      age: 0,
      club: 1,
      excepted: 0,
      fuzzyLinks: [
        { club: 'N.E.C.', name: 'Jan', person: 'Jan Test', rule: 'club' },
        { club: 'N.E.C.', name: 'Jan Piet', person: 'Jan Piet Test', rule: 'start' },
        { club: 'N.E.C.', name: 'Jan Tesd', person: 'Jan Test', rule: 'letter' },
      ],
      goal: 0,
      letter: 1,
      middle: 0,
      middleLinks: [],
      name: 0,
      nobody: 0,
      several: 0,
      squad: 0,
      start: 1,
    })

    expect(lines[0]).toContain(
      '1 through the same name at the club, 1 through the start of a longer name, 1 through a name with one letter of difference, ',
    )
    expect(lines.slice(1)).toEqual([
      "Opponents' players: 'Jan' of N.E.C. got the person 'Jan Test' through the same name at the club.",
      "Opponents' players: 'Jan Piet' of N.E.C. got the person 'Jan Piet Test' through the start of a longer name.",
      "Opponents' players: 'Jan Tesd' of N.E.C. got the person 'Jan Test' through a name with one letter of difference.",
    ])
  })
})

describe('importOpponentPersons', () => {
  it('links the existing rows once, and finds nothing to change the second time', async () => {
    const [club] = await database.db.insert(clubs).values({ name: 'N.E.C.', slug: 'nec' }).$returningId()
    const [match] = await database.db
      .insert(matches)
      .values({
        clubId: club?.id ?? 0,
        competition: 'Eredivisie',
        goalsAgainst: 0,
        goalsFor: 1,
        home: true,
        kickoffAt: new Date('2026-10-24T18:45:00Z'),
        matchDate: '2026-10-24',
        opponent: 'N.E.C.',
        round: 'Speelronde 10',
        season: '2026/27',
        status: 'played',
      })
      .$returningId()
    const matchId = match?.id ?? 0

    await database.db.insert(matchReports).values({ matchId, status: 'klaar' })

    const [person] = await database.db.insert(persons).values({ name: 'Jan de Vries' }).$returningId()

    await database.db.insert(matchAppearances).values([
      { matchId, ours: false, place: 1, sourceName: 'Jan de Vries', starter: true },
      { matchId, ours: false, place: 2, sourceName: 'Onbekend Persoon', starter: true },
    ])

    expect(await importOpponentPersons(database.db)).toEqual([
      "Opponents' players: 0 got a person through a goal, 1 through the name, 1 left without (the name fits nobody), 0 left without (the name fits more than one person).",
    ])

    const rows = await database.db.select().from(matchAppearances).where(eq(matchAppearances.matchId, matchId))

    expect(rows.map((row) => [row.sourceName, row.personId])).toEqual([
      ['Jan de Vries', person?.id],
      ['Onbekend Persoon', null],
    ])

    // The second run links nothing: the only row left is the one that fits nobody.
    expect(await importOpponentPersons(database.db)).toEqual([
      "Opponents' players: 0 got a person through a goal, 0 through the name, 1 left without (the name fits nobody), 0 left without (the name fits more than one person).",
    ])
    expect(
      (await database.db.select().from(matchAppearances).where(eq(matchAppearances.matchId, matchId))).map(
        (row) => row.personId,
      ),
    ).toEqual([person?.id, null])
  })

  it('counts a link through a name without a middle name apart, and names it', async () => {
    const [club] = await database.db.insert(clubs).values({ name: 'N.E.C.', slug: 'nec-2' }).$returningId()
    const [match] = await database.db
      .insert(matches)
      .values({
        clubId: club?.id ?? 0,
        competition: 'Eredivisie',
        goalsAgainst: 0,
        goalsFor: 0,
        home: true,
        kickoffAt: new Date('2026-11-07T18:45:00Z'),
        matchDate: '2026-11-07',
        opponent: 'N.E.C.',
        round: 'Speelronde 12',
        season: '2026/27',
        status: 'played',
      })
      .$returningId()
    const matchId = match?.id ?? 0

    await database.db.insert(matchReports).values({ matchId, status: 'klaar' })
    await database.db.insert(persons).values({ name: 'Kees Mulder' })
    await database.db
      .insert(matchAppearances)
      .values({ matchId, ours: false, place: 1, sourceName: 'Kees Jan Mulder', starter: true })

    const lines = await importOpponentPersons(database.db)

    expect(lines.filter((line) => line.startsWith("Opponents' players"))).toEqual([
      expect.stringContaining('1 through a name without a middle name, '),
      "Opponents' players: 'Kees Jan Mulder' of N.E.C. got the person 'Kees Mulder' through a name without a middle name.",
    ])
  })

  it('links a goal of the opponent through the page of the scorer, and says so once', async () => {
    const [club] = await database.db.insert(clubs).values({ name: 'Ajax', slug: 'ajax' }).$returningId()
    const [match] = await database.db
      .insert(matches)
      .values({
        clubId: club?.id ?? 0,
        competition: 'Eredivisie',
        dateText: 'x',
        goalsAgainst: 2,
        goalsFor: 0,
        home: false,
        matchDate: '2006-10-28',
        opponent: 'Ajax',
        round: 'Speelronde 10',
        season: '2006/07',
        status: 'played',
      })
      .$returningId()
    const matchId = match?.id ?? 0
    const [person] = await database.db.insert(persons).values({ wikipediaPage: 'Een Scorer' }).$returningId()

    await database.db.insert(matchGoals).values([
      { matchId, minute: 17, ours: false, sourceName: 'Scorer', wikipediaPage: 'Een Scorer' },
      { matchId, minute: 76, ours: false, sourceName: 'Onbekend', wikipediaPage: 'Pagina Zonder Persoon' },
    ])

    expect(await importOpponentPersons(database.db)).toContain(
      "Opponents' goals: 1 got a person through the page of the scorer, 1 left without (nobody has the page).",
    )
    expect(
      (await database.db.select().from(matchGoals).where(eq(matchGoals.matchId, matchId))).map((goal) => goal.personId),
    ).toEqual([person?.id, null])
    expect(await importOpponentPersons(database.db)).toContain(
      "Opponents' goals: 0 got a person through the page of the scorer, 1 left without (nobody has the page).",
    )
  })
})
