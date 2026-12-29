import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Shortcuts from '#src/app/@shortcuts/wedstrijden/verloop/page'
import { expectShortcuts } from '#src/expect-shortcuts'
import { getMatchData, getMatchSeasons, getPlacePerRound, leagueResultsOf } from '#src/matches'
import { getRecordAddresses } from '#src/record-data'
import { matchData } from '#src/test-matches'
import { withoutIcons } from '#src/without-icons'

import CurrentSeasonThemePage, { generateMetadata } from './page'
import { SeasonThemePage } from './season-theme-page'

// Only the queries are replaced: the page and its counting are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getMatchData: vi.fn(),
  getMatchSeasons: vi.fn(),
  getPlacePerRound: vi.fn(),
}))

vi.mock('#src/record-data', () => ({ getRecordAddresses: vi.fn() }))

// The afternoon of Friday 23 October 2026 in the Netherlands, in the season 2026/27.
const now = new Date('2026-10-23T13:40:00Z')

// The season before its first match: only a programme.
const programme: PublicMatch[] = [
  { ...matchData.matches[0]!, goalsAgainst: null, goalsFor: null, matchDate: '2026-10-31', status: 'scheduled' },
]

const render = async () => withoutIcons(renderToStaticMarkup(await CurrentSeasonThemePage()))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getMatchData).mockReset()
  vi.mocked(getMatchData).mockResolvedValue({ ...matchData, season: '2026/27' })
  vi.mocked(getMatchSeasons).mockReset()
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2024/25'])
  vi.mocked(getPlacePerRound).mockReset()
  vi.mocked(getPlacePerRound).mockResolvedValue(undefined)
  vi.mocked(getRecordAddresses).mockReset()
  vi.mocked(getRecordAddresses).mockResolvedValue(new Map())
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /wedstrijden/verloop', () => {
  it('shows the current season, with its cards and the season chosen', async () => {
    const html = await render()

    // The current season stands alone: the season before it is not read (#2546).
    expect(vi.mocked(getMatchData).mock.calls.map(([season]) => season)).toEqual(['2026/27'])
    expect([...html.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id)).toEqual([
      'vorm',
      'reeksen',
      'uitschieters',
    ])
    expect(html).toMatch(/<option value="2026-27" selected="">/)
    expect(html).toContain('aria-label="Kerngetallen"')
    expect(html).toContain('in de stand')
    expect(html).toContain('gespeeld dit seizoen')
  })

  describe('before the first match of the season', () => {
    beforeEach(() => {
      vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: programme, season: '2026/27' })
    })

    it('has the heading, the season picker and the sentence, and no figures or cards', async () => {
      const html = await render()

      expect(html).toContain('<h1 class="hf-heading-1">Verloop</h1>')
      expect(html).toContain('aria-label="Seizoen kiezen"')
      expect(html).toContain('Van 2026/27 is nog geen wedstrijd gespeeld.')
      expect(html).not.toContain('<h2')
      expect(html).not.toContain('Kerngetallen')
    })

    it('links to the season before it only, and says where the link goes', async () => {
      const links = [...(await render()).matchAll(/<a href="(\/wedstrijden\/verloop[^"]*)"[^>]*>(.*?)<\/a>/g)]

      expect(links.map(([, href, text]) => [href, text?.replaceAll(/<[^>]*>/g, '')])).toEqual([
        ['/wedstrijden/verloop/2025-26', 'Verloop van 2025/26'],
      ])
    })
  })

  describe('the season before, as the dotted line of Vorm', () => {
    // Each season has the same made-up matches, and a row of ours in its table for each.
    const data = (season: string, played = leagueResultsOf(matchData.matches).length) => ({
      ...matchData,
      season,
      standings: [{ ...matchData.standings[0]!, club: 'sc Heerenveen', competition: 'Eredivisie' as const, played }],
    })
    const serve = (previous: Error | ReturnType<typeof data>) =>
      vi
        .mocked(getMatchData)
        .mockImplementation(async (season) =>
          season === '2024/25' ? (previous instanceof Error ? Promise.reject(previous) : previous) : data(season ?? ''),
        )
    /** The page of a season that is over. */
    const renderFinished = async () => withoutIcons(renderToStaticMarkup(await SeasonThemePage({ season: '2025/26' })))

    it('is held against a season that is over when we have every result of both', async () => {
      serve(data('2024/25'))

      const html = await renderFinished()

      expect(html).toContain('<b>Stippellijn</b> 2024/25.')
      expect(html).toMatch(/Na \d+ wedstrijd(en)?: \d+ punt(en)?\. In 2024\/25 (was|waren) dat er \d+\./)
      expect(html).toContain('Gemiddelde in 2024/25')
    })

    it('is not on the current season, also with every result of both', async () => {
      serve(data('2024/25'))

      const html = await render()

      expect(html).toContain('id="vorm"')
      expect(html).not.toContain('Stippellijn')
      expect(html).not.toContain('Gemiddelde in')
      expect(html).not.toContain('dat er')
    })

    it('is left out when the table says we played more than we have results of', async () => {
      serve(data('2024/25', 38))

      const html = await renderFinished()

      expect(html).not.toContain('Stippellijn')
      expect(html).not.toContain('Gemiddelde in')
    })

    it('is left out, and the card is shown, when the season before cannot be read', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

      serve(new Error('down'))

      const html = await renderFinished()

      expect(html).toContain('id="vorm"')
      expect(html).not.toContain('Stippellijn')
      expect(error).toHaveBeenCalledWith(expect.stringContaining('Could not read the season before 2025/26'))
    })
  })

  it('names the theme and the current season in the title, with its own address as the canonical one', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Verloop 2026/27')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/wedstrijden/verloop')
    expect(metadata.description).toContain('dit seizoen')
    expect(metadata.description!.length).toBeLessThanOrEqual(160)
  })

  it('shows the error page when the database cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getMatchSeasons).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/wedstrijden/verloop"')
  })
})

describe('the bar "Op deze pagina:"', () => {
  it('has a link to each of its three cards', async () => {
    expect(expectShortcuts(await Shortcuts(), await render())).toBe(3)
  })

  it('has a link to each of its four cards, with the place after each round', async () => {
    vi.mocked(getPlacePerRound).mockResolvedValue(
      Array.from({ length: 34 }, (_, index) => ({ points: index, position: 8, round: index + 1 })),
    )

    expect(expectShortcuts(await Shortcuts(), await render())).toBe(4)
  })
})
