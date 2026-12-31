// The kept matches of the centenary book and the list of what it replaces, with made-up data.
import type { TestDatabase } from '@fansite/db/test-database'

import {
  adminUsers,
  clubs,
  matchAppearances,
  matchBookOriginals,
  matchCards,
  matchEdits,
  matches,
  matchGoals,
  matchIncidents,
  matchRecords,
  matchShootoutKicks,
  matchSubstitutions,
  matchUnrecordedCards,
  type NewMatch,
  oldSiteRecordSource,
  persons,
  players,
  wikipediaRecordSource,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { CentenaryBookSeason } from './centenary-book-file.ts'

import { bookListFileName, formatBookList, notInTheBook } from './centenary-book-list.ts'
import { decodeMatchState, previousSourcesOf, readMatchStates } from './centenary-book-originals.ts'
import { importCentenaryBook } from './centenary-book.ts'
import { oldSiteSteps, runOldSiteImport } from './import-old-site.ts'
import { oldSiteDataFolder } from './old-site-file.ts'
import { madeUpMatch, madeUpPlayers } from './test-centenary-book.ts'

let database: TestDatabase
let adminId = 0
let hoofdstad = 0
const made: string[] = []

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  for (const folder of made) {
    rmSync(folder, { force: true, recursive: true })
  }
  // Undefined when the server wasn't there, which beforeAll has already reported.
  await database?.drop()
})

beforeEach(async () => {
  for (const table of ['match_edits', 'matches', 'players', 'clubs', 'referees', 'admin_users']) {
    await database.pool.query(`DELETE FROM ${table}`)
  }
  await database.pool.query("INSERT INTO admin_users (email, role) VALUES ('redactie@example.org', 'editor')")
  adminId = (await database.db.select().from(adminUsers))[0]?.id ?? 0
  await database.db.insert(clubs).values({ name: 'Hoofdstad FC', slug: 'hoofdstad-fc' })
  hoofdstad = (await database.db.select().from(clubs))[0]?.id ?? 0
  await database.db.insert(players).values(
    madeUpPlayers.map((name) => ({
      searchTerm: name,
      season: '1990/91',
      source: 'statistieken' as const,
      sourceName: name,
    })),
  )
})

/** A home match of the archive against Hoofdstad FC, three days before the file has it. */
async function storedMatch(values: Partial<NewMatch> = {}): Promise<number> {
  const [{ insertId }] = await database.db.insert(matches).values({
    attendance: 999,
    clubId: hoofdstad,
    competition: 'Eredivisie',
    dataSource: 'oude-fansite',
    goalsAgainst: 0,
    goalsFor: 1,
    home: true,
    kickoffAt: new Date('1990-09-01T12:30:00Z'),
    matchDate: '1990-09-01',
    opponent: 'Hoofdstad FC',
    referee: null,
    round: 'Wedstrijd 1',
    season: '1990/91',
    status: 'played',
    ...values,
  })

  return insertId
}

/**
 * A record of that match with both teams and every kind of event, and its goals. Our keeper has
 * the shirt number 1, and `Vreemde Spits` is not in the file.
 */
async function storedRecord(matchId: number, source: null | string = oldSiteRecordSource): Promise<void> {
  await database.db.insert(matchRecords).values({ formationOurs: '4-3-3', matchId, source, status: 'bezig' })

  const add = async (ours: boolean, sourceName: string, place: number, more = {}) => {
    const [{ insertId }] = await database.db
      .insert(matchAppearances)
      .values({ matchId, ours, place, sourceName, starter: true, ...more })

    return insertId
  }
  const keeper = await add(true, 'Ane Keeper', 1, { captain: true, shirtNumber: 1 })
  const stranger = await add(true, 'Vreemde Spits', 2)
  const bench = await add(true, 'Bank Zitter', 3, { starter: false })
  const guest = await add(false, 'Gast Keeper', 1)
  const guestBench = await add(false, 'Gast Invaller', 2, { starter: false })

  await database.db
    .insert(matchSubstitutions)
    .values({ appearanceInId: guestBench, appearanceOutId: guest, matchId, minute: 70, ours: false })
  await database.db.insert(matchCards).values({ appearanceId: stranger, kind: 'geel', matchId, minute: 30, ours: true })
  await database.db
    .insert(matchIncidents)
    .values({ appearanceId: stranger, kind: 'strafschop-gemist', matchId, minute: 50, ours: true })
  await database.db
    .insert(matchShootoutKicks)
    .values({ appearanceId: bench, matchId, ours: true, outcome: 'raak', round: 1 })
  await database.db.insert(matchGoals).values({
    appearanceId: stranger,
    assistAppearanceId: keeper,
    matchId,
    minute: 12,
    ours: true,
    sourceName: 'Vreemde Spits',
  })
}

