import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ratingFigures } from '#src/fans/season-ratings'
import { getMatchData, getMatchSeasons, getPersonTraits } from '#src/matches'
import { getSeasonReportFigures } from '#src/season-report-figures'
import { playerFiguresShortcuts } from '#src/statisticsShortcuts'
import { matchData } from '#src/test-matches'
import { noReports } from '#src/test-report-figures'
import { withoutIcons } from '#src/without-icons'

import SeasonPlayerFiguresPage, { generateMetadata } from './page'

// Only the queries are replaced: the page of a season is the real one.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getMatchData: vi.fn(),
  getMatchSeasons: vi.fn(),
  getPersonTraits: vi.fn(),
}))

// The ratings of supporters are made up, for the card Cijfers van de fans.
vi.mock('#src/fans/season-ratings', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ratingFigures: vi.fn(),
}))

// The figures of the match reports are made up too, and by default there are none.
vi.mock('#src/season-report-figures', () => ({ getSeasonReportFigures: vi.fn(), seasonHasReports: vi.fn() }))

// The afternoon of Friday 23 October 2026 in the Netherlands, in the season 2026/27.
const now = new Date('2026-10-23T13:40:00Z')

// An earlier season, with one scorer.
const goal = matchData.matches.flatMap((match) => match.goals).find((item) => item.ours)!
const earlierMatch = { ...matchData.matches[0]!, goals: [goal], matchDate: '2025-09-20', opponent: 'Vorig Seizoen FC' }
const earlier = { ...matchData, matches: [earlierMatch], season: '2025/26' }

const params = (seizoen: string) => ({ params: Promise.resolve({ seizoen }), searchParams: Promise.resolve({}) })

const render = async (seizoen = '2025-26') =>
  withoutIcons(renderToStaticMarkup(await SeasonPlayerFiguresPage(params(seizoen))))

