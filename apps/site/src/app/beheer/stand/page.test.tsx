import type { TestDatabase } from '@fansite/db/test-database'

import {
  dailyReports,
  feeds,
  importAlerts,
  importRuns,
  matchImports,
  siteStatus,
  sources,
  squadImports,
  standings,
} from '@fansite/db/schema'
import { saveFailure, saveMeasurement } from '@fansite/db/site-status'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import SiteStatusPage, { metadata } from './page'

const { requireRole } = vi.hoisted(() => ({ requireRole: vi.fn() }))

vi.mock('#src/database', () => ({ getDatabase: () => database }))
vi.mock('#src/beheer/require-role', () => ({ requireRole }))

let database: TestDatabase

// 13:00 in the Netherlands.
const now = new Date('2027-01-01T12:00:00Z')
const measured = new Date('2027-01-01T11:45:00Z')
const gigabyte = 1024 ** 3

beforeAll(async () => {
  vi.useFakeTimers({ now, toFake: ['Date'] })
  database = await createTestDatabase()
})

afterAll(async () => {
  vi.useRealTimers()
  await database?.drop()
})

beforeEach(async () => {
  requireRole.mockReset()
  requireRole.mockResolvedValue({ email: 'eva@example.org', role: 'owner', userId: 1 })

  for (const table of [siteStatus, importAlerts, importRuns, feeds, sources, matchImports, squadImports, standings]) {
    await database.db.delete(table)
  }

  await database.db.delete(dailyReports)
})

const page = async () =>
  renderToStaticMarkup(await SiteStatusPage())
    .replaceAll(/<[^>]+>/g, ' ')
    .replaceAll(/\s+/g, ' ')

const html = async () => renderToStaticMarkup(await SiteStatusPage())

async function addFeeds() {
  const [source] = await database.db
    .insert(sources)
    .values({
      domain: 'omrop.example',
      kind: 'news',
      name: 'Omrop Fryslân',
      slug: 'omrop',
    })
    .$returningId()
  const added = await database.db
    .insert(feeds)
    .values([
      { lastSuccessAt: measured, sourceId: source!.id, url: 'https://omrop.example/a' },
      { sourceId: source!.id, url: 'https://omrop.example/b' },
    ])
    .$returningId()

  return added.map(({ id }) => id)
}

async function measure(at = measured) {
  await saveMeasurement(database.db, 'memory', { limit: 3 * gigabyte, used: 0.9 * gigabyte }, at)
  await saveMeasurement(database.db, 'storage', { limit: 10 * gigabyte, used: 3.4 * gigabyte }, at)
  await saveMeasurement(
    database.db,
    'backup',
    {
      dumps: [
        { bytes: 11.8 * 1024 ** 2, takenAt: '2027-01-01T02:47:00.000Z' },
        { bytes: 11.7 * 1024 ** 2, takenAt: '2026-12-31T02:47:00.000Z' },
      ],
    },
    at,
  )
}

