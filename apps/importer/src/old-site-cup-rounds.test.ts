import type { TestDatabase } from '@fansite/db/test-database'

import { matches } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { readFile } from 'node:fs/promises'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import type { OldSiteMatch } from './old-site-file.ts'

import { importOldSiteClubs, oldSiteClubIds } from './old-site-clubs.ts'
import { cupRoundOf, oldSiteCupRoundNames, oldSiteCupRounds } from './old-site-cup-rounds.ts'
import { oldSiteDateCorrections } from './old-site-date-corrections.ts'
import { readOldSiteData } from './old-site-file.ts'
import { deriveOldSiteMatches, importOldSiteMatches, oldSiteCompetitions, oldSiteSeason } from './old-site-matches.ts'

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  // Undefined when the server wasn't there, which beforeAll has already reported.
  await database?.drop()
})

const isCup = (match: OldSiteMatch) => oldSiteCompetitions[match.competition] === 'KNVB Beker'

/** The line of the list for a cup match of the files, as its code, season and date say. */
const lineOf = (match: OldSiteMatch) =>
  cupRoundOf({
    clubCode: match.code.split('.')[0] ?? '',
    date: match.dateTime.slice(0, 10),
    home: match.code.endsWith('thuis'),
    season: oldSiteSeason(match.season),
  })

describe('the list of the rounds of the old cup matches', () => {
  it('has a line for each cup match of the files, once, and no line that fits another match', async () => {
    const { matches: all } = await readOldSiteData()
    const cup = all.filter(isCup)

    expect(oldSiteCupRounds).toHaveLength(58)
    expect(cup).toHaveLength(58)

    for (const match of cup) {
      const fitting = oldSiteCupRounds.filter(
        (line) =>
          line.season === oldSiteSeason(match.season) &&
          line.clubCode === match.code.split('.')[0] &&
          line.home === match.code.endsWith('thuis') &&
          line.date === match.dateTime.slice(0, 10),
      )

      expect(fitting, `${match.season} ${match.code} ${match.dateTime}`).toHaveLength(1)
      expect(lineOf(match)).toBe(fitting[0])
    }
    // Each line fits exactly one match: 58 matches with one line each, and 58 lines.
    expect(new Set(cup.map(lineOf)).size).toBe(58)
  })

  it('has only the names that are allowed, and no season has the same round twice', () => {
    for (const line of oldSiteCupRounds) {
      expect(oldSiteCupRoundNames).toContain(line.round)
    }

    const keys = oldSiteCupRounds.map((line) => `${line.season}|${line.round}`)

    expect(new Set(keys).size).toBe(keys.length)
  })

  it('numbers the group matches of a season from 1 without a gap, in the order of their date', () => {
    const seasons = new Map<string, typeof oldSiteCupRounds>()

    for (const line of oldSiteCupRounds.filter((candidate) => candidate.round.startsWith('Groepsfase'))) {
      seasons.set(line.season, [...(seasons.get(line.season) ?? []), line])
    }

    // 1994/95 to 1997/98, three matches of ours each.
    expect([...seasons.keys()]).toEqual(['1994/95', '1995/96', '1996/97', '1997/98'])

    for (const [season, lines] of seasons) {
      const byDate = lines.toSorted((a, b) => a.date.localeCompare(b.date))

      expect(
        byDate.map((line) => line.round),
        season,
      ).toEqual(['Groepsfase, wedstrijd 1', 'Groepsfase, wedstrijd 2', 'Groepsfase, wedstrijd 3'])
    }
  })

  it('ends the cup of 1997/98 in a Verliezersfinale, the match against FC Twente', () => {
    const last = oldSiteCupRounds
      .filter((line) => line.season === '1997/98')
      .toSorted((a, b) => a.date.localeCompare(b.date))
      .at(-1)

    expect(last).toMatchObject({ clubCode: 'fctwente', date: '1998-05-14', round: 'Verliezersfinale' })
  })

  it('has a date correction of the list for each date the files have from Wikipedia', async () => {
    const { matches: all } = await readOldSiteData()

    for (const line of oldSiteDateCorrections.filter((candidate) => candidate.competition === 'KNVB Beker')) {
      const found = all.filter(
        (match) =>
          isCup(match) &&
          oldSiteSeason(match.season) === line.season &&
          match.code.startsWith(`${line.clubCode}.`) &&
          match.dateTime.startsWith(line.to),
      )

      expect(found, `${line.season} ${line.clubCode}`).toHaveLength(1)
      expect(line.source).toBe('Nederlandse Wikipedia')
    }
    expect(oldSiteDateCorrections.filter((candidate) => candidate.competition === 'KNVB Beker')).toHaveLength(7)
  })
})