/** A card of Wikipedia of a match without a line-up. */
const unrecordedCard = (matchId: number, more: { kind?: 'geel' | 'rood'; name?: string; personId?: number } = {}) =>
  database.db.insert(matchUnrecordedCards).values({
    createdAt: new Date('2026-01-01T10:00:00Z'),
    kind: 'rood',
    matchId,
    name: 'Losse Kaart',
    ours: true,
    ...more,
  })

/** An entry of the editors for the facts of a match. */
const factsEntry = (matchId: number) =>
  database.db.insert(matchEdits).values({
    beforeGoals: '[]',
    beforeMatch: '{}',
    editedAt: new Date('2026-01-01T10:00:00Z'),
    editedBy: adminId,
    factsEdited: true,
    matchId,
  })

/** A folder of the book with the file of 1990/91. */
function bookFolder(content: CentenaryBookSeason = season()): string {
  const folder = mkdtempSync(path.join(tmpdir(), 'fansite-centenary-book-'))

  made.push(folder)
  writeFileSync(path.join(folder, '1990-91.json'), JSON.stringify(content))

  return folder
}

/**
 * Every table that hangs on a match, through a foreign key on `matches` or on one of its
 * tables, and `matches` itself: the rows as text, without what the step adds.
 */
async function everythingOfMatches(): Promise<Record<string, string[]>> {
  const [keys] = await database.pool.query(
    'SELECT table_name AS child, referenced_table_name AS parent FROM information_schema.key_column_usage WHERE table_schema = DATABASE() AND referenced_table_name IS NOT NULL',
  )
  const found = new Set(['matches'])
  let size = 0

  while (size !== found.size) {
    size = found.size
    for (const { child, parent } of keys as { child: string; parent: string }[]) {
      if (found.has(parent) && child !== 'match_book_originals') {
        found.add(child)
      }
    }
  }

  const all: Record<string, string[]> = {}

  for (const name of [...found].toSorted()) {
    const [content] = await database.pool.query(`SELECT * FROM \`${name}\``)

    all[name] = (content as unknown[])
      .map((row) => JSON.stringify(row, (key, value: unknown) => (key === 'previous_sources' ? undefined : value)))
      .toSorted()
  }

  return all
}

/** The list of a run of the step, without the header. */
async function list(content: CentenaryBookSeason = season()): Promise<string[]> {
  const report = await importCentenaryBook(database.db, [content], { list: true })

  return report.files![0]!.content.trimEnd().split('\n').slice(1)
}

/** The command with only the step of the book. */
async function run(folder: string, options: Parameters<typeof runOldSiteImport>[1] = {}) {
  const lines: string[] = []
  const code = await runOldSiteImport(database.url, {
    env: { CENTENARY_BOOK_FOLDER: folder },
    folder: oldSiteDataFolder,
    steps: oldSiteSteps.filter((step) => step.name === 'jubileumboek'),
    write: (line) => lines.push(line),
    ...options,
  })

  return { code, text: lines.join('\n') }
}

/** The result of a match without goals. */
const noGoals = { against: 0, extraTime: false, for: 0, penalties: null }

/** The file of 1990/91 with the one home match, a 1-0 with another scorer. */
function season(more: Partial<CentenaryBookSeason['matches'][number]> = {}): CentenaryBookSeason {
  return {
    matches: [
      madeUpMatch({
        attendance: 1234,
        date: '1990-09-04',
        goals: [{ minute: 12, ours: true, ownGoal: false, penalty: false, player: 'Klaas Punt' }],
        result: { against: 0, extraTime: false, for: 1, penalties: null },
        ...more,
      }),
    ],
    season: '1990/91',
    version: 1,
  }
}

const originals = () => database.db.select().from(matchBookOriginals)

