import { competitions } from '@fansite/db/schema'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import {
  CentenaryBookError,
  centenaryBookProblems,
  describeCentenaryBookError,
  formationOf,
  parseCentenaryBookFile,
  readCentenaryBook,
  readCentenaryBookOf,
} from './centenary-book-file.ts'
import { madeUpMatch, madeUpSeasons } from './test-centenary-book.ts'

const folders: string[] = []

afterEach(() => {
  for (const folder of folders.splice(0)) {
    rmSync(folder, { force: true, recursive: true })
  }
})

/** A folder with the files given, by name. */
function folderWith(files: Record<string, unknown>): string {
  const folder = mkdtempSync(path.join(tmpdir(), 'fansite-centenary-book-'))

  folders.push(folder)
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(path.join(folder, name), typeof content === 'string' ? content : JSON.stringify(content))
  }

  return folder
}

describe('the format of a file of the centenary book', () => {
  const [season] = madeUpSeasons()

  it('reads a file that fits', () => {
    expect(parseCentenaryBookFile(JSON.stringify(season), '1990-91.json')).toEqual(season)
  })

  it('refuses a file with a field it does not know, or of another version', () => {
    expect(() => parseCentenaryBookFile(JSON.stringify({ ...season, note: 'x' }), '1990-91.json')).toThrow(
      /1990-91\.json does not match the format of the files of the centenary book/u,
    )
    expect(() =>
      parseCentenaryBookFile(JSON.stringify({ ...season, matches: [{ ...madeUpMatch(), page: 12 }] }), '1990-91.json'),
    ).toThrow(/matches\.0: Unrecognized key/u)
    expect(() => parseCentenaryBookFile(JSON.stringify({ ...season, version: 2 }), '1990-91.json')).toThrow(/version/u)
    expect(() => parseCentenaryBookFile('{', '1990-91.json')).toThrow('1990-91.json is not JSON.')
  })

  it('wants a round outside the leagues and none in one, and extra time only outside them', () => {
    const one = (match: object) => () =>
      parseCentenaryBookFile(JSON.stringify({ ...season, matches: [madeUpMatch(match)] }))

    expect(one({ competition: 'KNVB Beker' })).toThrow(/a match outside the leagues needs its round/u)
    expect(one({ round: 'Speelronde 1' })).toThrow(/a league match has no round/u)
    expect(one({ result: { against: 0, extraTime: true, for: 0, penalties: null } })).toThrow(
      /a league match has no extra time/u,
    )
    expect(
      one({
        competition: 'KNVB Beker',
        result: { against: 1, extraTime: false, for: 1, penalties: { against: 3, for: 4 } },
        round: 'Finale',
      }),
    ).toThrow(/a shoot-out comes only after extra time/u)
    expect(one({ referee: ' De Fluiter' })).toThrow(/spaces at the start or the end/u)
  })

  it('reads a match of every competition, with its round, extra time and penalties', () => {
    const matches = competitions.map((competition, index) => {
      const league = competition === 'Eredivisie' || competition === 'Eerste divisie'

      return madeUpMatch({
        competition,
        date: `1990-09-${String(index + 1).padStart(2, '0')}`,
        result: league
          ? { against: 0, extraTime: false, for: 0, penalties: null }
          : { against: 0, extraTime: true, for: 0, penalties: { against: 3, for: 4 } },
        round: league ? null : 'Eerste ronde',
      })
    })

    expect(parseCentenaryBookFile(JSON.stringify({ ...season, matches }), '1990-91.json').matches).toEqual(matches)
  })

  it.each(['1989/90', '2020/21'])('refuses the season %s, which the book does not have', (season) => {
    const file = JSON.stringify({ matches: [], season, version: 1 })

    expect(() => parseCentenaryBookFile(file, 'season.json')).toThrow('1990/91 to 2019/20')
  })

  it('gives the formation from the number of players in each line', () => {
    expect(formationOf(madeUpMatch())).toBe('4-4-2')
  })
})

describe('reading the folder', () => {
  it('has no files when the folder is not there', async () => {
    expect(await readCentenaryBook(path.join(tmpdir(), 'fansite-no-such-folder'))).toEqual([])
  })

  it('reads the files, the oldest season first, and skips what is no JSON file', async () => {
    const [first, second] = madeUpSeasons()
    const folder = folderWith({ '1990-91.json': first, '1991-92.json': second, 'README.md': '# Uitleg' })

    expect(await readCentenaryBook(folder)).toEqual([first, second])
  })

  it('refuses a file whose name is not that of its season', async () => {
    const [first] = madeUpSeasons()

    await expect(readCentenaryBook(folderWith({ '1991-92.json': first }))).rejects.toThrow(
      '1991-92.json holds the season 1990/91, so its name must be 1990-91.json.',
    )
  })
})

