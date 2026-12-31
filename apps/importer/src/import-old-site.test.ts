import type { TestDatabase } from '@fansite/db/test-database'

import { lockNameFor, withLock } from '@fansite/db/lock'
import { saveScorerChoice } from '@fansite/db/opponent-choices'
import {
  clubNames,
  clubs,
  matchAppearances,
  matchCoachRatings,
  matches,
  matchGoals,
  matchPlayerRatings,
  matchPredictionCounts,
  matchRecords,
  matchReports,
  matchStatistics,
  oldSeasonRatings,
  persons,
  players,
  staff,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { execFile } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import type { CrossTableSeason, FetchedCrossTable } from './old-site-cross-tables.ts'
import type { OldSiteStep } from './old-site-step.ts'

import {
  defaultOldSiteFolder,
  formatStepReport,
  oldSiteSteps,
  runOldSiteImport,
  runOldSiteReport,
} from './import-old-site.ts'
import { oldSiteClubIds } from './old-site-clubs.ts'
import { oldSiteDataFolder, readOldSiteData } from './old-site-file.ts'
import { madeUpMatch, madeUpPlayers } from './test-centenary-book.ts'

let database: TestDatabase
let folder: string

/** A small set of files: three clubs, two of them in the database under another spelling. */
const small = {
  clubs: {
    clubs: [
      { code: 'cambuurleeuwarden', country: 'NL', name: 'Cambuur Lwd.' },
      { code: 'fcbasel', country: 'CH', name: 'FC Basel' },
      { code: 'nec', country: 'NL', name: 'NEC' },
    ],
    version: 3,
  },
  players: { players: [], version: 3 },
}

beforeAll(async () => {
  database = await createTestDatabase()
  folder = mkdtempSync(path.join(tmpdir(), 'fansite-old-site-'))
  writeFileSync(path.join(folder, 'clubs.json'), JSON.stringify(small.clubs))
  writeFileSync(path.join(folder, 'players.json'), JSON.stringify(small.players))
})

afterAll(async () => {
  rmSync(folder, { force: true, recursive: true })
  // Undefined when the server wasn't there, which beforeAll has already reported.
  await database?.drop()
})

beforeEach(async () => {
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM players')
  await database.pool.query('DELETE FROM clubs')
  await database.db.insert(clubs).values([
    { name: 'N.E.C.', slug: 'nec', wikipediaPage: 'N.E.C.' },
    { name: 'SC Cambuur', slug: 'sc-cambuur', wikipediaPage: 'SC Cambuur' },
  ])
})

/** No test asks Wikipedia: every title is without an article. */
const noTitles = async () => ({ kind: 'missing' }) as const

/** Nor does a test ask Wikipedia for a cross table: no page can be read. */
const noCrossTables = async (seasons: readonly CrossTableSeason[]): Promise<FetchedCrossTable[]> =>
  seasons.map((season) => ({ ...season, kind: 'none', reason: 'test' }))

/** Runs the command against the small files and collects what it prints. */
async function run(options: Parameters<typeof runOldSiteImport>[1] = {}) {
  const lines: string[] = []
  const code = await runOldSiteImport(database.url, {
    crossTables: noCrossTables,
    env: {},
    folder,
    titles: noTitles,
    write: (line) => lines.push(line),
    ...options,
  })

  return { code, text: lines.join('\n') }
}

const chosenMatch = {
  competition: 'Eredivisie',
  goalsAgainst: 1,
  goalsFor: 0,
  home: true,
  kickoffAt: new Date('2001-09-01T18:00:00Z'),
  matchDate: '2001-09-01',
  opponent: 'NEC',
  round: '1',
  season: '2001/02',
  status: 'played',
} as const

const clubCount = async () => (await database.db.select().from(clubs)).length

describe('the command', () => {
  // The files of these tests have no matches, so the lines of the list of corrections of
  // substitutions (#1915) do not fit, and the step says so.
  const unfitCorrections = [
    "  the correction 'thomas.holm' on for 'dennis.denooijer' does not fit: 0001 nec.uit is not a match with a line-up in the files",
    "  the correction 'thomas.holm' on for 'jeffrey.talan' does not fit: 0102 rodajc.uit is not a match with a line-up in the files",
  ]

  it('runs the step clubs and writes a line for it', async () => {
    const { code, text } = await run()

    expect(code).toBe(0)
    expect(text.split('\n')).toEqual([
      'Old site, step clubs: 1 new, 1 updated, 1 unchanged, 0 skipped',
      "  club 'SC Cambuur' is old fansite club 'Cambuur Lwd.' (cambuurleeuwarden), name added",
      "  new club 'FC Basel' for old fansite club 'FC Basel' (fcbasel)",
      'Old site, step schrijfwijzen: 0 new, 0 updated, 0 unchanged, 0 skipped',
      'Old site, step matches: 0 new, 0 updated, 0 unchanged, 0 skipped',
      'Old site, step spelers: 0 new, 0 updated, 0 unchanged, 0 skipped',
      'Old site, step doelpunten: 0 new, 0 updated, 0 unchanged, 0 skipped',
      '  0 matches get goals, 0 add up without goals, 0 have a score and no goals, 0 have part of the goals',
      'Old site, step uitslagenlijst: 0 new, 0 updated, 0 unchanged, 0 skipped',
      'Old site, step opstellingen: 0 new, 0 updated, 0 unchanged, 0 skipped',
      '  0 records: 0 klaar, 0 bezig',
      ...unfitCorrections,
      'Old site, step personen: 0 new, 0 updated, 0 unchanged, 0 skipped',
      '  0 of 0 players without a person linked, 0 new persons, 0 left alone',
      'Old site, step doelpunten tegen ons: 0 new, 0 updated, 0 unchanged, 0 skipped',
      '  0 goals against us linked to a person (0 names), 0 links taken away, 0 unchanged',
      'Old site, step linie en land: 0 new, 0 updated, 0 unchanged, 0 skipped',
      '  0 lines and 0 countries filled in from the old fansite',
      '  persons without a line: 0, without a country: 0',
      'Old site, step cijfers: 0 new, 0 updated, 0 unchanged, 0 skipped',
      'Old site, step trainercijfers: 0 new, 0 updated, 0 unchanged, 0 skipped',
      'Old site, step voorspellingen: 0 new, 0 updated, 0 unchanged, 0 skipped',
      'Old site, step fantest: 0 new, 0 updated, 0 unchanged, 0 skipped',
      'Old site, step seizoencijfers: 0 new, 0 updated, 0 unchanged, 0 skipped',
      'Old site, step reports: 0 new, 0 updated, 0 unchanged, 0 skipped',
      'Old site, step jubileumboek: 0 new, 0 updated, 0 unchanged, 0 skipped',
      '  CENTENARY_BOOK_FOLDER is not set, so nothing to do',
      'Old site, step selecties: 0 new, 0 updated, 0 unchanged, 0 skipped',
      'Old site: 18 of 18 steps done.',
    ])
  })

  it('changes nothing in a second run', async () => {
    await run()

    const before = { clubs: await database.db.select().from(clubs), names: await database.db.select().from(clubNames) }
    const { code, text } = await run()

    expect(code).toBe(0)
    expect(text).toBe(
      [
        'Old site, step clubs: 0 new, 0 updated, 3 unchanged, 0 skipped',
        'Old site, step schrijfwijzen: 0 new, 0 updated, 0 unchanged, 0 skipped',
        'Old site, step matches: 0 new, 0 updated, 0 unchanged, 0 skipped',
        'Old site, step spelers: 0 new, 0 updated, 0 unchanged, 0 skipped',
        'Old site, step doelpunten: 0 new, 0 updated, 0 unchanged, 0 skipped',
        '  0 matches get goals, 0 add up without goals, 0 have a score and no goals, 0 have part of the goals',
        'Old site, step uitslagenlijst: 0 new, 0 updated, 0 unchanged, 0 skipped',
        'Old site, step opstellingen: 0 new, 0 updated, 0 unchanged, 0 skipped',
        '  0 records: 0 klaar, 0 bezig',
        ...unfitCorrections,
        'Old site, step personen: 0 new, 0 updated, 0 unchanged, 0 skipped',
        '  0 of 0 players without a person linked, 0 new persons, 0 left alone',
        'Old site, step doelpunten tegen ons: 0 new, 0 updated, 0 unchanged, 0 skipped',
        '  0 goals against us linked to a person (0 names), 0 links taken away, 0 unchanged',
        'Old site, step linie en land: 0 new, 0 updated, 0 unchanged, 0 skipped',
        '  0 lines and 0 countries filled in from the old fansite',
        '  persons without a line: 0, without a country: 0',
        'Old site, step cijfers: 0 new, 0 updated, 0 unchanged, 0 skipped',
        'Old site, step trainercijfers: 0 new, 0 updated, 0 unchanged, 0 skipped',
        'Old site, step voorspellingen: 0 new, 0 updated, 0 unchanged, 0 skipped',
        'Old site, step fantest: 0 new, 0 updated, 0 unchanged, 0 skipped',
        'Old site, step seizoencijfers: 0 new, 0 updated, 0 unchanged, 0 skipped',
        'Old site, step reports: 0 new, 0 updated, 0 unchanged, 0 skipped',
        'Old site, step jubileumboek: 0 new, 0 updated, 0 unchanged, 0 skipped',
        '  CENTENARY_BOOK_FOLDER is not set, so nothing to do',
        'Old site, step selecties: 0 new, 0 updated, 0 unchanged, 0 skipped',
        'Old site: 18 of 18 steps done.',
      ].join('\n'),
    )
    expect({
      clubs: await database.db.select().from(clubs),
      names: await database.db.select().from(clubNames),
    }).toEqual(before)
  })

  it('runs the steps in their order, one after the other, and writes a line for each', async () => {
    const order: string[] = []
    const step = (name: string): OldSiteStep => ({
      name,
      run: async () => {
        order.push(name)

        return { changed: 0, created: 1, lines: [`did ${name}`], skipped: 0, unchanged: 2 }
      },
    })

    const { code, text } = await run({ steps: [step('clubs'), step('matches'), step('goals')] })

    expect(code).toBe(0)
    expect(order).toEqual(['clubs', 'matches', 'goals'])
    expect(text.split('\n')).toEqual([
      'Old site, step clubs: 1 new, 0 updated, 2 unchanged, 0 skipped',
      '  did clubs',
      'Old site, step matches: 1 new, 0 updated, 2 unchanged, 0 skipped',
      '  did matches',
      'Old site, step goals: 1 new, 0 updated, 2 unchanged, 0 skipped',
      '  did goals',
      'Old site: 3 of 3 steps done.',
    ])
  })

  it('puts the choices of the editors back on what a step wrote (#2392)', async () => {
    const [club] = await database.db.select({ id: clubs.id }).from(clubs).limit(1)
    const [match] = await database.db
      .insert(matches)
      .values({ ...chosenMatch, clubId: club!.id })
      .$returningId()
    const [person] = await database.db.insert(persons).values({ name: 'Jan Janssen' }).$returningId()

    await saveScorerChoice(database.db, { matchId: match!.id, name: 'Janssen', personId: person!.id, userId: null })

    const rewrite: OldSiteStep = {
      name: 'goals',
      run: async (db) => {
        await db.insert(matchGoals).values({ matchId: match!.id, ours: false, sourceName: 'Janssen' })

        return { changed: 0, created: 1, lines: [], skipped: 0, unchanged: 0 }
      },
    }

    expect((await run({ steps: [rewrite] })).code).toBe(0)
    expect((await database.db.select().from(matchGoals))[0]?.personId).toBe(person!.id)
  })

  it('has the steps clubs, schrijfwijzen, matches, spelers, doelpunten, uitslagenlijst, opstellingen, personen, doelpunten tegen ons, linie en land, cijfers, trainercijfers, voorspellingen, fantest, seizoencijfers, reports, jubileumboek and selecties, in that order', () => {
    expect(oldSiteSteps.map((step) => step.name)).toEqual([
      'clubs',
      'schrijfwijzen',
      'matches',
      'spelers',
      'doelpunten',
      'uitslagenlijst',
      'opstellingen',
      'personen',
      'doelpunten tegen ons',
      'linie en land',
      'cijfers',
      'trainercijfers',
      'voorspellingen',
      'fantest',
      'seizoencijfers',
      'reports',
      'jubileumboek',
      'selecties',
    ])
  })

  it('shows what it would do with --dry-run, and writes nothing', async () => {
    const before = await clubCount()
    const { code, text } = await run({ dryRun: true })

    expect(code).toBe(0)
    expect(text).toContain('Old site, step clubs: 1 new, 1 updated, 1 unchanged, 0 skipped')
    expect(text).toContain('Dry run, nothing is written. Old site: 18 of 18 steps done.')
    expect(await clubCount()).toBe(before)
    expect(await database.db.select().from(clubNames)).toEqual([])
  })

  it('lets a later step in a dry run see what the steps before it would write', async () => {
    let seen = 0
    const second: OldSiteStep = {
      name: 'second',
      run: async (db, data) => {
        seen = (await oldSiteClubIds(db, data.clubs)).size

        return { changed: 0, created: 0, lines: [], skipped: 0, unchanged: 0 }
      },
    }
    const clubStep = oldSiteSteps[0]!

    await run({ dryRun: true, steps: [clubStep, second] })

    expect(seen).toBe(3)
    expect(await oldSiteClubIds(database.db, small.clubs.clubs)).toHaveProperty('size', 2)
  })

  it('refuses a file that does not fit, before it writes anything', async () => {
    const bad = mkdtempSync(path.join(tmpdir(), 'fansite-old-site-bad-'))

    try {
      writeFileSync(
        path.join(bad, 'clubs.json'),
        JSON.stringify({ clubs: [{ code: 'x', country: 'NL', email: 'a@b.nl', name: 'X' }], version: 3 }),
      )
      writeFileSync(path.join(bad, 'players.json'), JSON.stringify(small.players))

      const before = await clubCount()
      const { code, text } = await run({ folder: bad })

      expect(code).toBe(1)
      expect(text).toContain("The files of the old fansite can't be used, so nothing was written.")
      expect(text).toContain('clubs.json does not match the format')
      expect(await clubCount()).toBe(before)
    } finally {
      rmSync(bad, { force: true, recursive: true })
    }
  })

  it('refuses a folder without the files', async () => {
    const empty = mkdtempSync(path.join(tmpdir(), 'fansite-old-site-empty-'))

    try {
      const { code, text } = await run({ folder: empty })

      expect(code).toBe(1)
      expect(text).toContain('needs one clubs file and one players file')
    } finally {
      rmSync(empty, { force: true, recursive: true })
    }
  })

  it('does nothing while an import holds the lock, and says so', async () => {
    const before = await clubCount()
    const held = await withLock(database.pool, lockNameFor(database.url, 'import'), 0, () => run())

    expect(held.ran && held.result).toMatchObject({ code: 1 })
    expect(held.ran && held.result.text).toContain('An import is still running on this database')
    expect(await clubCount()).toBe(before)
  })

  it('stops at a step that fails, leaves nothing of that step behind and keeps the steps before it', async () => {
    const ran: string[] = []
    const first: OldSiteStep = {
      name: 'first',
      run: async (db) => {
        ran.push('first')
        await db.insert(clubs).values({ name: 'Eerste FC', slug: 'eerste-fc' })

        return { changed: 0, created: 1, lines: [], skipped: 0, unchanged: 0 }
      },
    }
    const broken: OldSiteStep = {
      name: 'broken',
      run: async (db) => {
        ran.push('broken')
        await db.insert(clubs).values({ name: 'Half FC', slug: 'half-fc' })
        throw new Error('the file has a match with no club')
      },
    }
    const never: OldSiteStep = {
      name: 'never',
      run: async () => {
        ran.push('never')

        return { changed: 0, created: 0, lines: [], skipped: 0, unchanged: 0 }
      },
    }
    const { code, text } = await run({ steps: [first, broken, never] })

    expect(code).toBe(1)
    expect(ran).toEqual(['first', 'broken'])
    expect(text).toContain(
      'Old site, step broken: not done, nothing was changed by it. the file has a match with no club',
    )
    expect(text).toContain('Old site: stopped.')
    expect((await database.db.select().from(clubs)).map((row) => row.name)).toContain('Eerste FC')
    expect((await database.db.select().from(clubs)).map((row) => row.name)).not.toContain('Half FC')
  })

  it('shows a failure in a dry run too, and still writes nothing', async () => {
    const broken: OldSiteStep = {
      name: 'broken',
      run: async () => {
        throw new Error('no good')
      },
    }
    const before = await clubCount()
    const { code, text } = await run({ dryRun: true, steps: [oldSiteSteps[0]!, broken] })

    expect(code).toBe(1)
    expect(text).toContain('Old site, step broken: not done')
    expect(await clubCount()).toBe(before)
  })
})

const rowCounts = async () => ({
  appearances: (await database.db.select().from(matchAppearances)).length,
  clubs: await clubCount(),
  goals: (await database.db.select().from(matchGoals)).length,
  matches: (await database.db.select().from(matches)).length,
  records: (await database.db.select().from(matchRecords)).length,
})

describe('the check report command', () => {
  it('writes the report and nothing to the database, and refuses files that do not fit', async () => {
    const before = await rowCounts()
    const chunks: string[] = []
    const code = await runOldSiteReport(database.url, {
      env: {},
      folder,
      today: '2026-11-08',
      write: (text) => chunks.push(text),
    })

    expect(code).toBe(0)
    expect(chunks.join('')).toContain('# Oude wedstrijden: wat ontbreekt of niet klopt')
    expect(chunks.join('')).toContain('| Totaal | 0 | 0 |')
    expect(await rowCounts()).toEqual(before)
    expect(await database.db.select().from(clubNames)).toEqual([])

    const errors: string[] = []
    const spy = vi.spyOn(console, 'error').mockImplementation((line: string) => void errors.push(line))

    try {
      expect(
        await runOldSiteReport(database.url, {
          env: {},
          folder: path.join(folder, 'missing'),
          write: () => {},
        }),
      ).toBe(1)
      expect(errors.join('\n')).toContain("The files of the old fansite can't be used, so there is no report.")
    } finally {
      spy.mockRestore()
    }
  })

  it('asks Wikipedia for nothing when the files have no league match', async () => {
    const asked: string[] = []
    const chunks: string[] = []
    const code = await runOldSiteReport(database.url, {
      env: {},
      fetcher: {
        fetch: async (url) => {
          asked.push(String(url))

          return { kind: 'blocked-by-robots', url: String(url) }
        },
      },
      folder,
      today: '2026-11-10',
      write: (text) => chunks.push(text),
    })

    expect(code).toBe(0)
    expect(asked).toEqual([])
    expect(chunks.join('')).toContain(
      'Geen: de bestanden hebben geen competitiewedstrijden van 1990/91 tot en met 2006/07.',
    )
  })

  it('lays the league matches next to the cross table of the season, and writes nothing', async () => {
    const withMatches = mkdtempSync(path.join(tmpdir(), 'fansite-old-site-league-'))
    const page = readFileSync(new URL('./fixtures/wikipedia-cross-table-1990-91.wiki', import.meta.url))
    const match = {
      attendance: null,
      code: 'nec.thuis',
      competition: 1,
      dateTime: '1990-09-01 19:30:00',
      events: [],
      lineup: [],
      note: null,
      referee: null,
      result: { awayFullTime: 2, awayHalfTime: 0, homeFullTime: 1, homeHalfTime: 0, note: null },
      round: 1,
      season: '9091',
      statistics: { awayCorners: 0, awayFouls: 0, awayOffside: 0, homeCorners: 0, homeFouls: 0, homeOffside: 0 },
    }

    try {
      cpSync(folder, withMatches, { recursive: true })
      writeFileSync(
        path.join(withMatches, 'matches-9091.json'),
        JSON.stringify({ matches: [match], season: '9091', version: 3 }),
      )
      expect((await run({ folder: withMatches })).code).toBe(0)

      const before = await rowCounts()
      const asked: string[] = []
      const chunks: string[] = []
      const code = await runOldSiteReport(database.url, {
        env: {},
        fetcher: {
          fetch: async (url) => {
            asked.push(String(url))

            return {
              body: new Uint8Array(page),
              contentType: 'text/x-wiki',
              etag: null,
              kind: 'fetched',
              lastModified: null,
              url: String(url),
            }
          },
        },
        folder: withMatches,
        pause: 0,
        today: '2026-11-10',
        write: (text) => chunks.push(text),
      })

      expect(code).toBe(0)
      expect(asked).toEqual(['https://nl.wikipedia.org/wiki/Eredivisie_1990/91?action=raw'])
      expect(chunks.join('')).toContain('### 1990/91, Eredivisie')
      // The files have 1-2 at home against NEC, the table has 1-1.
      expect(chunks.join('')).toContain(
        '- Thuis tegen N.E.C., 1 september 1990: de database heeft 1-2, de kruistabel heeft 1-1',
      )
      expect(chunks.join('')).toContain('- Uit tegen N.E.C.: staat in de kruistabel (2-1) en niet in de database')
      expect(await rowCounts()).toEqual(before)
    } finally {
      rmSync(withMatches, { force: true, recursive: true })
    }
  })

  it('does not wait for the lock of the import', async () => {
    const chunks: string[] = []
    const held = await withLock(database.pool, lockNameFor(database.url, 'import'), 0, async () =>
      runOldSiteReport(database.url, {
        env: {},
        folder,
        today: '2026-11-08',
        write: (text) => chunks.push(text),
      }),
    )

    expect(held.ran && held.result).toBe(0)
    expect(chunks.join('')).toContain('# Oude wedstrijden')
  })
})

/** The folders that the tests of the centenary book make, removed when they are done. */
const made: string[] = []

afterAll(() => {
  for (const one of made) {
    rmSync(one, { force: true, recursive: true })
  }
})

describe('the files of the centenary book', () => {
  // Everything in these files is made up: the club, the players and the match.
  const madeUpClub = { code: 'hoofdstad', country: 'NL', name: 'Hoofdstad FC' }
  /** The archive has a home match against the club on 1 September 1990, lost 1-2. */
  const archiveMatch = {
    attendance: null,
    code: 'hoofdstad.thuis',
    competition: 1,
    dateTime: '1990-09-01 19:30:00',
    events: [],
    lineup: [],
    note: null,
    referee: null,
    result: { awayFullTime: 2, awayHalfTime: 0, homeFullTime: 1, homeHalfTime: 0, note: null },
    round: 1,
    season: '9091',
    statistics: { awayCorners: 0, awayFouls: 0, awayOffside: 0, homeCorners: 0, homeFouls: 0, homeOffside: 0 },
  }
  /** The file of the book has the same match as a 0-0, three days later. */
  const bookSeason = { matches: [madeUpMatch()], season: '1990/91', version: 1 }

  /**
   * A copy of the small files with the match of the archive, and a folder of the book with one
   * file.
   */
  async function foldersWith(book: unknown) {
    const archive = mkdtempSync(path.join(tmpdir(), 'fansite-old-site-book-'))
    const bookFolder = mkdtempSync(path.join(tmpdir(), 'fansite-centenary-book-'))

    made.push(archive, bookFolder)
    cpSync(folder, archive, { recursive: true })
    writeFileSync(path.join(archive, 'clubs.json'), JSON.stringify({ clubs: [madeUpClub], version: 3 }))
    writeFileSync(
      path.join(archive, 'matches-9091.json'),
      JSON.stringify({ matches: [archiveMatch], season: '9091', version: 3 }),
    )
    writeFileSync(path.join(bookFolder, '1990-91.json'), typeof book === 'string' ? book : JSON.stringify(book))
    await database.pool.query('DELETE FROM players')
    await database.db
      .insert(players)
      .values(madeUpPlayers.map((name) => ({ searchTerm: name, season: '1990/91', sourceName: name })))

    return { env: { CENTENARY_BOOK_FOLDER: bookFolder }, folder: archive }
  }

  it('takes over the match of the archive, and the steps of the archive leave it alone in a second run', async () => {
    const folders = await foldersWith(bookSeason)
    const first = await run(folders)
    const after = await rowCounts()
    const rows = await database.db.select().from(matches)
    const second = await run(folders)

    expect(first.code).toBe(0)
    expect(first.text).toContain('Old site, step matches: 1 new, 0 updated, 0 unchanged, 0 skipped')
    expect(first.text).toContain('Old site, step jubileumboek: 0 new, 1 updated, 0 unchanged, 0 skipped')
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ dataSource: 'jubileumboek', goalsAgainst: 0, goalsFor: 0, matchDate: '1990-09-04' })
    // The log of the import is public: only counts, unless --book-details asks for more.
    expect(first.text).toContain('  1 dates change')
    expect(first.text).not.toContain('1990-09-04')
    expect(second.code).toBe(0)
    expect(second.text).toContain(
      [
        'Old site, step matches: 0 new, 0 updated, 0 unchanged, 0 skipped',
        '  1 matches of 1990/91 are left as they are: they come from the centenary book',
      ].join('\n'),
    )
    expect(second.text).toContain('Old site, step jubileumboek: 0 new, 0 updated, 1 unchanged, 0 skipped')
    expect(await database.db.select().from(matches)).toEqual(rows)
    expect(await rowCounts()).toEqual(after)
  })

  it('names the matches of the book with bookDetails', async () => {
    const { text } = await run({ ...(await foldersWith(bookSeason)), bookDetails: true })

    expect(text).toContain('1990/91 1990-09-04 Eredivisie Hoofdstad FC: the date changes from 1990-09-01 to 1990-09-04')
  })

  it('stops on an unknown player with a count, and with his name only with bookDetails', async () => {
    const lineup = { ...madeUpMatch().lineup, goalkeeper: 'Onbekende Keeper' }
    const folders = await foldersWith({ ...bookSeason, matches: [madeUpMatch({ lineup })] })
    const quiet = await run(folders)
    const named = await run({ ...folders, bookDetails: true })

    expect(quiet.code).toBe(1)
    expect(quiet.text).toContain('Old site, step jubileumboek: not done, nothing was changed by it. 1 players')
    expect(quiet.text).not.toContain('Onbekende Keeper')
    expect(named.code).toBe(1)
    expect(named.text).toContain('Onbekende Keeper (1990/91, first 1990-09-04 Eredivisie Hoofdstad FC)')
  })

  it('refuses a file of the book that does not add up, before it writes anything', async () => {
    const result = { against: 0, extraTime: false, for: 3, penalties: null }
    const folders = await foldersWith({ ...bookSeason, matches: [madeUpMatch({ result })] })
    const before = await rowCounts()
    const { code, text } = await run(folders)

    expect(code).toBe(1)
    expect(text).toContain('1990-91.json does not add up (1 problems).')
    expect(text).not.toContain('Hoofdstad FC')
    expect(await rowCounts()).toEqual(before)
  })

  it('stops when the folder is not an absolute path', async () => {
    const { code, text } = await run({ env: { CENTENARY_BOOK_FOLDER: 'files' } })

    expect(code).toBe(1)
    expect(text).toContain('CENTENARY_BOOK_FOLDER: must be an absolute path')
  })

  it('refuses a file of the book that does not fit, before it writes anything', async () => {
    const folders = await foldersWith({ ...bookSeason, version: 2 })
    const before = await rowCounts()
    const { code, text } = await run(folders)

    expect(code).toBe(1)
    expect(text).toContain("The files of the centenary book can't be used, so nothing was written.")
    expect(text).toContain('1990-91.json does not match the format of the files of the centenary book')
    expect(await rowCounts()).toEqual(before)
  })

  it('lays the book next to the table on the page of the season in the check report, and writes nothing', async () => {
    const folders = await foldersWith(bookSeason)
    const before = await rowCounts()
    const asked: string[] = []
    const chunks: string[] = []
    const code = await runOldSiteReport(database.url, {
      ...folders,
      fetcher: {
        fetch: async (url) => {
          asked.push(String(url))

          return { kind: 'error', message: 'HTTP 404', reason: 'http-status', status: 404, url: String(url) }
        },
      },
      pause: 0,
      today: '2026-12-04',
      write: (text) => chunks.push(text),
    })

    expect(code).toBe(0)
    expect(asked).toContain('https://nl.wikipedia.org/wiki/Sc_Heerenveen_in_het_seizoen_1990/91?action=raw')
    expect(chunks.join('')).toContain('## Het jubileumboek naast de tabel van Wikipedia')
    expect(chunks.join('')).toContain('### 1990/91')
    expect(chunks.join('')).toContain(
      'De tabel is niet te lezen: de pagina Sc Heerenveen in het seizoen 1990/91 bestaat niet.',
    )
    expect(await rowCounts()).toEqual(before)
  })
})