describe('the rows the step derives from the cup matches', () => {
  it('names each cup match by its round, and gives every other competition its number', async () => {
    const { matches: all } = await readOldSiteData()
    const derived = deriveOldSiteMatches(all)
    const cup = derived.filter((one) => one.values?.competition === 'KNVB Beker')

    expect(cup).toHaveLength(58)
    expect(cup.some((one) => /^Wedstrijd \d/u.test(one.values?.round ?? ''))).toBe(false)
    expect(cup.map((one) => one.values?.round)).not.toContain(undefined)
    // The key (season, competition, round) is unique over all the matches of the files.
    const keys = derived.map((one) => `${one.values?.season}|${one.values?.competition}|${one.values?.round}`)

    expect(new Set(keys).size).toBe(keys.length)
    // The other competitions keep their number.
    const europe = derived.filter(
      (one) => one.values !== null && ['Europacup II', 'Intertoto Cup', 'UEFA Cup'].includes(one.values.competition),
    )

    expect(europe.length).toBeGreaterThan(0)
    expect(europe.every((one) => /^Wedstrijd \d+$/u.test(one.values?.round ?? ''))).toBe(true)
  })

  it('reads the finals, the group matches and the Verliezersfinale as Wikipedia has them', async () => {
    const { matches: all } = await readOldSiteData()
    const rows = deriveOldSiteMatches(all)
      .filter((one) => one.values?.competition === 'KNVB Beker')
      .map((one) => one.values!)
    const find = (season: string, round: string) => rows.find((row) => row.season === season && row.round === round)

    expect(find('1992/93', 'Finale')).toMatchObject({ matchDate: '1993-05-20' })
    expect(find('1996/97', 'Finale')).toMatchObject({ matchDate: '1997-05-08' })
    expect(find('1997/98', 'Verliezersfinale')).toMatchObject({ goalsAgainst: 1, goalsFor: 3, matchDate: '1998-05-14' })
    // The date of Wikipedia puts Sneek last in the group stage of 1996/97.
    expect(find('1996/97', 'Groepsfase, wedstrijd 3')).toMatchObject({ matchDate: '1996-09-18' })
    expect(find('1997/98', 'Groepsfase, wedstrijd 2')).toMatchObject({ matchDate: '1997-08-16' })
  })

  it('has the match against GVVV at home, won 7-1', async () => {
    const { matches: all } = await readOldSiteData()
    const gvvv = deriveOldSiteMatches(all).find((one) => one.match.code === 'gvvv.bekeruit')

    expect(gvvv?.values).toMatchObject({
      goalsAgainst: 1,
      goalsFor: 7,
      halfTimeAgainst: 0,
      halfTimeFor: 1,
      home: true,
      matchDate: '1992-09-29',
      round: 'Tweede ronde',
    })
  })

  it('has the match against Emmen at home, won 2-1, and the match at NEC away, won 3-1', async () => {
    const { matches: all } = await readOldSiteData()
    const rows = deriveOldSiteMatches(all)
    const emmen = rows.find((one) => one.match.code === 'emmen.bekeruit' && one.match.season === '9596')
    const nec = rows.find((one) => one.match.code === 'nec.bekerthuis' && one.match.season === '9798')

    // The match of the file is left as it is: the other steps find it by its own code.
    expect(emmen?.match.code).toBe('emmen.bekeruit')
    expect(emmen?.values).toMatchObject({
      goalsAgainst: 1,
      goalsFor: 2,
      halfTimeAgainst: 1,
      halfTimeFor: 1,
      home: true,
      round: 'Groepsfase, wedstrijd 1',
    })
    expect(nec?.values).toMatchObject({
      goalsAgainst: 1,
      goalsFor: 3,
      halfTimeAgainst: 1,
      halfTimeFor: 1,
      home: false,
      round: 'Achtste finale',
    })
  })
})

/** The folder of the migrations of the database. */
const migrationFile = new URL('../../../packages/db/drizzle/0122_set_old_cup_round_names.sql', import.meta.url)