describe('the kept matches of the centenary book', () => {
  it('keeps the match of before the first import, whatever a later file says', async () => {
    const id = await storedMatch()

    await storedRecord(id)
    await importCentenaryBook(database.db, [season()])

    const first = await originals()

    expect(first).toHaveLength(1)
    expect(decodeMatchState(first[0]!.original!).match).toMatchObject({
      attendance: 999,
      dataSource: 'oude-fansite',
      matchDate: '1990-09-01',
    })

    const report = await importCentenaryBook(database.db, [season({ attendance: 4321 })])

    expect(report.changed).toBe(1)
    expect(await originals()).toEqual(first)
  })

  it('holds everything to rebuild the match, in every table that hangs on it', async () => {
    const id = await storedMatch()

    await storedRecord(id)
    await factsEntry(id)
    await unrecordedCard(id)

    const before = await everythingOfMatches()

    await importCentenaryBook(database.db, [season({ date: '1990-09-05' })])
    expect(await everythingOfMatches()).not.toEqual(before)

    const [kept] = await originals()
    const state = decodeMatchState(kept!.original!)

    await database.db.delete(matchGoals).where(eq(matchGoals.matchId, id))
    await database.db.delete(matchRecords).where(eq(matchRecords.matchId, id))
    await database.db.delete(matchEdits).where(eq(matchEdits.matchId, id))
    // As the next import of the season does.
    await database.db.delete(matchUnrecordedCards).where(eq(matchUnrecordedCards.matchId, id))
    await database.db.update(matches).set(state.match).where(eq(matches.id, id))
    await database.db.insert(matchRecords).values(state.record!)
    await database.db.insert(matchAppearances).values(state.appearances)
    await database.db.insert(matchSubstitutions).values(state.substitutions)
    await database.db.insert(matchCards).values(state.cards)
    await database.db.insert(matchIncidents).values(state.incidents)
    await database.db.insert(matchShootoutKicks).values(state.shootoutKicks)
    await database.db.insert(matchGoals).values(state.goals)
    await database.db.insert(matchEdits).values(state.edit!)
    await database.db.insert(matchUnrecordedCards).values(state.unrecordedCards)

    expect(await everythingOfMatches()).toEqual(before)
  })

  it('lists a card of Wikipedia that a line-up of the book takes out of view', async () => {
    await unrecordedCard(await storedMatch())

    expect((await list()).filter((line) => line.includes(';kaart;'))).toEqual([
      '1990/91;1990-09-04;Hoofdstad FC;thuis;kaart;Losse Kaart rood;staat niet in het boek;nee',
    ])
  })

  it('lists the cards of a record that does not count and those of Wikipedia, each once', async () => {
    const id = await storedMatch()

    await storedRecord(id)
    await unrecordedCard(id)
    await unrecordedCard(id, { kind: 'geel', name: 'Vreemde Spits' })

    expect((await list()).filter((line) => line.includes(';kaart;'))).toEqual([
      '1990/91;1990-09-04;Hoofdstad FC;thuis;kaart;Losse Kaart rood;staat niet in het boek;nee',
      '1990/91;1990-09-04;Hoofdstad FC;thuis;kaart;Vreemde Spits geel 30’;staat niet in het boek;nee',
    ])
  })

  it('lists a card of one person once, when the sources spell the name differently', async () => {
    const id = await storedMatch()
    const [{ insertId: personId }] = await database.db.insert(persons).values({})

    await storedRecord(id)
    await database.db.update(matchAppearances).set({ personId }).where(eq(matchAppearances.sourceName, 'Vreemde Spits'))
    await unrecordedCard(id, { kind: 'geel', name: 'V. Spits', personId })

    expect((await list()).filter((line) => line.includes(';kaart;'))).toEqual([
      '1990/91;1990-09-04;Hoofdstad FC;thuis;kaart;Vreemde Spits geel 30’;staat niet in het boek;nee',
    ])
  })

  it('holds a card and a substitution without a minute, and gives them back', async () => {
    const id = await storedMatch()

    await database.db.insert(matchRecords).values({ matchId: id, source: oldSiteRecordSource, status: 'bezig' })

    const add = async (sourceName: string, place: number, starter: boolean) => {
      const [{ insertId }] = await database.db
        .insert(matchAppearances)
        .values({ matchId: id, ours: true, place, sourceName, starter })

      return insertId
    }
    const off = await add('Vreemde Spits', 1, true)
    const on = await add('Bank Zitter', 2, false)

    await database.db
      .insert(matchSubstitutions)
      .values({ appearanceInId: on, appearanceOutId: off, matchId: id, minute: null, ours: true })
    await database.db
      .insert(matchCards)
      .values({ appearanceId: off, kind: 'rood', matchId: id, minute: null, ours: true })

    const before = await everythingOfMatches()

    await importCentenaryBook(database.db, [season()])

    const [kept] = await originals()
    const state = decodeMatchState(kept!.original!)

    expect(state.substitutions.map((one) => one.minute)).toEqual([null])
    expect(state.cards.map((card) => card.minute)).toEqual([null])

    await database.db.delete(matchGoals).where(eq(matchGoals.matchId, id))
    await database.db.delete(matchRecords).where(eq(matchRecords.matchId, id))
    await database.db.update(matches).set(state.match).where(eq(matches.id, id))
    await database.db.insert(matchRecords).values(state.record!)
    await database.db.insert(matchAppearances).values(state.appearances)
    await database.db.insert(matchSubstitutions).values(state.substitutions)
    await database.db.insert(matchCards).values(state.cards)

    expect(await everythingOfMatches()).toEqual(before)
  })

  it('notes that the book added a match, and goes with the match', async () => {
    await importCentenaryBook(database.db, [season()])

    const [match] = await database.db.select().from(matches)

    expect((await originals()).map((row) => [row.matchId, row.original])).toEqual([[match!.id, null]])

    await database.db.delete(matches)
    expect(await originals()).toEqual([])
  })

  it('keeps no match that the book holds already without one', async () => {
    await storedMatch({ dataSource: 'jubileumboek' })
    await importCentenaryBook(database.db, [season()])

    expect(await originals()).toEqual([])
  })

  it.each([
    ['of the archive', { dataSource: 'oude-fansite' as const }, oldSiteRecordSource, false, ['oude-fansite']],
    ['of Wikipedia', { dataSource: 'wikipedia' as const }, wikipediaRecordSource, false, ['wikipedia']],
    [
      'of the editors',
      { dataSource: 'oude-fansite' as const },
      'Een verslag van toen',
      true,
      ['oude-fansite', 'redactie'],
    ],
    [
      'of two sources',
      { dataSource: 'oude-fansite' as const },
      wikipediaRecordSource,
      false,
      ['wikipedia', 'oude-fansite'],
    ],
  ])(
    'notes where a match %s came from, and a second import leaves it',
    async (_name, values, source, entry, sources) => {
      const id = await storedMatch(values)

      await storedRecord(id, source)
      if (entry) {
        await factsEntry(id)
      }
      await importCentenaryBook(database.db, [season()])

      const previous = async () => (await database.db.select().from(matches))[0]?.previousSources

      expect(await previous()).toEqual(sources)

      await importCentenaryBook(database.db, [season({ attendance: 4321 })])
      expect(await previous()).toEqual(sources)
    },
  )

  // The step leaves such a match as it is for now, so only the function can show it.
  it('takes the editors as the source of a match they added', async () => {
    const id = await storedMatch({ dataSource: 'redactie', sourceLine: 'De krant' })
    const state = (await readMatchStates(database.db, [id])).get(id)!

    expect(previousSourcesOf(state)).toEqual(['redactie'])
  })

  it('notes no source for a match the book added', async () => {
    await importCentenaryBook(database.db, [season()])
    await importCentenaryBook(database.db, [season()])

    expect((await database.db.select().from(matches))[0]?.previousSources).toBeNull()
  })
})

