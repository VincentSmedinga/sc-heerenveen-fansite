import type { TestDatabase } from '@fansite/db/test-database'

import { createTestDatabase } from '@fansite/db/test-database'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { currentBlackTheme, readBlackTheme } from './black-theme'

vi.mock('./database', () => ({ getDatabase: () => database }))
vi.mock('next/server', () => ({ connection: vi.fn(async () => undefined) }))

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  await database.pool.query('DELETE FROM black_theme')
})

const store = (lastDay: string) =>
  database.pool.query('INSERT INTO black_theme (id, last_day) VALUES (1, ?)', [lastDay])

describe('readBlackTheme', () => {
  it('is off without a row', async () => {
    expect(await readBlackTheme(database.db)).toBeUndefined()
  })

  it('is on up to and including the last day, by the Dutch calendar', async () => {
    await store('2027-01-09')

    // 22:59 UTC on 9 January is 23:59 in the Netherlands, a minute later it is the 10th.
    expect(await readBlackTheme(database.db, new Date('2027-01-09T22:59:00Z'))).toEqual({
      lastDay: '2027-01-09',
      message: '',
    })
    expect(await readBlackTheme(database.db, new Date('2027-01-09T23:00:00Z'))).toBeUndefined()
  })
})

describe('currentBlackTheme', () => {
  it('gives the theme that is on now, with its text', async () => {
    expect(await currentBlackTheme()).toBeUndefined()

    await store('2999-01-01')
    await database.pool.query("UPDATE black_theme SET message = 'Een korte tekst.'")

    expect(await currentBlackTheme()).toEqual({ lastDay: '2999-01-01', message: 'Een korte tekst.' })
  })

  it('leaves the site as usual when the database can not be read', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const broken = database
    database = {
      ...broken,
      db: {
        select: () => {
          throw new Error('geen verbinding')
        },
      } as unknown as TestDatabase['db'],
    }

    expect(await currentBlackTheme()).toBeUndefined()
    expect(log).toHaveBeenCalledWith('Could not read the theme (Error).')

    database = broken
    log.mockRestore()
  })
})
