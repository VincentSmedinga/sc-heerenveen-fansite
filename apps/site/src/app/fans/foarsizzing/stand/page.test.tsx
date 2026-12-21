import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { withoutIcons } from '#src/without-icons'

import StandPage from './page'

const { matchRanking, rankedMatches } = vi.hoisted(() => ({ matchRanking: vi.fn(), rankedMatches: vi.fn() }))

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
  redirect: (url: string) => {
    throw new Error(`redirect to ${url}`)
  },
  useRouter: () => ({ push: vi.fn() }),
}))
vi.mock('#src/fans/require-supporter', () => ({ currentSupporter: async () => undefined }))
vi.mock('#src/fans/prediction-ranking', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  matchRanking,
  rankedMatches,
  rankedSeasons: async () => [],
  seasonRanking: vi.fn(),
}))

const match = { away: 'Testdorp FC', awayGoals: 0, home: 'sc Heerenveen', homeGoals: 1, id: 7, matchDate: '2026-11-18' }
const render = async (query: Record<string, string> = {}) =>
  renderToStaticMarkup(await StandPage({ searchParams: Promise.resolve(query) }))

beforeEach(() => {
  rankedMatches.mockResolvedValue([match])
  matchRanking.mockResolvedValue({ counted: 0, matchCount: 1, rows: [] })
})

describe('the way back of Stand Foarsizzing', () => {
  it('is the first link, before the heading, named Foarsizzing and going to the game', async () => {
    const html = await render()

    expect(html).toMatch(/^<main[^>]*><div class="hf-page-back"[^>]*><p><a href="\/fans\/foarsizzing"/)
    expect(html.indexOf('href="/fans/foarsizzing"')).toBeLessThan(html.indexOf('<h1'))
    expect(withoutIcons(html)).toContain('<a href="/fans/foarsizzing">Foarsizzing</a>')
  })
})

describe('the switch of Stand Foarsizzing', () => {
  it('is two links in one switch with a name, the chosen one marked', async () => {
    const season = await render()

    expect(season).toContain('aria-label="Weergave van de stand"')
    expect(season).toMatch(/<a[^>]*aria-current="[^"]+"[^>]*>(?:<[^>]+>)*Seizoen/)
    expect(season).toContain('href="/fans/foarsizzing/stand?wedstrijd=7"')

    expect(await render({ wedstrijd: '7' })).toMatch(/<a[^>]*aria-current="[^"]+"[^>]*>(?:<[^>]+>)*Per wedstrijd/)
  })

  it('says that nothing was predicted behind Per wedstrijd without a match with predictions', async () => {
    rankedMatches.mockResolvedValue([])

    // The address of the link itself, which is another one than that of Seizoen.
    const href = /href="([^"]+)"[^>]*>(?:<[^>]+>)*Per wedstrijd/.exec(await render())?.[1] ?? ''
    const query = Object.fromEntries(new URL(href, 'https://fansite.invalid').searchParams)

    expect(href).toBe('/fans/foarsizzing/stand?wedstrijd=0')
    const empty = await render(query)

    expect(empty).toContain('Voor deze wedstrijd is nog niets voorspeld.')
    // No empty list of matches with a button that leads back to the season.
    expect(empty).not.toContain('<select')
    expect(await render()).not.toContain('<select')
  })
})
