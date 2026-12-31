import type { TestDatabase } from '@fansite/db/test-database'

import { applyOpponentChoices, saveScorerChoice } from '@fansite/db/opponent-choices'
import {
  adminUsers,
  centenaryBookRecordSource,
  clubs,
  competitions,
  matchAppearances,
  matchCards,
  matchEdits,
  matches,
  matchGoals,
  matchRecords,
  matchSubstitutions,
  type NewMatch,
  oldSiteRecordSource,
  persons,
  players,
  referees,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { describeCentenaryBookError } from './centenary-book-file.ts'
import { deriveCentenaryBookRecord, importCentenaryBook } from './centenary-book.ts'
import { madeUpMatch, madeUpPlayers, madeUpSeasons } from './test-centenary-book.ts'

let database: TestDatabase
let adminId = 0
let hoofdstad = 0
let havenstad = 0

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  // Undefined when the server wasn't there, which beforeAll has already reported.
  await database?.drop()
})

beforeEach(async () => {
  for (const table of ['match_edits', 'matches', 'players', 'persons', 'clubs', 'referees', 'admin_users']) {
    await database.pool.query(`DELETE FROM ${table}`)
  }
  await database.pool.query("INSERT INTO admin_users (email, role) VALUES ('redactie@example.org', 'editor')")
  adminId = (await database.db.select().from(adminUsers))[0]?.id ?? 0
  await database.db.insert(clubs).values([
    { name: 'Hoofdstad FC', slug: 'hoofdstad-fc' },
    { name: 'Havenstad', slug: 'havenstad' },
  ])

  const ids = new Map((await database.db.select().from(clubs)).map((row) => [row.name, row.id]))

  hoofdstad = ids.get('Hoofdstad FC') ?? 0
  havenstad = ids.get('Havenstad') ?? 0

  for (const season of ['1990/91', '1991/92']) {
    await database.db
      .insert(players)
      .values(
        madeUpPlayers.map((name) => ({ searchTerm: name, season, source: 'statistieken' as const, sourceName: name })),
      )
  }
})

/**
 * The archive of the two seasons: the two league matches of 1990/91 and the cup match of
 * 1991/92.
 */
async function archive() {
  const home = await archiveMatch({})
  const away = await archiveMatch({
    clubId: havenstad,
    halfTimeAgainst: null,
    halfTimeFor: null,
    halfTimeSource: null,
    home: false,
    kickoffAt: null,
    matchDate: '1990-09-09',
    opponent: 'Havenstad',
    round: 'Wedstrijd 2',
  })
  const cup = await archiveMatch({
    clubId: havenstad,
    competition: 'KNVB Beker',
    halfTimeAgainst: null,
    halfTimeFor: null,
    halfTimeSource: null,
    home: false,
    matchDate: '1991-10-09',
    opponent: 'Havenstad',
    round: 'Vierde ronde',
    season: '1991/92',
  })

  // The archive had a record of the home match, with one player.
  await database.db.insert(matchRecords).values({ matchId: home, source: oldSiteRecordSource, status: 'bezig' })
  await database.db
    .insert(matchAppearances)
    .values({ matchId: home, ours: true, place: 1, sourceName: 'Ane Keeper', starter: true })

  return { away, cup, home }
}

/** A match of the archive, as the steps of the archive wrote it. */
async function archiveMatch(values: Partial<NewMatch>): Promise<number> {
  const [{ insertId }] = await database.db.insert(matches).values({
    clubId: hoofdstad,
    competition: 'Eredivisie',
    dataSource: 'oude-fansite',
    goalsAgainst: 0,
    goalsFor: 1,
    halfTimeAgainst: 0,
    halfTimeFor: 1,
    halfTimeSource: 'oude-fansite',
    home: true,
    kickoffAt: new Date('1990-09-04T12:30:00Z'),
    matchDate: '1990-09-04',
    opponent: 'Hoofdstad',
    referee: 'Oude Fluiter',
    round: 'Wedstrijd 1',
    season: '1990/91',
    status: 'played',
    ...values,
  })

  return insertId
}

const row = async (id: number) => (await database.db.select().from(matches).where(eq(matches.id, id)))[0]

