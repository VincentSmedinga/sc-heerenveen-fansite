import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { NewMatch } from './schema.ts'
import type { TestDatabase } from './test-database.ts'

import { withClubs } from './clubs.ts'
import { updateMatch } from './match-changes.ts'
import { removeEntry } from './match-edits.ts'
import { listReportedMatches, listScheduledMatches } from './match-reports.ts'
import {
  linkMatchesToReferees,
  linkMatchToReferee,
  migrateReferees,
  parseReferee,
  splitRefereeName,
  substituteNote,
  withRefereeName,
} from './referees.ts'
import { adminUsers, matchEdits, matches, matchReports, referees, refereeSpellings } from './schema.ts'
import { createTestDatabase } from './test-database.ts'

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  await database.pool.query('DELETE FROM match_edits')
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM referee_spellings')
  await database.pool.query('DELETE FROM referees')
  await database.pool.query('DELETE FROM clubs')
  await database.pool.query('DELETE FROM admin_users')
})

let round = 0

/** A played match with this text as its referee. */
async function addMatch(referee: null | string, values: Partial<NewMatch> = {}): Promise<number> {
  round += 1

  const [row] = await withClubs(database.db, [
    {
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
      ...values,
    } as const,
  ])
  const [inserted] = await database.db.insert(matches).values(row!).$returningId()

  return inserted!.id
}

const matchRow = async (id: number) => (await database.db.select().from(matches).where(eq(matches.id, id)))[0]!

/** The referee a match points to. */
async function refereeOf(id: number) {
  const { refereeId } = await matchRow(id)

  if (refereeId === null) {
    return null
  }

  const [referee] = await database.db.select().from(referees).where(eq(referees.id, refereeId))

  return referee!
}

const everyReferee = () => database.db.select().from(referees)

describe('parseReferee', () => {
  it('takes a country in brackets off the name', () => {
    expect(parseReferee('Proef  Persoon (Sch)')).toEqual({ country: 'GB-SCT', name: 'Proef Persoon', substitute: null })
  })

  it('takes a substitute off the name, and keeps the minute', () => {
    expect(parseReferee("Jan Voorbeeld (37' Piet Maquette)")).toEqual({
      country: null,
      name: 'Jan Voorbeeld',
      substitute: { minute: '37', name: 'Piet Maquette' },
    })
    expect(substituteNote("Jan Voorbeeld (45+2' Piet Maquette)")).toBe(
      'In minuut 45+2 verving Piet Maquette de scheidsrechter.',
    )
    expect(substituteNote('Jan Voorbeeld')).toBeNull()
    expect(substituteNote(null)).toBeNull()
  })

  it('knows that SeM is a country that is gone', () => {
    expect(parseReferee('Proef Persoon (SeM)')).toMatchObject({ country: null, name: 'Proef Persoon' })
  })

  it('keeps brackets it does not know', () => {
    expect(parseReferee('Proef Persoon (jr.)')).toMatchObject({ country: null, name: 'Proef Persoon (jr.)' })
  })
})

describe('splitRefereeName', () => {
  it.each([
    ['Jan Voorbeeld', 'Jan', null, 'Voorbeeld'],
    ['Jan Willem van der Proef', 'Jan Willem', 'van der', 'Proef'],
    ['Van Proef', null, 'Van', 'Proef'],
    ['Proefman', null, null, 'Proefman'],
  ])('splits %s as the site splits a name', (name, givenName, familyNamePrefix, familyName) => {
    expect(splitRefereeName(name)).toEqual({ familyName, familyNamePrefix, givenName })
  })
})