describe('the import of the old fansite after the migration of the rounds', () => {
  it('finds the rows the migration named, keeps each one, and a second run changes nothing', async () => {
    for (const table of ['match_edits', 'match_statistics', 'matches', 'clubs']) {
      await database.pool.query(`DELETE FROM ${table}`)
    }

    const data = await readOldSiteData()

    await importOldSiteClubs(database.db, data.clubs)

    const ids = await oldSiteClubIds(database.db, data.clubs)

    await importOldSiteMatches(database.db, data.matches, data.clubs, ids)

    const cup = () =>
      database.db.select().from(matches).where(eq(matches.competition, 'KNVB Beker')).orderBy(asc(matches.id))
    const wanted = await cup()

    // The database as acceptance had it: the rounds `Wedstrijd N` in the order of the dates of
    // the files before Wikipedia corrected them, those dates, and the three sides and two
    // scores that were wrong.
    const stored = new Map(
      wanted.map((row) => {
        const line = oldSiteDateCorrections.find(
          (correction) =>
            correction.season === row.season &&
            correction.to === row.matchDate &&
            correction.competition === 'KNVB Beker',
        )

        return [row.id, line?.from ?? row.matchDate]
      }),
    )
    const bySeason = new Map<string, number[]>()

    for (const row of wanted) {
      bySeason.set(row.season, [...(bySeason.get(row.season) ?? []), row.id])
    }
    for (const ids of bySeason.values()) {
      ids.sort((a, b) => (stored.get(a) ?? '').localeCompare(stored.get(b) ?? ''))
      for (const [index, id] of ids.entries()) {
        await database.db
          .update(matches)
          .set({ matchDate: stored.get(id) ?? '', round: `Wedstrijd ${index + 1}` })
          .where(eq(matches.id, id))
      }
    }
    const wrong = (opponent: string, season: string) =>
      wanted.find((row) => row.opponent === opponent && row.season === season)?.id ?? 0

    await database.db
      .update(matches)
      .set({ goalsAgainst: 2, goalsFor: 1, home: false })
      .where(eq(matches.id, wrong('Emmen', '1995/96')))
    await database.db
      .update(matches)
      .set({ home: true })
      .where(eq(matches.id, wrong('NEC', '1997/98')))
    // Only the side: the score of GVVV was already ours 7, theirs 1.
    await database.db
      .update(matches)
      .set({ home: false })
      .where(eq(matches.id, wrong('GVVV', '1992/93')))

    const beforeMigration = await cup()

    expect(beforeMigration.every((row) => /^Wedstrijd \d$/u.test(row.round))).toBe(true)

    await database.pool.query(await readFile(migrationFile, 'utf8'))

    const migrated = await cup()

    expect(migrated).toHaveLength(58)
    expect(migrated.some((row) => row.round.startsWith('Wedstrijd'))).toBe(false)
    expect(new Set(migrated.map((row) => `${row.season}|${row.round}`)).size).toBe(58)
    // The migration names the rounds and nothing else.
    expect(migrated.map((row) => ({ ...row, round: '' }))).toEqual(
      beforeMigration.map((row) => ({ ...row, round: '' })),
    )

    const first = await importOldSiteMatches(database.db, data.matches, data.clubs, ids)
    const imported = await cup()
    const second = await importOldSiteMatches(database.db, data.matches, data.clubs, ids)

    // No match is added or lost: each row keeps its id, and ends as the first import made it.
    // Ten rows change: the seven dates, the side and the score of Emmen and NEC, and the side
    // of GVVV.
    expect(first.changed).toBe(10)
    expect(first.created).toBe(0)
    expect(first.skipped).toBe(0)
    expect(imported).toEqual(wanted)
    expect(second).toMatchObject({ changed: 0, created: 0, skipped: 0 })
    expect(await cup()).toEqual(wanted)
    expect(wanted.find((row) => row.opponent === 'GVVV' && row.season === '1992/93')).toMatchObject({
      goalsAgainst: 1,
      goalsFor: 7,
      home: true,
    })
    expect(wanted.find((row) => row.opponent === 'Emmen' && row.season === '1995/96')).toMatchObject({
      goalsAgainst: 1,
      goalsFor: 2,
      home: true,
    })
    expect(wanted.find((row) => row.opponent === 'NEC' && row.season === '1997/98')).toMatchObject({
      goalsAgainst: 1,
      goalsFor: 3,
      home: false,
    })
  })
})
