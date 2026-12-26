import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Shortcuts from '#src/app/@shortcuts/spelers/doelpunten/[seizoen]/page'
import { expectShortcuts } from '#src/expect-shortcuts'
import {
  getAllTimeMatches,
  getMatchData,
  getMatchSeasons,
  getPersonBirthDates,
  getPersonTraits,
  getReportSeasons,
} from '#src/matches'
import { getReportAddresses } from '#src/report-data'
import { getSeasonReportFigures } from '#src/season-report-figures'
import { matchData } from '#src/test-matches'
import { figuresData, noReports } from '#src/test-report-figures'
import { withoutIcons } from '#src/without-icons'

import SeasonPlayerGoalsPage, { generateMetadata } from './page'

// Only the queries are replaced: the page and its counting are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllTimeMatches: vi.fn(),
  getMatchData: vi.fn(),
  getMatchSeasons: vi.fn(),
  getPersonBirthDates: vi.fn(),
  getPersonTraits: vi.fn(),
  getReportSeasons: vi.fn(),
}))
vi.mock('#src/report-data', () => ({ getReportAddresses: vi.fn() }))
vi.mock('#src/season-report-figures', () => ({ getSeasonReportFigures: vi.fn(), seasonHasReports: vi.fn() }))

// The afternoon of Friday 23 October 2026 in the Netherlands, in the season 2026/27.
const now = new Date('2026-10-23T13:40:00Z')

const played = matchData.matches.find((item) => item.status === 'played')!

type SearchParams = Record<string, string | string[] | undefined>

const goal = (player: string, personId: number): PublicMatch['goals'][number] => ({
  minute: 10,
  ours: true,
  ownGoal: false,
  penalty: false,
  personFamilyName: null,
  personFamilyNamePrefix: null,
  personGivenName: null,
  personId,
  personSlug: null,
  player,
  playerId: null,
  playerPage: null,
  stoppageMinutes: null,
})

// One match of 2025/26 with three goals of two players, whose lines we know.
const goals = [goal('Speler A', 1), goal('Speler A', 1), goal('Speler B', 2)]
const earlier = {
  ...matchData,
  matches: [{ ...played, goals, goalsAgainst: 0, goalsFor: 3 }],
  season: '2025/26',
}

/** The text of a card, from its heading to the next card, without the markup. */
const cardOf = (html: string, id: string) => {
  const start = html.indexOf(`aria-labelledby="${id}"`)
  const next = html.indexOf('aria-labelledby=', start + 1)

  return html
    .slice(start, next === -1 ? undefined : next)
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()
}

const page = (seizoen: string, searchParams: SearchParams = {}) =>
  SeasonPlayerGoalsPage({ params: Promise.resolve({ seizoen }), searchParams: Promise.resolve(searchParams) })

const render = async (searchParams?: SearchParams, seizoen = '2025-26') =>
  withoutIcons(renderToStaticMarkup(await page(seizoen, searchParams)))

/** The digest of the error that `notFound()` and `redirect()` throw, which Next.js answers. */
const digestOf = async (promise: Promise<unknown>) =>
  promise.then(
    () => undefined,
    (error: unknown) => (error as { digest?: string }).digest,
  )