describe('the list of what the centenary book replaces', () => {
  it('has a line for a value that is replaced or goes away, and none for one that is filled', async () => {
    const id = await storedMatch()

    await storedRecord(id)
    await factsEntry(id)
    await database.db.update(matches).set({ kickoffAt: new Date('1990-09-01T12:30:00Z') })

    const lines = await list()
    const line = (field: string, old: string, next: string, editors = 'nee') =>
      `1990/91;1990-09-04;Hoofdstad FC;thuis;${field};${old};${next};${editors}`

    expect(lines).toContain(line('datum', '1990-09-01', '1990-09-04'))
    expect(lines).toContain(line('aftraptijd', '14:30', notInTheBook))
    expect(lines).toContain(line('formatie', '4-3-3', '4-4-2'))
    expect(lines).toContain(line('speler', 'Vreemde Spits (basisspeler)', notInTheBook))
    // The book gives no shirt number, no captain and no opponent, so those stay.
    expect(lines.filter((one) => /Ane Keeper \(|tegenstander\)|;speler tegenstander;/u.test(one))).toEqual([])
    expect(lines).toContain(line('doelpunt', 'Vreemde Spits 12’ (assist Ane Keeper)', 'Klaas Punt 12’'))
    expect(lines).toContain(line('kaart', 'Vreemde Spits geel 30’', notInTheBook))
    expect(lines).toContain(line('gemiste strafschop', 'Vreemde Spits 50’', notInTheBook))
    // Bank Zitter is an unused substitute, so he stays. The book's match had no shoot-out, so
    // his kick goes and is named.
    expect(lines.filter((one) => one.includes('Bank Zitter'))).toEqual([
      line('strafschoppenserie', 'ronde 1: Bank Zitter raak', notInTheBook),
    ])
    // The book decides over the editors too, and the line says that they entered the value.
    expect(lines).toContain(line('toeschouwers', '999', '1234', 'ja'))
    expect(lines.filter((one) => /;(scheidsrechter|uitslag);/u.test(one))).toEqual([])
  })

  it('has no line for an empty value that is filled, and counts it', async () => {
    await storedMatch({ attendance: null })

    const report = await importCentenaryBook(database.db, [season()], { list: true })

    expect(report.files![0]!.content).not.toMatch(/;(toeschouwers|scheidsrechter);/u)
    // Spectators, referee, formation, twelve players and one goal; the date is replaced, and
    // the kick-off goes.
    expect(report.lines).toContain('2 values are replaced and 15 empty ones are filled, compared with before the book')
  })

  it('says that an editor had entered the value the book replaced', async () => {
    const id = await storedMatch()

    await database.db.insert(matchRecords).values({ matchId: id, savedBy: adminId, source: 'Eigen', status: 'bezig' })
    await database.db.insert(matchEdits).values({
      beforeGoals: '[]',
      beforeMatch: '{}',
      editedAt: new Date('2026-01-01T10:00:00Z'),
      editedBy: adminId,
      factsEdited: true,
      matchId: id,
    })
    await database.db.update(matches).set({ halfTimeAgainst: 0, halfTimeFor: 1, halfTimeSource: 'redactie' })

    // The file has 0-0, so the half-time of the editors no longer fits.
    const lines = await list(season({ goals: [], result: { against: 0, extraTime: false, for: 0, penalties: null } }))

    expect(lines).toContain('1990/91;1990-09-04;Hoofdstad FC;thuis;ruststand;1–0;staat niet in het boek;ja')
    expect(lines).toContain('1990/91;1990-09-04;Hoofdstad FC;thuis;uitslag;1–0;0–0;nee')
  })

  it('has a line for a value an editor changed after an import, which this run sets back', async () => {
    await storedMatch()
    await importCentenaryBook(database.db, [season()])
    await database.db.update(matches).set({ halfTimeAgainst: 0, halfTimeFor: 1, halfTimeSource: 'redactie' })

    const lines = await list(season({ goals: [], result: { against: 0, extraTime: false, for: 0, penalties: null } }))

    expect(lines).toContain('1990/91;1990-09-04;Hoofdstad FC;thuis;ruststand;1–0;staat niet in het boek;ja')
  })

  it('has a line for each of two equal values that go away', async () => {
    const id = await storedMatch()

    await database.db
      .insert(matchGoals)
      .values([1, 2].map(() => ({ matchId: id, minute: null, ours: true, sourceName: 'Vreemde Spits' })))

    const report = await importCentenaryBook(database.db, [season({ goals: [], result: noGoals })], { list: true })
    const goals = report.files![0]!.content.split('\n').filter((one) => one.includes(';doelpunt;'))

    expect(goals).toEqual(
      [1, 2].map(() => `1990/91;1990-09-04;Hoofdstad FC;thuis;doelpunt;Vreemde Spits;${notInTheBook};nee`),
    )
  })

  it('has one line when both comparisons find the same change', async () => {
    // The half-time of the editors fits the first file and no longer the corrected one, so it
    // is gone compared with before the book and with what this run found.
    await storedMatch({ halfTimeAgainst: 0, halfTimeFor: 1, halfTimeSource: 'redactie' })
    await importCentenaryBook(database.db, [season()])

    const lines = await list(season({ goals: [], result: noGoals }))

    expect(lines.filter((one) => one.includes(';ruststand;'))).toEqual([
      '1990/91;1990-09-04;Hoofdstad FC;thuis;ruststand;1–0;staat niet in het boek;ja',
    ])
  })

  it('has a line for a value an editor changed at a match the book added', async () => {
    await importCentenaryBook(database.db, [season()])
    await database.db.update(matches).set({ halfTimeAgainst: 0, halfTimeFor: 1, halfTimeSource: 'redactie' })

    expect(await list(season({ goals: [], result: noGoals }))).toEqual([
      '1990/91;1990-09-04;Hoofdstad FC;thuis;ruststand;1–0;staat niet in het boek;ja',
    ])
  })

  it('gives the scores of an away match with the home club first', async () => {
    await storedMatch({ halfTimeAgainst: 0, halfTimeFor: 1, halfTimeSource: 'oude-fansite', home: false })

    const lines = await list(
      season({
        goals: [1, 2].map((minute) => ({ minute, ours: false, ownGoal: false, penalty: false, player: 'Gast' })),
        home: false,
        result: { against: 2, extraTime: false, for: 0, penalties: null },
      }),
    )

    expect(lines).toContain('1990/91;1990-09-04;Hoofdstad FC;uit;uitslag;0–1;2–0;nee')
    expect(lines).toContain('1990/91;1990-09-04;Hoofdstad FC;uit;ruststand;0–1;staat niet in het boek;nee')
  })

  it.each([
    [
      false,
      ' What the step did is stored. Run the command again for the list and the steps after it; a value of the editors that this run set back will not be in it.',
    ],
    [true, ''],
  ])('says so without the folder when the file cannot be written (dry run: %s)', async (dryRun, stored) => {
    const folder = bookFolder()

    // A folder where the file should come.
    mkdirSync(path.join(folder, bookListFileName('1990/91')))

    const { code, text } = await run(folder, { bookList: true, dryRun })

    expect(code).toBe(1)
    expect(text).toContain(
      `wijzigingen-1990-91.csv could not be written into the folder of the centenary book.${stored}\n`,
    )
    expect(text).not.toContain(folder)
    expect(await database.db.select().from(matches)).toHaveLength(dryRun ? 0 : 1)
  })

  it('stays the same on a second run', async () => {
    const id = await storedMatch()

    await storedRecord(id)

    expect(await list()).toEqual(await list())
  })

  it('writes a dry run the file the real run writes, and leaves the database as it was', async () => {
    const id = await storedMatch()

    await storedRecord(id)

    const folder = bookFolder()
    const file = path.join(folder, bookListFileName('1990/91'))
    const before = await everythingOfMatches()
    const dry = await run(folder, { bookList: true, dryRun: true })

    expect(dry.code).toBe(0)
    expect(await everythingOfMatches()).toEqual(before)
    expect(await originals()).toEqual([])

    const dryFile = readFileSync(file, 'utf8')

    expect(dryFile.split('\n')[0]).toBe(
      'Seizoen;Datum;Tegenstander;Thuis of uit;Veld;Oude waarde;Nieuwe waarde;Ingevuld door de redactie',
    )

    const real = await run(folder, { bookList: true })

    expect(real.code).toBe(0)
    expect(readFileSync(file, 'utf8')).toBe(dryFile)
    expect(real.text).not.toContain('Vreemde Spits')
  })

  it('writes no file without the option, which the workflow does not pass', async () => {
    await storedMatch()

    const folder = bookFolder()

    expect((await run(folder)).code).toBe(0)
    expect(existsSync(path.join(folder, bookListFileName('1990/91')))).toBe(false)
    expect(
      readFileSync(new URL('../../../.github/workflows/import-old-site.yml', import.meta.url), 'utf8'),
    ).not.toContain('book-list')
  })

  it('writes a value that a spreadsheet would read as a formula as text', () => {
    const content = formatBookList(
      '1990/91',
      ['=1+1', '+31', '-2', '@som', 'een; "twee"'].map((oldValue) => ({
        date: '1990-09-04',
        editors: false,
        field: 'scheidsrechter',
        home: true,
        newValue: 'x',
        oldValue,
        opponent: 'Hoofdstad FC',
      })),
    )
    const cells = content
      .trimEnd()
      .split('\n')
      .slice(1)
      .map((line) => line.replace(/^(?:[^;]*;){5}/u, '').replace(/;x;nee$/u, ''))

    expect(cells.toSorted()).toEqual(["'=1+1", "'+31", "'-2", "'@som", '"een; ""twee"""'].toSorted())
  })
})