describe('withRefereeName', () => {
  it.each([
    [['Jan', 'van der', 'Proef'], 'Jan van der Proef', 'Jan'],
    [[null, 'van', 'Proef'], 'Van Proef', null],
    [['jan', null, 'Proef'], 'Jan Proef', 'Jan'],
    [[null, null, null], null, null],
  ])('makes a name of %j', ([given, refereeFamilyNamePrefix, familyName], referee, shownGiven) => {
    const row = {
      id: 1,
      refereeCountry: 'AT',
      refereeFamilyName: familyName ?? null,
      refereeFamilyNamePrefix: refereeFamilyNamePrefix ?? null,
      refereeGivenName: given ?? null,
    }

    expect(withRefereeName(row)).toEqual({
      id: 1,
      referee,
      refereeCountry: 'AT',
      refereeFamilyName: familyName,
      refereeGivenName: shownGiven,
    })
  })
})

describe('linkMatchToReferee', () => {
  it('makes a referee with the country of the brackets, once for both spellings', async () => {
    const first = await addMatch('Proef Persoon (Sch)')
    const second = await addMatch('Proef Persoon')

    await linkMatchToReferee(database.db, first)
    await linkMatchToReferee(database.db, second)

    expect(await everyReferee()).toHaveLength(1)
    expect(await refereeOf(second)).toMatchObject({ country: 'GB-SCT', familyName: 'Persoon', givenName: 'Proef' })
  })

  it('gives a referee from the list in the code his country', async () => {
    const id = await addMatch('Willie Collum')

    await linkMatchToReferee(database.db, id)

    expect(await refereeOf(id)).toMatchObject({ country: 'GB-SCT' })
  })

  it('does not set the country again, so a correction stays', async () => {
    const id = await addMatch('Proef Persoon (Sch)')

    await linkMatchToReferee(database.db, id)
    await database.db.update(referees).set({ country: 'IE' })
    await linkMatchToReferee(database.db, id)

    expect(await refereeOf(id)).toMatchObject({ country: 'IE' })
  })

  it.each([
    ['Jol', 'Dick Jol'],
    ['Koopman', 'Rien Koopman'],
    ['Temmink', 'René Temmink'],
    ['Wiedemeijer', 'Reinold Wiedemeijer'],
    ['Ronald Wiedemeijer', 'Reinold Wiedemeijer'],
  ])('joins %s with %s', async (short, full) => {
    const first = await addMatch(short)
    const second = await addMatch(full)

    await linkMatchToReferee(database.db, first)
    await linkMatchToReferee(database.db, second)

    expect(await everyReferee()).toHaveLength(1)
    expect((await refereeOf(first))?.familyName).toBe(full.split(' ')[1])
  })

  it('joins no other names by itself', async () => {
    for (const name of ['Van Dongen', 'Bas van Dongen', 'Peter van Dongen']) {
      await linkMatchToReferee(database.db, await addMatch(name))
    }

    expect(await everyReferee()).toHaveLength(3)
  })

  it('puts the substitute in an empty note, and links the first man', async () => {
    const id = await addMatch("Jan Voorbeeld (37' Piet Maquette)")

    await linkMatchToReferee(database.db, id)

    expect(await refereeOf(id)).toMatchObject({ familyName: 'Voorbeeld' })
    expect((await matchRow(id)).note).toBe('In minuut 37 verving Piet Maquette de scheidsrechter.')
  })

  it('leaves a note that is there, and a note someone emptied', async () => {
    const full = await addMatch("Jan Voorbeeld (37' Piet Maquette)", { note: 'Gestaakt en hervat.' })
    const emptied = await addMatch("Jan Voorbeeld (37' Piet Maquette)")

    await linkMatchToReferee(database.db, full)
    await linkMatchToReferee(database.db, emptied, { referee: "Jan Voorbeeld (37' Piet Maquette)" })

    expect((await matchRow(full)).note).toBe('Gestaakt en hervat.')
    expect((await matchRow(emptied)).note).toBeNull()
  })

  it.each(['constructor', '__proto__'])('reads %s as a name like any other', async (name) => {
    const id = await addMatch(name)

    await linkMatchToReferee(database.db, id)

    expect(await refereeOf(id)).toMatchObject({ country: null, familyName: name })
  })

  it('empties the link when the text is gone', async () => {
    const id = await addMatch('Jan Voorbeeld')

    await linkMatchToReferee(database.db, id)
    await database.db.update(matches).set({ referee: null }).where(eq(matches.id, id))

    expect(await linkMatchToReferee(database.db, id)).toBeNull()
    expect(await refereeOf(id)).toBeNull()
  })
})

