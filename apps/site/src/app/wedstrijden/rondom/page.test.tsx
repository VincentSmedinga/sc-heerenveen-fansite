import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Shortcuts from '#src/app/@shortcuts/wedstrijden/rondom/page'
import { expectShortcuts } from '#src/expect-shortcuts'
import { getAllMatches, getMatchData, getMatchSeasons, getSeasonFormations } from '#src/matches'
import { matchData } from '#src/test-matches'
import { withoutIcons } from '#src/without-icons'

import CurrentAroundPage, { generateMetadata } from './page'

// Only the queries are replaced: the page and its counting are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getMatchData: vi.fn(),
  getMatchSeasons: vi.fn(),
  getSeasonFormations: vi.fn(),
}))

// The afternoon of Friday 23 October 2026 in the Netherlands, in the season 2026/27.
const now = new Date('2026-10-23T13:40:00Z')

// The season before its first match: only a programme.
const programme: PublicMatch[] = [
  { ...matchData.matches[0]!, goalsAgainst: null, goalsFor: null, matchDate: '2026-10-31', status: 'scheduled' },
]

const render = async (searchParams: Record<string, string> = {}) =>
  withoutIcons(renderToStaticMarkup(await CurrentAroundPage({ searchParams: Promise.resolve(searchParams) })))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllMatches).mockResolvedValue([])
  vi.mocked(getMatchData).mockReset()
  vi.mocked(getMatchData).mockResolvedValue({ ...matchData, season: '2026/27' })
  vi.mocked(getMatchSeasons).mockReset()
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2024/25'])
  vi.mocked(getSeasonFormations).mockReset()
  vi.mocked(getSeasonFormations).mockResolvedValue([])
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /wedstrijden/rondom', () => {
  it('shows the current season, with the season chosen and the cards it has data for', async () => {
    const html = await render()

    expect(getMatchData).toHaveBeenCalledExactlyOnceWith('2026/27')
    // The made-up season has numbers of visitors, and no referee and no formation.
    expect([...html.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id)).toEqual(['toeschouwers'])
    expect(html).toMatch(/<option value="2026-27" selected="">/)
    expect(html).toContain('aria-label="Kerngetallen"')
    expect(html).toContain('Wikipedia')
  })

  describe('before the first match of the season', () => {
    beforeEach(() => {
      vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: programme, season: '2026/27' })
    })

    it('has the heading, the choices and the sentence of every theme page, with the ways on', async () => {
      const html = await render()

      expect(html).toContain('<h1 class="hf-heading-1">Rondom</h1>')
      expect(html).toContain('aria-label="Seizoen kiezen"')
      expect(html).toContain('Van 2026/27 is nog geen wedstrijd gespeeld.')
      expect(html).not.toContain('<h2')
      expect(html).not.toContain('Kerngetallen')
      expect(html).toContain('href="/wedstrijden/rondom/2025-26"')
      expect(html).toContain('href="/wedstrijden/rondom/alle"')
      expect(html).toContain('Rondom van alle seizoenen')
    })

    it('is not "niet gevonden" for a season without a single match', async () => {
      vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: [], season: '2026/27' })

      expect(await render()).toContain('Van 2026/27 is nog geen wedstrijd gespeeld.')
    })
  })

  it('names the theme and the current season in the title, with its own address as the canonical one', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Rondom 2026/27')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/wedstrijden/rondom')
    expect(metadata.description).toContain('dit seizoen')
    expect(metadata.description!.length).toBeLessThanOrEqual(160)
  })

  it('shows the error page when the database cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getMatchSeasons).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/wedstrijden/rondom"')
  })
})

describe('the bar "Op deze pagina:"', () => {
  it('has a link to each card of the page, in its order', async () => {
    expect(expectShortcuts(await Shortcuts({ searchParams: Promise.resolve({}) }), await render())).toBeGreaterThan(0)
  })
})