describe('the check of a season', () => {
  it('finds a goal too few and a player twice in the line-up, and names the match', () => {
    const lineup = madeUpMatch().lineup
    const match = madeUpMatch({
      lineup: { ...lineup, forwards: ['Klaas Punt', 'Klaas Punt'] },
      result: { against: 0, extraTime: false, for: 1, penalties: null },
    })

    expect(centenaryBookProblems({ matches: [match], season: '1990/91', version: 1 })).toEqual([
      '1990/91 1990-09-04 Eredivisie Hoofdstad FC: a player is twice in the line-up',
      '1990/91 1990-09-04 Eredivisie Hoofdstad FC: the goals make 0-0, the result is 1-0',
    ])
  })

  it('finds nothing wrong in the made-up seasons', () => {
    expect(madeUpSeasons().flatMap((season) => centenaryBookProblems(season))).toEqual([])
  })

  it('finds a line-up without eleven starters, goals that do not add up and a wrong substitution', () => {
    const match = madeUpMatch({
      goals: [{ minute: 5, ours: true, ownGoal: false, penalty: false, player: 'Klaas Punt' }],
      lineup: { ...madeUpMatch().lineup, forwards: ['Klaas Punt'] },
      substitutions: [
        { in: 'Meindert Wissel', minute: 50, out: 'Lolke Vleugel' },
        { in: 'Klaas Punt', minute: 60, out: 'Meindert Wissel' },
      ],
    })

    expect(centenaryBookProblems({ matches: [match], season: '1990/91', version: 1 })).toEqual([
      '1990/91 1990-09-04 Eredivisie Hoofdstad FC: 10 starters, not 11',
      '1990/91 1990-09-04 Eredivisie Hoofdstad FC: the lines make no formation of ten field players: 4-4-1',
      '1990/91 1990-09-04 Eredivisie Hoofdstad FC: the goals make 1-0, the result is 0-0',
      '1990/91 1990-09-04 Eredivisie Hoofdstad FC: Lolke Vleugel goes off, but is not on the pitch then',
      '1990/91 1990-09-04 Eredivisie Hoofdstad FC: Klaas Punt comes on, but has played already',
    ])
  })
})

describe('the folder of CENTENARY_BOOK_FOLDER', () => {
  it('is nothing without the variable, and else the files in it', async () => {
    const [first] = madeUpSeasons()
    const folder = folderWith({ '1990-91.json': first })

    expect(await readCentenaryBookOf({})).toBeUndefined()
    expect(await readCentenaryBookOf({ CENTENARY_BOOK_FOLDER: '' })).toBeUndefined()
    expect(await readCentenaryBookOf({ CENTENARY_BOOK_FOLDER: folder })).toEqual([first])
  })

  it('must be an absolute path outside public_html', async () => {
    await expect(readCentenaryBookOf({ CENTENARY_BOOK_FOLDER: 'files' })).rejects.toThrow(
      'CENTENARY_BOOK_FOLDER: must be an absolute path',
    )
    await expect(readCentenaryBookOf({ CENTENARY_BOOK_FOLDER: '/home/x/public_html/book' })).rejects.toThrow(
      'CENTENARY_BOOK_FOLDER: must be outside public_html',
    )
  })
})

describe('what the log says of a failure', () => {
  it('counts the problems of a file by default, and names the matches with details', async () => {
    const match = madeUpMatch({ result: { against: 0, extraTime: false, for: 3, penalties: null } })
    const folder = folderWith({ '1990-91.json': { matches: [match], season: '1990/91', version: 1 } })
    const error: unknown = await readCentenaryBook(folder).catch((reason: unknown) => reason)

    expect(error).toBeInstanceOf(CentenaryBookError)
    expect(describeCentenaryBookError(error, false)).toBe(
      '1990-91.json does not add up (1 problems). Run it with --book-details on your own computer or over SSH to see which.',
    )
    expect(describeCentenaryBookError(error, true)).toContain(
      '1990/91 1990-09-04 Eredivisie Hoofdstad FC: the goals make 0-0',
    )
  })

  it('keeps the text of an unforeseen failure out by default', () => {
    expect(describeCentenaryBookError(new Error('Klaas Punt'), false)).not.toContain('Klaas Punt')
    expect(describeCentenaryBookError(new Error('Klaas Punt'), true)).toBe('Klaas Punt')
    expect(describeCentenaryBookError(Object.assign(new Error('Klaas Punt'), { code: 'ER_DUP_ENTRY' }), false)).toBe(
      'database error ER_DUP_ENTRY',
    )
  })
})
