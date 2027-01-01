import type { TestDatabase } from '@fansite/db/test-database'

import { siteStatus, supporters } from '@fansite/db/schema'
import { saveFailure, saveMeasurement } from '@fansite/db/site-status'
import { createTestDatabase } from '@fansite/db/test-database'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import VisitsPage, { metadata } from './page'

const { requireRole } = vi.hoisted(() => ({ requireRole: vi.fn() }))

vi.mock('#src/database', () => ({ getDatabase: () => database }))
vi.mock('#src/beheer/require-role', () => ({ requireRole }))

let database: TestDatabase

// 13:00 in the Netherlands.
const now = new Date('2027-01-01T12:00:00Z')
const measured = new Date('2027-01-01T11:45:00Z')

// The 13 days up to 31 December: 101 to 113 visitors.
const days = Array.from({ length: 13 }, (_, index) => ({ date: `2026-12-${19 + index}`, visitors: 101 + index }))
const visits = {
  configured: true,
  days,
  pages: [
    { count: 96, path: '/' },
    { count: 41, path: '/nieuws' },
  ],
}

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
  await database.db.delete(siteStatus)
  await database.db.delete(supporters)
})

const html = async () => renderToStaticMarkup(await VisitsPage())

const page = async () => (await html()).replaceAll(/<[^>]+>/g, ' ').replaceAll(/\s+/g, ' ')

const measure = (value: unknown, at = measured) => saveMeasurement(database.db, 'visits', value, at)

describe('Site › Bezoek (issue 3066)', () => {
  it('is for the owner only, and kept from search engines', async () => {
    requireRole.mockRejectedValue(new Error('not found'))

    await expect(VisitsPage()).rejects.toThrow('not found')
    expect(requireRole).toHaveBeenCalledWith('owner')
    expect(metadata.robots).toEqual({ follow: false, index: false })
  })

  it('shows the visitors per day, as a chart and in a table, and the most viewed pages', async () => {
    await measure(visits)

    const text = await page()

    expect(text).toContain('Volgens GoatCounter, zonder cookies. Bijgewerkt om 12:45.')
    expect(text).toContain('De laatste zeven dagen.')
    expect(text).toContain('De laatste dertien dagen.')
    expect(text).toContain('Gisteren meest bekeken')
    expect(text).toContain('do 31 december')
    expect(text).toContain('za 19 december')
    // The chart is a picture for a screen reader, so the numbers are in the table too.
    expect(await html()).toMatch(/<td[^>]*>(<[^>]+>)*101</)
    expect(await html()).toContain('href="/nieuws"')
    expect(text).toContain('(de homepage)')
  })

  it('counts the new fans and the entries of the last five days', async () => {
    await database.db.insert(supporters).values({
      createdAt: new Date('2026-12-31T10:00:00Z'),
      email: 'fan@example.org',
      screenName: 'Testfan',
      screenNameKey: 'testfan',
    })

    const text = await page()

    expect(text).toContain('Fans per dag')
    expect(text).toMatch(/do 31 december 1 0/)
    expect(text).toContain('zo 27 december')
    expect(text).not.toContain('za 26 december')
    expect(text).toContain('1 fan in totaal.')
  })

  it('shows the last known figures with their time when GoatCounter fails', async () => {
    await measure(visits)
    await saveFailure(database.db, 'visits', now)

    const text = await page()

    expect(text).toContain('De cijfers van GoatCounter waren niet op te halen. Dit zijn de cijfers van 12:45.')
    expect(text).toContain('Bezoekers per dag')
  })

  it('says that the figures could not be read when there are none, and shows the fans', async () => {
    await saveFailure(database.db, 'visits', now)

    const text = await page()

    expect(text).toContain('De cijfers van GoatCounter waren niet op te halen.')
    expect(text).not.toContain('Bezoekers per dag')
    expect(text).toContain('Fans per dag')
  })

  it('says that GoatCounter is not set up', async () => {
    await measure({ configured: false })

    const text = await page()

    expect(text).toContain('GoatCounter is op deze omgeving niet ingesteld.')
    expect(text).not.toContain('Bezoekers per dag')
  })

  it('says when the importer has not read the visits yet, or not for an hour', async () => {
    expect(await page()).toContain('De importer heeft het bezoek nog niet opgehaald.')

    await measure(visits, new Date('2027-01-01T08:00:00Z'))

    expect(await page()).toContain('De cijfers zijn van 09:00. De importer draait mogelijk niet.')
  })

  it('names the days the chart has, and the day of the pages when that is not yesterday', async () => {
    await measure({ ...visits, days: days.slice(0, 3) })

    const text = await page()

    expect(text).toContain('De laatste 3 dagen.')
    expect(text).not.toContain('De laatste zeven dagen.')
    expect(text).toContain('Meest bekeken op 21 december')
    expect(text).not.toContain('Gisteren meest bekeken')
  })

  it('never links to another domain', async () => {
    await measure({ ...visits, pages: [{ count: 1, path: '//ergens.example' }] })

    expect(await html()).not.toContain('ergens.example')
  })
})