describe('Site › Stand (issue 3063)', () => {
  it('is for the owner only, and stays out of search engines', async () => {
    await page()

    expect(requireRole).toHaveBeenCalledWith('owner')
    expect(metadata.robots).toEqual({ follow: false, index: false })
    expect(metadata.title).toBe('Stand van de site')
  })

  it('says so when the importer never measured', async () => {
    const text = await page()

    expect(text).toContain('De importer heeft nog niet gemeten.')
    expect(text).toContain('Geheugen nog niet gemeten')
    expect(text).toContain('Niets.')
    expect(text).toContain('Dagrapport nog niet verstuurd')
    expect(text).toContain('Wedstrijden nog niet')
  })

  it('shows the server as it was last measured', async () => {
    await measure()
    await database.db.insert(dailyReports).values({ day: '2026-12-31', sentAt: new Date('2027-01-01T06:00:00Z') })

    const text = await page()

    expect(text).toContain('Bijgewerkt om 12:45. De cijfers worden elk kwartier opgehaald.')
    expect(text).toContain('Geheugen 0,9 van 3 GB (30%)')
    expect(text).toContain('Opslag 3,4 van 10 GB (34%)')
    expect(text).toContain('Back-up vannacht om 03:47 gelukt, 11,8 MB')
    expect(text).toContain('Back-up van gisteren om 03:47, 11,7 MB')
    expect(text).toContain('Dagrapport vandaag om 07:00 verstuurd')
  })

  it('marks what is wrong with the server, and nothing when all is well', async () => {
    await measure()
    expect(await html()).not.toContain('Storing')

    await database.db.delete(siteStatus)
    await saveMeasurement(database.db, 'memory', { limit: 100, used: 81 }, measured)
    await saveMeasurement(database.db, 'storage', { limit: 100, used: 20 }, measured)
    await saveMeasurement(database.db, 'backup', { dumps: [] }, measured)

    const markup = await html()
    const server = markup.slice(markup.indexOf('aria-labelledby="server-kop"'))

    expect(server.match(/>Storing</g)).toHaveLength(2)
    expect(markup).toContain('hf-card-warm')
    expect(await page()).toContain('Geheugen 0 van 0 GB (81%) Storing')
    expect(await page()).toContain('Back-up Storing er is geen nachtelijke dump')
  })

  it('warns that the figures are old after an hour', async () => {
    await measure(new Date('2027-01-01T10:59:00Z'))
    expect(await page()).toContain('De cijfers zijn van 11:59. De importer draait mogelijk niet.')

    await database.db.delete(siteStatus)
    await measure(new Date('2027-01-01T11:00:00Z'))
    expect(await page()).toContain('Bijgewerkt om 12:00.')

    await database.db.delete(siteStatus)
    await measure(new Date('2026-12-31T08:15:00Z'))
    expect(await page()).toContain('De cijfers zijn van gisteren 09:15.')
  })

  it('says "gisteren om" for a measurement from just before midnight', async () => {
    vi.setSystemTime(new Date('2026-12-31T23:10:00Z'))

    try {
      await measure(new Date('2026-12-31T22:50:00Z'))
      expect(await page()).toContain('Bijgewerkt gisteren om 23:50.')
    } finally {
      vi.setSystemTime(now)
    }
  })

  it('names what could not be measured, with the last known value and its time', async () => {
    await measure(new Date('2027-01-01T11:30:00Z'))

    for (const subject of ['memory', 'backup']) {
      await saveFailure(database.db, subject, measured)
    }

    await database.db.delete(siteStatus).where(eq(siteStatus.subject, 'storage'))
    await saveFailure(database.db, 'storage', measured)

    const text = await page()

    expect(text).toContain('Geheugen niet te meten. Laatst bekend, vandaag 12:30: 0,9 van 3 GB (30%)')
    expect(text).toContain('Opslag niet te meten Back-up')
    expect(text).toContain('niet te bepalen. Laatst bekend, vandaag 12:30: vannacht om 03:47 gelukt, 11,8 MB')
    expect(text).not.toContain('Back-up van gisteren')
    // No bar for a figure that is not of now.
    expect(await html()).not.toContain('hf-split-bar')
  })

  it('shows what fails now, on the warm surface, with the rules of the daily report', async () => {
    const [first, second] = await addFeeds()
    await database.db.insert(importAlerts).values([
      {
        failingSince: new Date('2026-12-31T13:10:00Z'),
        failuresInARow: 9,
        lastError: 'HTTP 503',
        subject: `feed:${first}`,
      },
      { failingSince: new Date('2027-01-01T10:00:00Z'), failuresInARow: 2, subject: `feed:${second}` },
      // A season that has passed is no failure.
      { failingSince: new Date('2026-08-01T10:00:00Z'), failuresInARow: 9, subject: 'matches:2025/26' },
    ])
    await database.db
      .insert(importRuns)
      .values([
        { startedAt: new Date('2026-12-31T10:00:00Z') },
        { lockTaken: true, startedAt: new Date('2026-12-31T10:05:00Z') },
        { startedAt: new Date('2027-01-01T10:00:00Z') },
      ])

    const text = await page()

    expect(text).toContain('Omrop Fryslân 9 keer Sinds gisteren 14:10. Laatste fout: HTTP 503.')
    expect(text).not.toContain('2 keer')
    expect(text).not.toContain('2025/26')
    expect(text).toContain('Feeds (0 van de 2) vandaag 12:45')
    expect(text).toContain('Gisteren: 1 run 1 onderdeel mislukt')
    expect(await html()).toContain('hf-card-warm')
  })

  it('says that every feed works when nothing fails, and when each import last did', async () => {
    await addFeeds()
    const health = {
      lastOutcome: 'imported',
      lastSuccessAt: new Date('2027-01-01T10:52:00Z'),
      season: '2026/27',
    } as const
    await database.db.insert(matchImports).values(health)
    await database.db.insert(squadImports).values({ ...health, lastSuccessAt: new Date('2027-01-01T10:37:00Z') })

    const text = await page()

    expect(text).toContain('Niets. Alle 2 feeds lukken.')
    expect(text).toContain('Feeds (2 van de 2) vandaag 12:45')
    expect(text).toContain('Wedstrijden vandaag 11:52')
    expect(text).toContain('Selectie vandaag 11:37')
    // There is no table of this season yet.
    expect(text).toContain('Stand nog niet')
    expect(text).toContain('Gisteren: 0 runs alles gelukt')
    expect(await html()).not.toContain('hf-card-warm')
    expect(await html()).toContain('href="/bronnen"')
  })

  it('names each card after its heading, the import before the server', async () => {
    const markup = await html()

    expect(markup.indexOf('aria-labelledby="import-kop"')).toBeLessThan(markup.indexOf('aria-labelledby="server-kop"'))
    expect(markup).toContain('<h2')
  })

  it('has the cards Versie and Snelheid, each in the column of its card above it', async () => {
    const markup = await html()
    const order = ['import-kop', 'versie-kop', 'server-kop', 'snelheid-kop'].map((id) =>
      markup.indexOf(`aria-labelledby="${id}"`),
    )

    expect(order).not.toContain(-1)
    expect(order).toEqual(order.toSorted((a, b) => a - b))
  })
})