// The limit of the tests that import all the real files: two run the import more than once,
// and one writes the check report.
const realImportTimeout = 120_000

describe('the files in the repository', () => {
  it(
    'makes a club of every club of the old fansite, finds them all again, and a second run changes nothing',
    async () => {
      const { clubs: oldClubs } = await readOldSiteData(oldSiteDataFolder)
      const first = await run({ folder: oldSiteDataFolder })
      const second = await run({ folder: oldSiteDataFolder })
      const ids = await oldSiteClubIds(database.db, oldClubs)

      expect(oldClubs).toHaveLength(91)
      expect(first.code).toBe(0)
      expect(first.text).toMatch(/^Old site, step clubs: \d+ new, \d+ updated, \d+ unchanged, 0 skipped/u)
      expect(second.text).toContain(`Old site, step clubs: 0 new, 0 updated, ${oldClubs.length} unchanged, 0 skipped`)
      expect(first.text).toContain('Old site, step matches: 671 new, 0 updated, 0 unchanged, 0 skipped')
      expect(second.text).toContain('Old site, step matches: 0 new, 0 updated, 671 unchanged, 0 skipped')
      expect(first.text).toContain('Old site, step spelers: 426 new, 0 updated, 0 unchanged, 0 skipped')
      expect(second.text).toContain('Old site, step spelers: 0 new, 0 updated, 426 unchanged, 0 skipped')
      expect(first.text).toContain('Old site, step doelpunten: 1763 new, 0 updated, 0 unchanged, 67 skipped')
      // The three matches that got goals from the list of results count as unchanged too.
      expect(second.text).toContain('Old site, step doelpunten: 0 new, 0 updated, 1766 unchanged, 67 skipped')
      expect(first.text).toContain('Old site, step uitslagenlijst: 0 new, 6 updated, 0 unchanged, 0 skipped')
      expect(second.text).toContain('Old site, step uitslagenlijst: 0 new, 0 updated, 6 unchanged, 0 skipped')
      expect(first.text).toContain('Old site, step opstellingen: 566 new, 0 updated, 0 unchanged, 0 skipped')
      expect(second.text).toContain('Old site, step opstellingen: 0 new, 0 updated, 566 unchanged, 0 skipped')
      expect(second.text).toContain('Old site: 18 of 18 steps done.')
      expect(ids.size).toBe(oldClubs.length)
      // The two clubs the test started with are among them, so a club is one row, not two.
      expect((await database.db.select().from(clubs)).length).toBeLessThan(oldClubs.length + 2)
      expect(await database.db.select().from(clubs).where(eq(clubs.slug, 'sc-cambuur'))).toHaveLength(1)
    },
    realImportTimeout,
  )

  it(
    'keeps the ratings, predictions, season ratings and written reports of a season the book takes over',
    async () => {
      const season = '2001/02'

      // The head coach of that season, so the step trainercijfers can link his ratings.
      await database.db.insert(staff).values({
        endDate: '2002-06-30',
        endPrecision: 'day',
        name: 'Foppe de Haan',
        role: 'coach',
        startDate: '1992-10-01',
        startPrecision: 'month',
      })
      await run({ folder: oldSiteDataFolder })

      const names = new Map((await database.db.select().from(clubs)).map((row) => [row.id, row.name]))
      const rows = await database.db.select().from(matches).where(eq(matches.season, season))
      // Statistics of one match of the season, as the archive has them.
      await database.db
        .insert(matchStatistics)
        .values({ cornersAgainst: 3, cornersFor: 5, matchId: rows[0]!.id, source: 'Oude fansite' })
        .onDuplicateKeyUpdate({ set: { cornersFor: 5 } })

      const attached = async () => ({
        coachRatings: await database.db.select().from(matchCoachRatings).orderBy(asc(matchCoachRatings.id)),
        playerRatings: await database.db.select().from(matchPlayerRatings).orderBy(asc(matchPlayerRatings.id)),
        predictions: await database.db.select().from(matchPredictionCounts).orderBy(asc(matchPredictionCounts.id)),
        reports: await database.db.select().from(matchReports).orderBy(asc(matchReports.matchId)),
        seasonRatings: await database.db.select().from(oldSeasonRatings).orderBy(asc(oldSeasonRatings.id)),
        statistics: await database.db.select().from(matchStatistics).orderBy(asc(matchStatistics.matchId)),
      })
      const before = await attached()
      const ids = new Set(rows.map((row) => row.id))

      // The season has every kind of them, so the test says something.
      for (const list of [before.coachRatings, before.playerRatings, before.predictions, before.reports]) {
        expect(list.some((one) => ids.has(one.matchId))).toBe(true)
      }
      expect(before.seasonRatings).not.toEqual([])

      // A made-up file with the matches of the season, each three days later than we have it.
      const book = {
        matches: rows.map((row) =>
          madeUpMatch({
            competition: row.competition,
            date: new Date(Date.parse(row.matchDate) + 3 * 86_400_000).toISOString().slice(0, 10),
            home: row.home,
            opponent: names.get(row.clubId) ?? '',
            round: row.competition === 'Eredivisie' || row.competition === 'Eerste divisie' ? null : row.round,
          }),
        ),
        season,
        version: 1,
      }
      const bookFolder = mkdtempSync(path.join(tmpdir(), 'fansite-centenary-book-'))

      made.push(bookFolder)
      writeFileSync(path.join(bookFolder, '2001-02.json'), JSON.stringify(book))
      await database.db
        .insert(players)
        .values(madeUpPlayers.map((name) => ({ searchTerm: name, season, sourceName: name })))

      const options = { env: { CENTENARY_BOOK_FOLDER: bookFolder }, folder: oldSiteDataFolder }
      const first = await run(options)

      expect(first.code).toBe(0)
      expect(first.text).toContain(`Old site, step jubileumboek: 0 new, ${rows.length} updated`)
      expect(await attached()).toEqual(before)

      const tables = async () => {
        const [names] = await database.pool.query('SHOW TABLES')
        const all: Record<string, unknown> = {}

        for (const name of (names as Record<string, string>[]).map((row) => Object.values(row)[0]!)) {
          const [content] = await database.pool.query(`SELECT * FROM \`${name}\``)

          // The one column every run writes anew: the moment the squads were counted.
          all[name] = (content as unknown[])
            .map((row) => JSON.stringify(row, (key, value: unknown) => (key === 'calculated_at' ? undefined : value)))
            .toSorted()
        }

        return all
      }
      const afterFirst = await tables()
      const second = await run(options)

      expect(second.code).toBe(0)
      expect(await tables()).toEqual(afterFirst)
      for (const step of ['cijfers', 'trainercijfers', 'voorspellingen', 'seizoencijfers', 'reports']) {
        expect(second.text).toMatch(new RegExp(`Old site, step ${step}: 0 new, 0 updated`, 'u'))
      }
      expect(second.text).toContain(`Old site, step jubileumboek: 0 new, 0 updated, ${rows.length} unchanged`)
      expect(await attached()).toEqual(before)
    },
    realImportTimeout,
  )

  // This test imports all the real files (671 matches, 566 line-ups) and then reads them back
  // for the report. On a fast computer that takes about 6 seconds: 4 for the import, of which
  // the step opstellingen is 2.3 because it stores each match in its own queries, and 2.4 for
  // the report. A CI runner is three to five times slower and runs other test files next to
  // it, so it took 18 to 32 seconds against the limit of 30. The work is not repeated
  // anywhere, so it gets its own limit and the other tests keep 30 seconds.
  it(
    'writes a check report of the real import with the numbers of the steps, and writes nothing',
    async () => {
      await run({ folder: oldSiteDataFolder })

      const before = await rowCounts()
      const chunks: string[] = []
      const asked: string[] = []
      const code = await runOldSiteReport(database.url, {
        env: {},
        // The real files have league matches, so the report asks for pages: never the real
        // Wikipedia in a test. Every page is missing here.
        fetcher: {
          fetch: async (url) => {
            asked.push(String(url))

            return { kind: 'error', message: 'HTTP 404', reason: 'http-status', status: 404, url: String(url) }
          },
        },
        folder: oldSiteDataFolder,
        pause: 0,
        today: '2026-11-08',
        write: (text) => chunks.push(text),
      })
      const text = chunks.join('')

      expect(code).toBe(0)
      // One page for each of the seventeen seasons, and a season without a page has the reason.
      expect(asked).toHaveLength(17)
      expect(asked).toContain('https://nl.wikipedia.org/wiki/Eerste_divisie_1992/93?action=raw')
      expect(text).toContain('De kruistabel is niet te lezen: de pagina Eredivisie 1990/91 bestaat niet.')
      // 671 matches, 566 records with a line-up, 505 klaar and 61 bezig, as the steps say.
      expect(text).toContain('| Totaal | 671 | 671 | 604 | 65 | 2 | 566 | 505 | 61 |')
      expect(text).toContain('## Doelpunten die niet optellen')
      expect(text).toContain('## Spelers zonder persoon')
      expect(await rowCounts()).toEqual(before)
    },
    realImportTimeout,
  )

  it('finds the files next to the repository when there is no folder next to the bundle', () => {
    expect(defaultOldSiteFolder().href).toBe(oldSiteDataFolder.href)
  })

  it('formats a report as a line and the lines under it', () => {
    expect(formatStepReport('clubs', { changed: 2, created: 1, lines: ['a', 'b'], skipped: 0, unchanged: 3 })).toBe(
      'Old site, step clubs: 1 new, 2 updated, 3 unchanged, 0 skipped\n  a\n  b',
    )
  })
})

