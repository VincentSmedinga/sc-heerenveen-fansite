import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Shortcuts from '#src/app/@shortcuts/wedstrijden/resultaten/page'
import { expectShortcuts } from '#src/expect-shortcuts'
import { getSearchWorld } from '#src/match-search-data'
import { getAllMatches, getMatchData, getMatchSeasons } from '#src/matches'
import { matchData } from '#src/test-matches'
import { withoutIcons } from '#src/without-icons'

import CurrentResultsPage, { generateMetadata } from './page'

// Only the queries are replaced: the page and its counting are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getMatchData: vi.fn(),
  getMatchSeasons: vi.fn(),
}))
vi.mock('#src/match-search-data', () => ({ getSearchWorld: vi.fn() }))

// The afternoon of Friday 23 October 2026 in the Netherlands, in the season 2026/27.
const now = new Date('2026-10-23T13:40:00Z')

// The season before its first match: only a programme.
const programme: PublicMatch[] = [
  { ...matchData.matches[0]!, goalsAgainst: null, goalsFor: null, matchDate: '2026-10-31', status: 'scheduled' },
]

const render = async (searchParams: Record<string, string> = {}) =>
  withoutIcons(renderToStaticMarkup(await CurrentResultsPage({ searchParams: Promise.resolve(searchParams) })))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllMatches).mockResolvedValue([])
  vi.mocked(getMatchData).mockReset()
  vi.mocked(getMatchData).mockResolvedValue({ ...matchData, season: '2026/27' })
  vi.mocked(getMatchSeasons).mockReset()
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2024/25'])
  vi.mocked(getSearchWorld).mockResolvedValue({ clubs: [], matches: [], seasons: [] } as never)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /wedstrijden/resultaten', () => {
  it('shows the current season, with the five cards and the season chosen', async () => {
    const html = await render()

    expect(getMatchData).toHaveBeenCalledExactlyOnceWith('2026/27')
    expect([...html.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id)).toEqual([
      'uitslagen-geteld',
      'hoe-de-wedstrijden-verlopen',
      'speelmoment',
      'thuis-en-uit',
      'tegen-wie',
    ])
    expect(html).toMatch(/<option value="2026-27" selected="">/)
    expect(html).toContain('aria-label="Kerngetallen"')
    expect(html).toContain('Wikipedia')
  })

  describe('before the first match of the season', () => {
    beforeEach(() => {
      vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: programme, season: '2026/27' })
    })

    it('has the heading, the choices and the sentence, and no figures or cards', async () => {
      const html = await render()

      expect(html).toContain('<h1 class="hf-heading-1">Resultaten</h1>')
      expect(html).toContain('aria-label="Seizoen kiezen"')
      expect(html).toContain('Van 2026/27 is nog geen wedstrijd gespeeld.')
      expect(html).not.toContain('<h2')
      expect(html).not.toContain('Kerngetallen')
      // Nothing is played, so there is nothing to choose between.
      expect(html).not.toContain('Welke wedstrijden')
    })

    it('links to the season before it and to all seasons, and says where each link goes', async () => {
      const links = [...(await render()).matchAll(/<a href="(\/wedstrijden\/resultaten[^"]*)"[^>]*>(.*?)<\/a>/g)]

      expect(links.map(([, href, text]) => [href, text?.replaceAll(/<[^>]*>/g, '')])).toEqual([
        ['/wedstrijden/resultaten/2025-26', 'Resultaten van 2025/26'],
        ['/wedstrijden/resultaten/alle', 'Resultaten van alle seizoenen'],
      ])
    })

    it('keeps the choice of competition in those links and in the picker', async () => {
      const html = await render({ competitie: 'beker' })

      expect(html).toContain('href="/wedstrijden/resultaten/2025-26?competitie=beker"')
      expect(html).toContain('href="/wedstrijden/resultaten/alle?competitie=beker"')
      expect(html).toMatch(/<input[^>]*name="competitie"[^>]*value="beker"/)
    })

    it('is not "niet gevonden" for a season without a single match', async () => {
      vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: [], season: '2026/27' })

      expect(await render()).toContain('Van 2026/27 is nog geen wedstrijd gespeeld.')
    })
  })

  it('names the theme and the current season in the title, with its own address as the canonical one', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Resultaten 2026/27')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/wedstrijden/resultaten')
    expect(metadata.description).toContain('na het eerste doelpunt en na de rust')
  })

  it('shows the error page when the database cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getMatchSeasons).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/wedstrijden/resultaten"')
  })
})

describe('the bar "Op deze pagina:"', () => {
  it('has a link to each card of the page, in its order', async () => {
    expect(expectShortcuts(await Shortcuts({ searchParams: Promise.resolve({}) }), await render())).toBe(5)
  })
})