/** The digest of the error that `notFound()` and `redirect()` throw, which Next.js answers. */
const digestOf = async (promise: Promise<unknown>) =>
  promise.then(
    () => undefined,
    (error: unknown) => (error as { digest?: string }).digest,
  )

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getMatchData).mockReset()
  vi.mocked(getMatchSeasons).mockReset()
  vi.mocked(getSeasonReportFigures).mockReset()
  vi.mocked(getSeasonReportFigures).mockResolvedValue(noReports)
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2024/25'])
  vi.mocked(getPersonTraits).mockResolvedValue(new Map())
  vi.mocked(getMatchData).mockImplementation((season) =>
    Promise.resolve(season === '2025/26' ? earlier : { ...matchData, season: season ?? '2026/27' }),
  )
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page of an earlier season, /spelers/cijfers/2025-26', () => {
  it('asks for the data of that season and of no other, after finding it among the seasons with matches', async () => {
    await render()

    expect(getMatchData).toHaveBeenCalledExactlyOnceWith('2025/26')
  })

  it('has the heading Cijfers van de spelers, without the season, and the card with the list of that season', async () => {
    const html = await render()

    expect(html).toContain('<h1 class="hf-heading-1">Cijfers van de spelers</h1>')
    expect(html).not.toContain('Cijfers van de spelers 2025/26</h1>')
    expect(html).toContain('<p>1 speler heeft gescoord</p>')
    expect(html).toContain('in het seizoen 2025/26, in de Eredivisie</caption>')
    expect(html).not.toContain('Alle doelpuntenmakers')
  })

  it('has a heading for the link of the bar, with the id the link goes to', async () => {
    const ids = [...(await render()).matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => `#${id}`)

    expect(playerFiguresShortcuts.map(({ href }) => href)).toEqual(ids)
  })

  describe('the picker', () => {
    it('is in the toolbar after the heading, with the route of the figures, and has the season of the page chosen', async () => {
      const html = await render()
      const options = [...html.matchAll(/<option value="([^"]+)"( selected="")?>([^<]+)<\/option>/g)].map(
        ([, value, selected, label]) => [value, label, selected !== undefined],
      )

      expect(html).toMatch(
        /<h1 class="hf-heading-1">Cijfers van de spelers<\/h1><\/div><div class="hf-page-toolbar"[^>]*><form [^>]*aria-label="Seizoen kiezen"/,
      )
      expect(html).toContain('action="/spelers/cijfers/kies"')
      expect(options).toEqual([
        ['alle', 'Alle seizoenen', false],
        ['2026-27', '2026/27', false],
        ['2025-26', '2025/26', true],
        ['2024-25', '2024/25', false],
      ])
    })
  })

  describe('an address that is no page', () => {
    it.each(['2025-27', '2025-2026', '2025/26', 'seizoen', '25-26', '2025-26x', 'kies2'])(
      'is "niet gevonden" for %s, without asking for data of a season or a player of that name',
      async (seizoen) => {
        expect(await digestOf(render(seizoen))).toContain('404')
        expect(getMatchData).not.toHaveBeenCalled()
      },
    )

    it('is "niet gevonden" for a season that has no matches in the database, without asking for its data', async () => {
      expect(await digestOf(render('2010-11'))).toContain('404')
      expect(getMatchData).not.toHaveBeenCalled()
    })

    it('is "niet gevonden" for a season that has not begun, which getMatchSeasons leaves out', async () => {
      expect(await digestOf(render('2027-28'))).toContain('404')
      expect(getMatchData).not.toHaveBeenCalled()
    })

    it('sends the current season to /spelers/cijfers, for a season to have one address', async () => {
      const digest = await digestOf(render('2026-27'))

      expect(digest).toContain('NEXT_REDIRECT')
      expect(digest).toContain('/spelers/cijfers;')
      expect(digest).not.toContain('308')
      expect(getMatchData).not.toHaveBeenCalled()
    })
  })

  describe('the card Cijfers van de fans', () => {
    const rated = (season: string) => ({
      figures: [{ counting: 9, name: 'Speler A', old: false, playerId: 1, ratings: 100, season, total: 700 }],
      oldRatings: [],
      overSeasons: new Set<string>(),
    })

    beforeEach(() => {
      vi.stubEnv('FANS_ACCOUNTS', 'on')
      vi.stubEnv('FANS_UITBLINKER', 'on')
    })

    it('shows the ranking of the season of the page, also for an old address with ?seizoen=', async () => {
      vi.mocked(ratingFigures).mockResolvedValue(rated('2025/26'))

      const page = await SeasonPlayerFiguresPage({
        ...params('2025-26'),
        searchParams: Promise.resolve({ seizoen: '2024-25' }),
      })
      const html = renderToStaticMarkup(page)

      expect(html).toContain('Seizoen 2025/26, de spelers')
      expect(html).toContain('Speler A')
    })

    it('says there was no election for a season without ratings, and shows no other season', async () => {
      vi.mocked(ratingFigures).mockResolvedValue(rated('2026/27'))

      const html = await render()

      expect(html).toContain('Geen verkiezing in 2025/26')
      expect(html).not.toContain('dit seizoen')
      expect(html).not.toContain('Speler A')
    })

    it('names the season where a card has nothing to show, and never says "dit seizoen" or "nog" about it', async () => {
      vi.mocked(ratingFigures).mockResolvedValue(rated('2026/27'))
      vi.mocked(getSeasonReportFigures).mockResolvedValue({
        known: 0,
        maxMinutes: 0,
        played: 1,
        players: [],
        seasonHasReports: true,
      })

      const text = (await render()).replaceAll(/<[^>]*>/g, ' ')

      for (const sentence of [
        'Geen verkiezing in 2025/26',
        'Van 2025/26 kennen we geen doelpunten per linie van alle competities.',
        'In de verslagen van 2025/26 staat geen assist.',
        'In de verslagen van 2025/26 staan geen minuten.',
        'In 2025/26 scoorde geen invaller.',
        'In de verslagen van 2025/26 staan geen spelers.',
      ]) {
        expect(text).toContain(sentence)
      }
      expect(text).not.toMatch(/dit seizoen|\bnog\b|straks/i)
    })
  })

  it('shows the error page, in the HTML, when the database cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getMatchSeasons).mockRejectedValue(new Error('connect ECONNREFUSED'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/spelers/cijfers/2025-26"')
    expect(error).toHaveBeenCalledOnce()
  })
})

describe('the title, description and canonical address of a season of the figures of the players', () => {
  const metadataOf = (seizoen: string) => generateMetadata({ params: Promise.resolve({ seizoen }) })

  it('names the season in the title, which the heading does not, and has the address of the season as the canonical address', async () => {
    const metadata = await metadataOf('2025-26')

    expect(metadata.title).toBe('Cijfers van de spelers 2025/26')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/spelers/cijfers/2025-26')
    expect(metadata.openGraph?.url).toBe('https://sc.heerenveen.org/spelers/cijfers/2025-26')
    expect(metadata.description).toContain('2025/26')
    expect(metadata.description).not.toContain('dit seizoen')
  })

  it('is noindex on the error page, as /spelers/cijfers is', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getMatchSeasons).mockRejectedValue(new Error('down'))

    expect(await metadataOf('2025-26')).toEqual({ robots: { index: false }, title: 'Er ging iets mis' })
  })
})
