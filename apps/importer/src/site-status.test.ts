import type { TestDatabase } from '@fansite/db/test-database'

import { siteStatus } from '@fansite/db/schema'
import { readSiteStatus } from '@fansite/db/site-status'
import { createTestDatabase } from '@fansite/db/test-database'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Host } from './daily-report-server.ts'

import { runImport } from './import-feeds.ts'
import { answerGitHub, fakeGitHub } from './site-status/fake-github.ts'
import { recordSiteStatus, statusReaders } from './site-status/index.ts'

let database: TestDatabase
let home: string
let env: Record<string, string>
let host: Host

const now = new Date('2027-01-01T11:45:00Z')
const later = new Date('2027-01-01T12:00:00Z')

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  await database.db.delete(siteStatus)
  home = mkdtempSync(path.join(tmpdir(), 'fansite-status-'))
  env = { BACKUP_FOLDER: path.join(home, 'backups'), DATABASE_URL: database.url, SITE_ENV: 'production' }

  // A process of 1 GB, and a quota of 2 GB of 10 GB.
  mkdirSync(path.join(home, 'proc', '1'), { recursive: true })
  writeFileSync(path.join(home, 'proc', '1', 'smaps_rollup'), `Pss: ${1024 * 1024} kB\n`)
  host = {
    home,
    proc: path.join(home, 'proc'),
    run: () => Promise.resolve(`  /dev/sda1 ${2 * 1024 * 1024} ${10 * 1024 * 1024} 0 0\n`),
    uid: process.getuid!(),
  }

  // The readers of GitHub get a GitHub of their own: a test asks no other server.
  const github = fakeGitHub()

  vi.stubGlobal('fetch', (address: string) => Promise.resolve(answerGitHub(github, address)))

  return () => {
    vi.unstubAllGlobals()
    rmSync(home, { force: true, recursive: true })
  }
})

function dump(stamp: string, mark: string, bytes: number) {
  mkdirSync(env['BACKUP_FOLDER']!, { recursive: true })
  const name = new URL(database.url).pathname.slice(1)
  writeFileSync(path.join(env['BACKUP_FOLDER']!, `${name}-${stamp}${mark}.sql.gz`), Buffer.alloc(bytes))
}

const values = async () =>
  Object.fromEntries([...(await readSiteStatus(database.db))].map(([subject, row]) => [subject, row]))

describe('the figures of the site in the database (issue 3063)', () => {
  it('goes on when GitHub does not answer, and keeps what was read', async () => {
    await recordSiteStatus(database.db, now, { env, host })
    vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')))

    expect(await recordSiteStatus(database.db, new Date('2027-01-01T13:00:00Z'), { env, host })).toEqual([
      'Site status: warning, github not measured',
      'Site status: warning, lighthouse not measured',
    ])
    expect((await values())['github']).toMatchObject({ measuredAt: now, value: { checks: 'passed' } })
  })

  it('stores the memory, the storage and the two newest nightly back-ups with the moment', async () => {
    dump('2026-12-30T024700Z', '-nightly', 10)
    dump('2026-12-31T024700Z', '-nightly', 20)
    dump('2027-01-01T024700Z', '-nightly', 30)
    // A dump of a deploy is newer and does not count.
    dump('2027-01-01T100000Z', '', 40)

    expect(await recordSiteStatus(database.db, now, { env, host })).toEqual([])
    expect(await values()).toEqual({
      backup: {
        failedAt: null,
        measuredAt: now,
        value: {
          dumps: [
            { bytes: 30, takenAt: '2027-01-01T02:47:00.000Z' },
            { bytes: 20, takenAt: '2026-12-31T02:47:00.000Z' },
          ],
        },
      },
      github: { failedAt: null, measuredAt: now, value: expect.objectContaining({ checks: 'passed' }) },
      lighthouse: { failedAt: null, measuredAt: now, value: expect.objectContaining({ runId: 50 }) },
      memory: { failedAt: null, measuredAt: now, value: { limit: 3 * 1024 ** 3, used: 1024 ** 3 } },
      storage: { failedAt: null, measuredAt: now, value: { limit: 10 * 1024 ** 3, used: 2 * 1024 ** 3 } },
      visits: { failedAt: null, measuredAt: now, value: { configured: false } },
    })
  })

  it('keeps the last value when a measurement fails, and says so without a path', async () => {
    await recordSiteStatus(database.db, now, { env, host })

    const lines = await recordSiteStatus(database.db, later, {
      env: { ...env, BACKUP_FOLDER: 'no/folder' },
      host: { ...host, proc: path.join(home, 'nothing') },
    })

    expect(lines).toEqual(['Site status: warning, memory not measured', 'Site status: warning, backup not measured'])

    const rows = await values()

    expect(rows['memory']).toMatchObject({ failedAt: later, measuredAt: now, value: { used: 1024 ** 3 } })
    expect(rows['backup']).toMatchObject({ failedAt: later, measuredAt: now })
    expect(rows['storage']).toMatchObject({ failedAt: null, measuredAt: later })
  })

  it('never throws when a figure cannot be stored, and goes on with the next', async () => {
    const lines = await recordSiteStatus(database.db, now, {
      env,
      host,
      readers: [{ read: () => Promise.resolve(1), subject: 'x'.repeat(41) }, ...statusReaders],
    })

    expect(lines).toEqual([expect.stringMatching(/^Site status: warning, x+ not stored \(.+\)$/)])
    expect(Object.keys(await values()).toSorted()).toEqual([
      'backup',
      'github',
      'lighthouse',
      'memory',
      'storage',
      'visits',
    ])
  })

  it('measures nothing on the computer of a developer', async () => {
    await recordSiteStatus(database.db, now, { env: { ...env, SITE_ENV: 'local' }, host })

    expect(await values()).toEqual({})
  })

  it('is a step of every run of the import, which a failed measurement does not stop', async () => {
    const lines: string[] = []
    const code = await runImport(database.url, {
      clock: () => now,
      siteStatus: { env: { ...env, BACKUP_FOLDER: '' }, host },
      wikipediaOrigin: null,
      write: (line) => lines.push(line),
    })

    expect(code).toBe(0)
    expect(lines).toContain('Site status: warning, backup not measured')
    expect(Object.keys(await values()).toSorted()).toEqual([
      'backup',
      'github',
      'lighthouse',
      'memory',
      'storage',
      'visits',
    ])
  })
})