describe('the pages of a match', () => {
  it('give the name of the referee, not the text of the source', async () => {
    const coming = await addMatch('Proef Persoon (Oos)', { goalsAgainst: null, goalsFor: null, status: 'scheduled' })
    const played = await addMatch('Proef Persoon (Sch)')

    await database.db.insert(matchReports).values({ matchId: played, status: 'klaar' })
    await linkMatchesToReferees(database.db)

    const [preview] = await listScheduledMatches(database.db, '2001/02')
    const [report] = await listReportedMatches(database.db, '2001/02')

    expect(preview?.match).toMatchObject({ id: coming, referee: 'Proef Persoon' })
    expect(report?.match).toMatchObject({ id: played, referee: 'Proef Persoon' })
  })
})

describe('the step after the migrations', () => {
  it('links every match with a text, and changes nothing when it runs again', async () => {
    const without = await addMatch('Proef Persoon', { matchDate: '1999-09-01' })
    const withCountry = await addMatch('Proef Persoon (Oos)')
    const none = await addMatch(null)

    await migrateReferees(database.db)

    const spellings = await database.db.select().from(refereeSpellings)
    const before = [await everyReferee(), spellings]

    // The country comes from the text that has one, though that match is later.
    expect(await refereeOf(without)).toMatchObject({ country: 'AT' })
    expect((await refereeOf(withCountry))?.id).toBe((await refereeOf(without))?.id)
    expect(await refereeOf(none)).toBeNull()
    expect(await linkMatchesToReferees(database.db)).toBe(0)
    expect([await everyReferee(), await database.db.select().from(refereeSpellings)]).toEqual(before)
  })

  it('names the referee with his accents', async () => {
    await addMatch('Bjorn Proef', { matchDate: '1999-09-01' })
    await addMatch('Björn Proef')

    await linkMatchesToReferees(database.db)

    expect(await everyReferee()).toMatchObject([{ givenName: 'Björn' }])
  })
})

describe('a write that changes the text', () => {
  it('links the match again when a change of Wikipedia is taken over', async () => {
    const id = await addMatch('Jan Voorbeeld')

    await linkMatchToReferee(database.db, id)

    const before = await matchRow(id)
    const { clubId, competition, goalsAgainst, goalsFor, home, matchDate, opponent, round: name, season } = before

    await updateMatch(
      database.db,
      before,
      {
        clubId,
        goals: [],
        match: {
          competition,
          goalsAgainst,
          goalsFor,
          home,
          matchDate,
          opponent,
          referee: 'Piet Maquette',
          round: name,
          season,
          status: 'played',
        },
      } as unknown as Parameters<typeof updateMatch>[2],
      false,
      new Date(),
    )

    expect(await refereeOf(id)).toMatchObject({ familyName: 'Maquette' })
  })

  it('links the match again when the entry of the editors is removed', async () => {
    const id = await addMatch('Jan Voorbeeld')

    await linkMatchToReferee(database.db, id)
    await database.db.insert(adminUsers).values({ email: 'beheer@example.test', firstName: 'Proef', role: 'owner' })

    const [user] = await database.db.select().from(adminUsers)
    const before = await matchRow(id)

    await database.db.insert(matchEdits).values({
      beforeGoals: '[]',
      beforeMatch: JSON.stringify({ ...before, kickoffAt: null, resultSetAt: null }),
      editedAt: new Date(),
      editedBy: user!.id,
      factsEdited: true,
      matchId: id,
    })
    await database.db.update(matches).set({ referee: 'Piet Maquette' }).where(eq(matches.id, id))
    await linkMatchToReferee(database.db, id)

    const [edit] = await database.db.select().from(matchEdits)

    await removeEntry(database.db, edit!)

    expect(await refereeOf(id)).toMatchObject({ familyName: 'Voorbeeld' })
  })
})