describe('the bundle', () => {
  it('reads the files next to import.mjs on the host and refuses a wrong argument', async () => {
    const { bundleImporter } = await import('./bundle.ts')
    const host = mkdtempSync(path.join(tmpdir(), 'fansite-old-site-host-'))

    try {
      await bundleImporter(path.join(host, 'import.mjs'))
      // The small files, so the step personen has no player to ask Wikipedia about.
      cpSync(folder, path.join(host, 'data/oude-fansite'), { recursive: true })

      const node = (...args: string[]) =>
        promisify(execFile)(process.execPath, [path.join(host, 'import.mjs'), ...args], {
          cwd: host,
          env: { DATABASE_URL: database.url, PATH: process.env['PATH'] },
        })
      const dry = await node('--old-site', '--dry-run')

      expect(dry.stdout).toContain('Old site, step clubs:')
      expect(dry.stdout).toContain('Old site, step personen: 0 new')
      expect(dry.stdout).toContain('Dry run, nothing is written. Old site: 18 of 18 steps done.')
      const report = await node('--old-site', '--report')

      expect(report.stdout).toContain('# Oude wedstrijden: wat ontbreekt of niet klopt')
      // --report belongs to --old-site alone, and not with --dry-run.
      await expect(node('--report')).rejects.toMatchObject({ code: 2 })
      await expect(node('--old-site', '--report', '--dry-run')).rejects.toMatchObject({ code: 2 })
      // --dry-run belongs to --old-site alone.
      await expect(node('--dry-run')).rejects.toMatchObject({ code: 2 })
      // So does --book-details, which goes with each of the others.
      await expect(node('--book-details')).rejects.toMatchObject({ code: 2 })
      expect((await node('--old-site', '--dry-run', '--book-details')).stdout).toContain('18 of 18 steps done.')
      await expect(node('--old-site', '--status')).rejects.toMatchObject({ code: 2 })
    } finally {
      rmSync(host, { force: true, recursive: true })
    }
  }, 30_000)
})