/** Everything the step writes, to compare two runs. */
async function everything() {
  return {
    appearances: await database.db.select().from(matchAppearances).orderBy(asc(matchAppearances.id)),
    cards: await database.db.select().from(matchCards).orderBy(asc(matchCards.id)),
    clubs: await database.db.select().from(clubs).orderBy(asc(clubs.id)),
    goals: await database.db.select().from(matchGoals).orderBy(asc(matchGoals.id)),
    matches: await database.db.select().from(matches).orderBy(asc(matches.id)),
    records: await database.db.select().from(matchRecords).orderBy(asc(matchRecords.matchId)),
    substitutions: await database.db.select().from(matchSubstitutions).orderBy(asc(matchSubstitutions.id)),
  }
}

describe('the step jubileumboek', () => {
  it('does nothing without files', async () => {
    expect(await importCentenaryBook(database.db, [])).toEqual({
      changed: 0,
      created: 0,
      lines: ['no files in CENTENARY_BOOK_FOLDER, so nothing to do'],
      skipped: 0,
      unchanged: 0,
    })
    expect((await importCentenaryBook(database.db, undefined)).lines).toEqual([
      'CENTENARY_BOOK_FOLDER is not set, so nothing to do',
    ])
  })

  it('pairs a match of the archive on club and side, keeps its id and writes over it', async () => {
    const { away, home } = await archive()
    const report = await importCentenaryBook(database.db, madeUpSeasons(), { details: true })

    expect(report).toMatchObject({ changed: 3, created: 1, skipped: 0, unchanged: 0 })
    // The book has the home match a week after the away match, so the rounds change places.
    expect(await row(home)).toMatchObject({
      attendance: 1234,
      clubId: hoofdstad,
      dataSource: 'jubileumboek',
      dateText: null,
      goalsAgainst: 1,
      goalsFor: 2,
      halfTimeFor: null,
      halfTimeSource: null,
      kickoffAt: null,
      matchDate: '1990-09-16',
      opponent: 'Hoofdstad FC',
      referee: 'De Fluiter',
      round: 'Wedstrijd 2',
      status: 'played',
    })
    expect(await row(away)).toMatchObject({ dataSource: 'jubileumboek', matchDate: '1990-09-09', round: 'Wedstrijd 1' })
    expect(report.lines).toContain(
      '1990/91 1990-09-16 Eredivisie Hoofdstad FC: the date changes from 1990-09-04 to 1990-09-16',
    )
  })

  it('replaces the record with that of the book, with the formation and the name of the book', async () => {
    const { home } = await archive()

    await importCentenaryBook(database.db, madeUpSeasons())

    const [record] = await database.db.select().from(matchRecords).where(eq(matchRecords.matchId, home))
    const appearances = await database.db
      .select()
      .from(matchAppearances)
      .where(eq(matchAppearances.matchId, home))
      .orderBy(asc(matchAppearances.id))
    const goals = await database.db
      .select()
      .from(matchGoals)
      .where(eq(matchGoals.matchId, home))
      .orderBy(asc(matchGoals.id))
    const placeOf = (id: null | number) => appearances.find((one) => one.id === id)?.sourceName ?? null

    expect(record).toMatchObject({
      formationOurs: '4-4-2',
      opponentComplete: false,
      savedBy: null,
      source: centenaryBookRecordSource,
      status: 'klaar',
    })
    // The book lists each line from right to left, and `place` counts from left to right.
    expect(
      appearances.toSorted((a, b) => a.place - b.place).map((one) => [one.place, one.sourceName, one.starter]),
    ).toEqual([
      [1, 'Ane Keeper', true],
      [2, 'Eelke Flank', true],
      [3, 'Dirk Dekker', true],
      [4, 'Cor Centrum', true],
      [5, 'Bauke Back', true],
      [6, 'Jan Spits', true],
      [7, 'Hylke Loper', true],
      [8, 'Gerrit Spil', true],
      [9, 'Fokke Midden', true],
      [10, 'Lolke Vleugel', true],
      [11, 'Klaas Punt', true],
      [12, 'Meindert Wissel', false],
    ])
    expect(appearances.every((one) => one.ours && one.playerId !== null)).toBe(true)
    expect(
      goals.map((goal) => [goal.minute, goal.ours, goal.penalty, goal.sourceName, placeOf(goal.appearanceId)]),
    ).toEqual([
      [12, true, false, 'Klaas Punt', 'Klaas Punt'],
      [40, false, false, 'Gast Scorer', null],
      [80, true, true, 'Meindert Wissel', 'Meindert Wissel'],
    ])
    expect(
      (await database.db.select().from(matchSubstitutions).where(eq(matchSubstitutions.matchId, home))).map((one) => [
        placeOf(one.appearanceOutId),
        placeOf(one.appearanceInId),
        one.minute,
      ]),
    ).toEqual([['Lolke Vleugel', 'Meindert Wissel', 60]])
  })

  it('turns each line round by its own length, and keeps the substitutes in their order', () => {
    const record = deriveCentenaryBookRecord(
      madeUpMatch({
        lineup: {
          defenders: ['Bauke Back', 'Cor Centrum', 'Dirk Dekker'],
          forwards: ['Jan Spits', 'Klaas Punt', 'Lolke Vleugel'],
          goalkeeper: 'Ane Keeper',
          midfielders: ['Eelke Flank', 'Fokke Midden', 'Gerrit Spil', 'Hylke Loper'],
        },
        substitutions: [
          { in: 'Meindert Wissel', minute: 60, out: 'Klaas Punt' },
          { in: 'Nanne Reserve', minute: 70, out: 'Bauke Back' },
        ],
      }),
      () => ({ id: 1, personId: null }),
    )

    expect(record.formation).toBe('3-4-3')
    expect(record.appearances.toSorted((a, b) => a.place - b.place).map((one) => one.name)).toEqual([
      'Ane Keeper',
      ...['Dirk Dekker', 'Cor Centrum', 'Bauke Back'],
      ...['Hylke Loper', 'Gerrit Spil', 'Fokke Midden', 'Eelke Flank'],
      ...['Lolke Vleugel', 'Klaas Punt', 'Jan Spits'],
      ...['Meindert Wissel', 'Nanne Reserve'],
    ])
  })

  it('counts in its lines by default, and names no match, club or player', async () => {
    await archive()

    const { lines } = await importCentenaryBook(database.db, madeUpSeasons())

    expect(lines).toEqual([
      '2 dates change',
      '1 new clubs for the centenary book',
      '10 values are replaced and 45 empty ones are filled, compared with before the book',
    ])
  })

  it('keeps a red card and a substitution without a minute, in a record that is klaar', async () => {
    const [season] = madeUpSeasons()
    const match = madeUpMatch({
      cards: [{ kind: 'rood', player: 'Cor Centrum' }],
      substitutions: [{ in: 'Meindert Wissel', minute: null, out: 'Lolke Vleugel' }],
    })
    const files = [{ ...season!, matches: [match] }]
    const report = await importCentenaryBook(database.db, files, { details: true })
    const cards = await database.db.select().from(matchCards)
    const substitutions = await database.db.select().from(matchSubstitutions)

    expect(cards.map((card) => [card.kind, card.minute])).toEqual([['rood', null]])
    expect(substitutions.map((one) => one.minute)).toEqual([null])
    expect((await database.db.select().from(matchRecords))[0]?.status).toBe('klaar')
    expect(report.lines.filter((line) => line.includes('bezig'))).toEqual([])
    expect(await importCentenaryBook(database.db, files)).toMatchObject({ changed: 0, unchanged: 1 })
  })

  it('gives a yellow-red card without a yellow card one before it, without a minute', async () => {
    const [season] = madeUpSeasons()
    const match = madeUpMatch({
      cards: [
        { kind: 'geel-rood', player: 'Cor Centrum' },
        { kind: 'geel', player: 'Bauke Back' },
        { kind: 'geel-rood', player: 'Bauke Back' },
      ],
    })
    const files = [{ ...season!, matches: [match] }]

    await importCentenaryBook(database.db, files)

    const appearances = await database.db.select().from(matchAppearances)
    const nameOf = new Map(appearances.map((one) => [one.id, one.sourceName]))
    const cards = await database.db.select().from(matchCards).orderBy(asc(matchCards.id))

    expect(cards.map((card) => [card.kind, nameOf.get(card.appearanceId), card.minute])).toEqual([
      ['geel', 'Cor Centrum', null],
      ['geel-rood', 'Cor Centrum', null],
      ['geel', 'Bauke Back', null],
      ['geel-rood', 'Bauke Back', null],
    ])
    expect((await database.db.select().from(matchRecords))[0]?.status).toBe('klaar')
    expect(await importCentenaryBook(database.db, files)).toMatchObject({ changed: 0, unchanged: 1 })
  })

  it('leaves the card of a player who did not play out, and keeps the record bezig with a line', async () => {
    const [season] = madeUpSeasons()
    const match = madeUpMatch({ cards: [{ kind: 'rood', player: 'Nanne Reserve' }] })
    const report = await importCentenaryBook(database.db, [{ ...season!, matches: [match] }], { details: true })

    expect(await database.db.select().from(matchCards)).toEqual([])
    expect(report.lines).toContain(
      '1990/91 1990-09-04 Eredivisie Hoofdstad FC: the record is bezig: the rood card for Nanne Reserve is left out: he did not play',
    )
  })

  it('makes a new match for a match without a row, and a club the database does not have', async () => {
    await archive()

    const report = await importCentenaryBook(database.db, madeUpSeasons(), { details: true })
    const [club] = await database.db.select().from(clubs).where(eq(clubs.name, 'VV Nieuwdorp'))
    const [match] = await database.db.select().from(matches).where(eq(matches.competition, 'Eerste divisie'))

    expect(club).toMatchObject({ name: 'VV Nieuwdorp', slug: 'vv-nieuwdorp', wikipediaPage: null })
    expect(match).toMatchObject({
      clubId: club?.id,
      dataSource: 'jubileumboek',
      matchDate: '1991-08-25',
      round: 'Wedstrijd 1',
      season: '1991/92',
    })
    expect(report.lines).toContain("new club 'VV Nieuwdorp' for the centenary book")
  })

  it('pairs a cup match on its club, also when its round is written differently', async () => {
    const { cup } = await archive()
    const seasons = madeUpSeasons()

    seasons[1]!.matches[1]!.round = 'Ronde vier'
    await importCentenaryBook(database.db, seasons)

    expect((await row(cup))?.round).toBe('Vierde ronde')

    expect(await row(cup)).toMatchObject({ dataSource: 'jubileumboek', goalsFor: 1, matchDate: '1991-10-08' })
    expect(
      (await database.db.select().from(matchGoals).where(eq(matchGoals.matchId, cup))).map((goal) => [
        goal.ours,
        goal.ownGoal,
        goal.sourceName,
        goal.playerId,
      ]),
    ).toEqual([[true, true, 'Gast Pech', null]])
  })

  it('changes nothing in a second run', async () => {
    await archive()
    await importCentenaryBook(database.db, madeUpSeasons())

    const before = await everything()
    const report = await importCentenaryBook(database.db, madeUpSeasons(), { details: true })

    expect(report).toMatchObject({ changed: 0, created: 0, skipped: 0, unchanged: 4 })
    expect(await everything()).toEqual(before)
  })

  it('puts a player whose place differs back in his place', async () => {
    const { home } = await archive()

    await importCentenaryBook(database.db, madeUpSeasons())
    await database.db.update(matchAppearances).set({ place: 99 }).where(eq(matchAppearances.sourceName, 'Ane Keeper'))

    expect(await importCentenaryBook(database.db, madeUpSeasons())).toMatchObject({ changed: 4, unchanged: 0 })
    expect(
      (
        await database.db
          .select()
          .from(matchAppearances)
          .where(eq(matchAppearances.matchId, home))
          .orderBy(asc(matchAppearances.place))
      )[0],
    ).toMatchObject({ place: 1, sourceName: 'Ane Keeper' })
  })

  it('links the referee of a match to his own record, and takes away the one of the archive', async () => {
    const { away, home } = await archive()
    const [{ insertId }] = await database.db.insert(referees).values({ familyName: 'Fluiter', givenName: 'Oude' })

    await database.db.update(matches).set({ refereeId: insertId }).where(eq(matches.dataSource, 'oude-fansite'))
    await importCentenaryBook(database.db, madeUpSeasons())

    const linked = (await row(home))?.refereeId
    const [created] = await database.db.select().from(matches).where(eq(matches.competition, 'Eerste divisie'))

    expect(linked).not.toBeNull()
    expect(linked).not.toBe(insertId)
    expect(created?.refereeId).toBe(linked)
    // The book has no referee of the away match.
    expect((await row(away))?.refereeId).toBeNull()
  })

  it('marks a final of the cup as neutral ground', async () => {
    const [season] = madeUpSeasons()
    const final = madeUpMatch({ competition: 'KNVB Beker', round: 'Finale' })

    await importCentenaryBook(database.db, [{ ...season!, matches: [final, madeUpMatch()] }])

    expect(
      (await database.db.select().from(matches).orderBy(asc(matches.id))).map((one) => [one.competition, one.neutral]),
    ).toEqual(
      expect.arrayContaining([
        ['KNVB Beker', true],
        ['Eredivisie', false],
      ]),
    )
  })

  it('changes nothing in a second run after an editor chose the person of a scorer against us', async () => {
    const { home } = await archive()

    await importCentenaryBook(database.db, madeUpSeasons())

    const [{ insertId: personId }] = await database.db.insert(persons).values({ name: 'Gast Scorer' })

    await saveScorerChoice(database.db, { matchId: home, name: 'Gast Scorer', personId, userId: null })
    await applyOpponentChoices(database.db)

    const before = await everything()

    expect(before.goals.some((goal) => goal.personId === personId)).toBe(true)
    expect(await importCentenaryBook(database.db, madeUpSeasons())).toMatchObject({ changed: 0, unchanged: 4 })
    expect(await everything()).toEqual(before)
  })

  it('leaves the parts the editors marked, and a record they saved', async () => {
    const { away, home } = await archive()

    await database.db.insert(matchEdits).values({
      beforeGoals: '[]',
      beforeMatch: '{}',
      editedAt: new Date('2026-12-01T10:00:00Z'),
      editedBy: adminId,
      kickoffEdited: true,
      matchId: home,
    })
    await database.db
      .insert(matchRecords)
      .values({ matchId: away, savedBy: adminId, source: 'Wedstrijdblad', status: 'klaar' })

    const report = await importCentenaryBook(database.db, madeUpSeasons(), { details: true })

    expect(await row(home)).toMatchObject({
      dataSource: 'jubileumboek',
      goalsFor: 2,
      kickoffAt: new Date('1990-09-04T12:30:00Z'),
      matchDate: '1990-09-04',
    })
    expect((await database.db.select().from(matchRecords).where(eq(matchRecords.matchId, away)))[0]).toMatchObject({
      savedBy: adminId,
      source: 'Wedstrijdblad',
    })
    expect(report.lines).toContain(
      '1990/91 1990-09-16 Eredivisie Hoofdstad FC: stays as the editors entered it: the kick-off',
    )
    expect(report.lines).toContain(
      '1990/91 1990-09-09 Eredivisie Havenstad: the editors saved a record or filled in the goals, so they stay',
    )
  })

  it('leaves a match the editors added as it is', async () => {
    const [{ insertId }] = await database.db.insert(matches).values({
      clubId: havenstad,
      competition: 'KNVB Beker',
      dataSource: 'redactie',
      goalsAgainst: 0,
      goalsFor: 3,
      home: false,
      matchDate: '1991-10-08',
      opponent: 'Havenstad',
      round: 'Vierde ronde',
      season: '1991/92',
      sourceLine: 'Verzonnen krant, 9 oktober 1991',
      status: 'played',
    })
    const before = await row(insertId)
    const report = await importCentenaryBook(database.db, madeUpSeasons(), { details: true })

    expect(await row(insertId)).toEqual(before)
    expect(report.lines).toContain(
      `skipped 1991/92 1991-10-08 KNVB Beker Havenstad: the editors added this match (match ${insertId}), so it stays`,
    )
  })

  it('refuses a file with two matches of one competition against one club on one side', async () => {
    const [season] = madeUpSeasons()
    const cup = (date: string, round: string) => madeUpMatch({ competition: 'KNVB Beker', date, round })

    await expect(
      importCentenaryBook(database.db, [
        { ...season!, matches: [cup('1990-10-10', 'Eerste ronde'), cup('1990-11-10', 'Tweede ronde')] },
      ]),
    ).rejects.toThrow('the file has two home matches of this competition against this club')
    expect(await database.db.select().from(matches)).toHaveLength(0)
  })

  it('pairs a European tie over two legs on home and away, and keeps the rounds it has', async () => {
    const [season] = madeUpSeasons()
    const leg = (home: boolean, date: string, round: string) =>
      madeUpMatch({ competition: 'UEFA Cup', date, home, round })
    const first = await archiveMatch({
      competition: 'UEFA Cup',
      home: true,
      matchDate: '1990-09-18',
      round: 'Eerste ronde, wedstrijd 1/2',
    })
    const second = await archiveMatch({
      competition: 'UEFA Cup',
      home: false,
      kickoffAt: null,
      matchDate: '1990-10-02',
      round: 'Eerste ronde, wedstrijd 2/2',
    })

    await importCentenaryBook(database.db, [
      { ...season!, matches: [leg(false, '1990-10-03', 'Terugwedstrijd'), leg(true, '1990-09-19', 'Heenwedstrijd')] },
    ])

    expect(await row(first)).toMatchObject({ matchDate: '1990-09-19', round: 'Eerste ronde, wedstrijd 1/2' })
    expect(await row(second)).toMatchObject({ matchDate: '1990-10-03', round: 'Eerste ronde, wedstrijd 2/2' })
    expect(await database.db.select().from(matches)).toHaveLength(2)
  })

  it('keeps the round of a match from Wikipedia, also when the dates have another order', async () => {
    const [season] = madeUpSeasons()
    // Postponed: the first round was played after the second.
    const first = await archiveMatch({ dataSource: 'wikipedia', round: 'Speelronde 1' })
    const second = await archiveMatch({
      clubId: havenstad,
      dataSource: 'wikipedia',
      home: false,
      matchDate: '1990-09-09',
      opponent: 'Havenstad',
      round: 'Speelronde 2',
    })
    const book = {
      ...season!,
      matches: [
        madeUpMatch({ date: '1990-10-20' }),
        madeUpMatch({ date: '1990-09-09', home: false, opponent: 'Havenstad' }),
        madeUpMatch({ date: '1990-11-01', opponent: 'VV Nieuwdorp' }),
      ],
    }

    await importCentenaryBook(database.db, [book])

    expect(await row(first)).toMatchObject({ matchDate: '1990-10-20', round: 'Speelronde 1' })
    expect(await row(second)).toMatchObject({ round: 'Speelronde 2' })
    // The new match is the third by date, and its number is free.
    expect((await database.db.select().from(matches).where(eq(matches.opponent, 'VV Nieuwdorp')))[0]?.round).toBe(
      'Wedstrijd 3',
    )
  })

  it('refuses a file that lacks a match we have in one of its competitions, and writes nothing', async () => {
    await archive()

    const before = await everything()
    const [first, second] = madeUpSeasons()
    const failed: unknown = await importCentenaryBook(database.db, [
      second!,
      { ...first!, matches: first!.matches.slice(0, 1) },
    ]).catch((error: unknown) => error)

    expect(describeCentenaryBookError(failed, false)).toContain(
      'The file of 1990/91 lacks 1 of the matches we have in its competitions, so nothing was written.',
    )
    expect(describeCentenaryBookError(failed, false)).not.toContain('Havenstad')
    expect(describeCentenaryBookError(failed, true)).toContain('1990-09-09 Eredivisie Havenstad')
    expect(await everything()).toEqual(before)
  })

  it('refuses a match that is in the database only on the other side', async () => {
    const [first] = madeUpSeasons()

    await archiveMatch({ home: false })

    await expect(importCentenaryBook(database.db, [{ ...first!, matches: [madeUpMatch()] }])).rejects.toThrow(
      'a home match in the file, but match',
    )
  })

  it('imports a file with a match of every competition, and a second run changes nothing', async () => {
    const [season] = madeUpSeasons()
    const all = competitions.map((competition, index) => {
      const league = competition === 'Eredivisie' || competition === 'Eerste divisie'

      return madeUpMatch({
        competition,
        date: `1990-09-${String(index + 1).padStart(2, '0')}`,
        round: league ? null : 'Eerste ronde',
      })
    })
    const book = [{ ...season!, matches: all }]

    expect(await importCentenaryBook(database.db, book)).toMatchObject({ created: competitions.length })

    const before = await everything()

    expect(await importCentenaryBook(database.db, book)).toMatchObject({
      changed: 0,
      created: 0,
      unchanged: competitions.length,
    })
    expect(await everything()).toEqual(before)
  })

  it('fails on a player of ours who is not in players of the season, and writes nothing', async () => {
    await archive()

    const before = await everything()
    const [first, second] = madeUpSeasons()
    const match = madeUpMatch({ lineup: { ...madeUpMatch().lineup, goalkeeper: 'Onbekende Keeper' } })

    const failed: unknown = await importCentenaryBook(database.db, [first!, { ...second!, matches: [match] }]).catch(
      (error: unknown) => error,
    )

    // The log names him only with --book-details.
    expect(describeCentenaryBookError(failed, false)).toContain('1 players of the centenary book are not in')
    expect(describeCentenaryBookError(failed, false)).not.toContain('Onbekende Keeper')
    expect(describeCentenaryBookError(failed, true)).toBe(
      '1 players of the centenary book are not in players of their season, so nothing was written: Onbekende Keeper (1991/92, first 1990-09-04 Eredivisie Hoofdstad FC)',
    )
    expect(await everything()).toEqual(before)
  })

  it.each([
    ['with a minute for every goal', 30, 105, { afterNinetyAgainst: 0, afterNinetyFor: 1 }],
    ['without a minute for a goal', null, 105, { afterNinetyAgainst: null, afterNinetyFor: null }],
  ])('writes a match with extra time %s', async (_, first, second, afterNinety) => {
    const [season] = madeUpSeasons()
    const goal = (minute: null | number, player: string) => ({
      minute,
      ours: true,
      ownGoal: false,
      penalty: false,
      player,
    })

    await importCentenaryBook(database.db, [
      {
        ...season!,
        matches: [
          madeUpMatch({
            competition: 'KNVB Beker',
            goals: [goal(first, 'Klaas Punt'), goal(second, 'Jan Spits')],
            result: { against: 0, extraTime: true, for: 2, penalties: null },
            round: 'Eerste ronde',
          }),
        ],
      },
    ])

    expect(await database.db.select().from(matches)).toMatchObject([
      { ...afterNinety, extraTime: true, goalsAgainst: 0, goalsFor: 2, penaltiesFor: null },
    ])
  })

  it('writes the series of penalties of a match', async () => {
    const [season] = madeUpSeasons()

    await importCentenaryBook(database.db, [
      {
        ...season!,
        matches: [
          madeUpMatch({
            competition: 'KNVB Beker',
            result: { against: 0, extraTime: true, for: 0, penalties: { against: 3, for: 4 } },
            round: 'Eerste ronde',
          }),
        ],
      },
    ])

    expect(await database.db.select().from(matches)).toMatchObject([
      { afterNinetyAgainst: 0, afterNinetyFor: 0, extraTime: true, penaltiesAgainst: 3, penaltiesFor: 4 },
    ])
  })

  it('refuses a match that two rows of the database fit, and writes nothing', async () => {
    const [season] = madeUpSeasons()

    await archiveMatch({})
    await archiveMatch({ matchDate: '1990-11-04', round: 'Wedstrijd 2' })
    const before = await everything()

    await expect(importCentenaryBook(database.db, [{ ...season!, matches: [madeUpMatch()] }])).rejects.toThrow(
      '2 matches in the database fit',
    )
    expect(await everything()).toEqual(before)
  })
})
