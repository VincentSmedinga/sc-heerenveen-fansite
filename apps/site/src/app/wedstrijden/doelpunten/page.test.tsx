import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Shortcuts from '#src/app/@shortcuts/wedstrijden/doelpunten/page'
import { expectShortcuts } from '#src/expect-shortcuts'
import { getSearchWorld } from '#src/match-search-data'
import { getAllMatches, getMatchData, getMatchSeasons, getPersonTraits } from '#src/matches'
import { matchData } from '#src/test-matches'
import { withoutIcons } from '#src/without-icons'

import CurrentGoalsPage, { generateMetadata } from './page'

// The pages of the matches come from the database; a test that needs one gives it.
vi.mock('#src/record-data', () => ({ getRecordAddresses: vi.fn() }))

// Only the queries are replaced: the page and its counting are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getMatchData: vi.fn(),
  getMatchSeasons: vi.fn(),
  getPersonTraits: vi.fn(),
}))
vi.mock('#src/match-search-data', () => ({ getSearchWorld: vi.fn() }))

// The afternoon of Friday 23 October 2026 in the Netherlands, in the season 2026/27.
const now = new Date('2026-10-23T13:40:00Z')

// The season before its first match: only a programme.
const programme: PublicMatch[] = [
  { ...matchData.matches[0]!, goalsAgainst: null, goalsFor: null, matchDate: '2026-10-31', status: 'scheduled' },
]

const render = async (searchParams: Record<string, string> = {}) =>
  withoutIcons(renderToStaticMarkup(await CurrentGoalsPage({ searchParams: Promise.resolve(searchParams) })))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllMatches).mockResolvedValue([])
  vi.mocked(getPersonTraits).mockResolvedValue(new Map())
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

describe('the page /wedstrijden/doelpunten', () => {
  it('shows the current season, with the six cards and the season chosen', async () => {
    const html = await render()

    expect(getMatchData).toHaveBeenCalledExactlyOnceWith('2026/27')
    expect([...html.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id)).toEqual([
      'doelpunten-per-kwartier',
      'doelpunten-in-een-wedstrijd',
      'per-linie',
      'de-nul-gehouden',
      'strafschoppen',
      'wie-scoorden',
    ])
    expect(html).toMatch(/<option value="2026-27" selected="">/)
    expect(html).toContain('aria-label="Kerngetallen"')
    expect(html).toContain('Wikipedia')
  })

  it('has the card Per linie with the goals per line of the season in the wide column (#2688)', async () => {
    const [scored] = matchData.matches.flatMap((match) => match.goals).filter((goal) => goal.ours && !goal.ownGoal)
    const goals = [1, 1, 2, 2].map((personId) => ({ ...scored!, personId }))
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: [{ ...matchData.matches[0]!, goals, goalsFor: 4, status: 'played' }],
      season: '2026/27',
    })
    vi.mocked(getPersonTraits).mockResolvedValue(
      new Map([
        [1, { country: null, line: 'aanvaller' }],
        [2, { country: null, line: 'verdediger' }],
      ]),
    )

    const html = await render()

    expect(html).toContain('2 doelpunten van aanvallers en 2 van verdedigers.')
    expect(html.indexOf('id="per-linie"')).toBeLessThan(html.indexOf('style="grid-area:side"'))
  })

  it('has the heading, the choices, the sentence and the ways on before the first match of the season', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: programme, season: '2026/27' })

    const html = await render({ competitie: 'beker' })

    expect(html).toContain('<h1 class="hf-heading-1">Doelpunten</h1>')
    expect(html).toContain('aria-label="Seizoen kiezen"')
    expect(html).toContain('Van 2026/27 is nog geen wedstrijd gespeeld.')
    expect(html).not.toContain('<h2')
    expect(html).not.toContain('doelpunten-in-een-wedstrijd')
    expect(html).not.toContain('Kerngetallen')
    expect(html).toContain('href="/wedstrijden/doelpunten/2025-26?competitie=beker"')
    expect(html).toContain('href="/wedstrijden/doelpunten/alle?competitie=beker"')
    expect(html).toContain('Doelpunten van alle seizoenen')
  })

  it('names the theme and the current season in the title, with its own address as the canonical one', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Doelpunten 2026/27')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/wedstrijden/doelpunten')
    expect(metadata.description).toContain('dit seizoen')
    expect(metadata.description!.length).toBeLessThanOrEqual(160)
  })

  it('shows the error page when the database cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getMatchSeasons).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/wedstrijden/doelpunten"')
  })
})

describe('the bar "Op deze pagina:"', () => {
  it('has a link to each card of the page, in its order', async () => {
    expect(expectShortcuts(await Shortcuts({ searchParams: Promise.resolve({}) }), await render())).toBe(6)
  })
})

describe('a match without known scorers, on Doelpunten of a season', () => {
  it('is said under Per linie', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: [{ ...matchData.matches[0]!, goals: [], goalsFor: 2, status: 'played' }],
      season: '2026/27',
    })

    expect(await render()).toContain('Van de wedstrijd kennen we de doelpuntenmakers niet.')
  })
})