beforeEach(() => {
  vi.mocked(getAllTimeMatches).mockReset()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getMatchData).mockReset()
  vi.mocked(getMatchData).mockResolvedValue(earlier)
  vi.mocked(getMatchSeasons).mockReset()
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2024/25'])
  vi.mocked(getPersonTraits).mockResolvedValue(
    new Map([
      [1, { country: 'NL', line: 'aanvaller' }],
      [2, { country: 'NL', line: 'verdediger' }],
    ]),
  )
  vi.mocked(getPersonBirthDates).mockResolvedValue(new Map())
  vi.mocked(getReportSeasons).mockResolvedValue([])
  vi.mocked(getReportAddresses).mockResolvedValue(new Map())
  vi.mocked(getSeasonReportFigures).mockReset()
  vi.mocked(getSeasonReportFigures).mockResolvedValue(noReports)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /spelers/doelpunten/2025-26', () => {
  it('has the line about the missing line-ups of a season without a report, and links to the latest season with them', async () => {
    vi.mocked(getReportSeasons).mockResolvedValue(['2005/06', '2026/27'])

    const html = await render({ competitie: 'eredivisie' })

    expect(html).toContain('Van 2025/26 hebben we geen opstellingen, dus er staan geen assists en invallers. ')
    expect(html).toContain('<a href="/spelers/speeltijd?competitie=eredivisie">Bekijk Speeltijd van 2026/27</a>')
    expect(getSeasonReportFigures).toHaveBeenCalledWith('2025/26', 'league')
  })

  it('has the assists and the substitutes, and no line, for an earlier season with a report', async () => {
    vi.mocked(getSeasonReportFigures).mockResolvedValue(figuresData)

    const html = await render()

    expect(html).toContain('aria-labelledby="assists"')
    expect(html).toContain('aria-labelledby="invallers-die-scoorden"')
    expect(html).not.toContain('hebben we geen opstellingen')
    expect(html).toContain('Alle spelers op assists')
    expect(html).toContain('href="/spelers/speeltijd/2025-26/alle-spelers?sorteer=assists"')
  })

  it('has no line under the key figures that puts the season next to all seasons (#2485)', async () => {
    expect(await render()).not.toContain('Sinds')
  })

  it('asks for the data of the season, and has the cards of a season: Doelpuntenmakers, Records, Hattricks en strafschoppen and Doelpunten per linie', async () => {
    const html = await render()

    expect(getMatchData).toHaveBeenCalledExactlyOnceWith('2025/26')
    expect([...html.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id)).toEqual([
      'doelpuntenmakers',
      'matchwinnaars',
      'records',
      'hattricks-en-strafschoppen',
      'doelpunten-per-linie',
    ])
    expect(html).toMatch(/<option value="2025-26" selected="">/)
    expect(html).toContain('Aanvallers')
    expect(html).toMatch(/hf-bar-list-value">2</)
  })

  it('leaves out the parts without a hattrick or double, and counts the hattrick of a player', async () => {
    const hattrick = {
      ...earlier,
      matches: [{ ...earlier.matches[0]!, goals: [goal('Speler A', 1), goal('Speler A', 1), goal('Speler A', 1)] }],
    }

    expect(cardOf(await render(), 'hattricks-en-strafschoppen')).toContain('Dubbelslagen 1 dubbelslag De spelers')

    vi.mocked(getMatchData).mockResolvedValue({
      ...earlier,
      matches: [{ ...earlier.matches[0]!, goals: [goal('Speler A', 1), goal('Speler B', 2)] }],
    })

    expect(cardOf(await render(), 'hattricks-en-strafschoppen')).toContain(
      'Hattricks en strafschoppen Strafschoppen 0 van',
    )

    vi.mocked(getMatchData).mockResolvedValue(hattrick)

    expect(cardOf(await render(), 'hattricks-en-strafschoppen')).toContain('Hattricks 1 hattrick De spelers')
  })

  it('puts the season of a season that is over on the cards, and leaves out Doelpunten per land', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...earlier, matches: [{ ...earlier.matches[0]!, goals: [] }] })
    vi.mocked(getPersonTraits).mockResolvedValue(new Map())

    const html = await render()

    expect(html).toContain('Van 2025/26 kennen we geen doelpuntenmakers.')
    expect(html).toContain('Van 2025/26 kennen we geen doelpunten per linie van alle competities.')
    expect(html).not.toContain('doelpunten-per-land')
  })

  it('names the theme and the season in the title, and has the address of the season as the canonical one', async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ seizoen: '2025-26' }) })

    expect(metadata.title).toBe('Doelpunten 2025/26')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/spelers/doelpunten/2025-26')
    expect(metadata.description).toContain('in 2025/26')
    expect(metadata.description!.length).toBeLessThanOrEqual(160)
  })

  it.each(['2025-27', '2025/26', 'seizoen', '2010-11', '2027-28'])(
    'is "niet gevonden" for %s, without asking for data',
    async (seizoen) => {
      expect(await digestOf(page(seizoen))).toContain('404')
      expect(getMatchData).not.toHaveBeenCalled()
    },
  )

  it.each([{ competitie: 'onzin' }, { competitie: ['beker', 'beker'] }])(
    'is "niet gevonden" for the choice %o',
    async (searchParams) => {
      expect(await digestOf(page('2025-26', searchParams))).toContain('404')
    },
  )

  it('sends the current season to /spelers/doelpunten, which is its address', async () => {
    const digest = await digestOf(page('2026-27'))

    expect(digest).toContain('NEXT_REDIRECT')
    expect(digest).toContain('/spelers/doelpunten;')
  })

  it('shows the error page, in the HTML, when the database cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getMatchSeasons).mockRejectedValue(new Error('connect ECONNREFUSED'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/spelers/doelpunten/2025-26"')
    expect(error).toHaveBeenCalledOnce()
  })
})

describe('the bar "Op deze pagina:" of another season', () => {
  it('follows the cards of the season', async () => {
    const bar = await Shortcuts({ params: Promise.resolve({ seizoen: '2025-26' }), searchParams: Promise.resolve({}) })

    expect(expectShortcuts(bar, await render())).toBe(5)
  })

  it('counts the cards of the chosen competition', async () => {
    const bar = await Shortcuts({
      params: Promise.resolve({ seizoen: '2025-26' }),
      searchParams: Promise.resolve({ competitie: 'beker' }),
    })

    expect(expectShortcuts(bar, await render({ competitie: 'beker' }))).toBe(5)
  })
})
