import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Shortcuts from '#src/app/@shortcuts/spelers/speeltijd/[seizoen]/page'
import { expectShortcuts } from '#src/expect-shortcuts'
import { ratingFigures, type RatingFigures } from '#src/fans/season-ratings'
import { getMatchData, getMatchSeasons, getReportSeasons, getSeasonFormations } from '#src/matches'
import { getSeasonReportFigures } from '#src/season-report-figures'
import { matchData } from '#src/test-matches'
import { figuresData, noReports } from '#src/test-report-figures'
import { withoutIcons } from '#src/without-icons'

import SeasonPlayerPlayingTimePage, { generateMetadata } from './page'

// Only the queries are replaced: the page, its counting and its cards are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getMatchData: vi.fn(),
  getMatchSeasons: vi.fn(),
  getReportSeasons: vi.fn(),
  getSeasonFormations: vi.fn(),
}))
vi.mock('#src/season-report-figures', () => ({ getSeasonReportFigures: vi.fn(), seasonHasReports: vi.fn() }))
vi.mock('#src/fans/season-ratings', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ratingFigures: vi.fn(),
}))

// The afternoon of Friday 23 October 2026 in the Netherlands, in the season 2026/27.
const now = new Date('2026-10-23T13:40:00Z')

const played = matchData.matches.find((item) => item.status === 'played')!

type SearchParams = Record<string, string | string[] | undefined>

const earlier = (season: string) => ({
  ...matchData,
  matches: [{ ...played, goals: [] as PublicMatch['goals'] }],
  season,
})

const rating = (season: string, playerId: number, name: string, average: number) => ({
  counting: 9,
  name,
  old: season < '2007/08',
  playerId,
  ratings: 200,
  season,
  total: average * 200,
})
const ratings: RatingFigures = {
  figures: [rating('2026/27', 1, 'Speler A', 7.25), rating('2005/06', 2, 'Speler D', 6.9)],
  oldRatings: [],
  overSeasons: new Set(),
}

const page = (seizoen: string, searchParams: SearchParams = {}) =>
  SeasonPlayerPlayingTimePage({ params: Promise.resolve({ seizoen }), searchParams: Promise.resolve(searchParams) })

const render = async (seizoen: string, searchParams?: SearchParams) =>
  withoutIcons(renderToStaticMarkup(await page(seizoen, searchParams)))

/** The ids of the headings of level 2, which are the cards, in the order of the page. */
const cardsOf = (html: string) => [...html.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id)

/** The text of a card, from its heading to the next card, without the markup. */
const cardText = (html: string, id: string) => {
  const start = html.indexOf(`aria-labelledby="${id}"`)
  const next = html.indexOf('aria-labelledby=', start + 1)

  return html
    .slice(start, next === -1 ? undefined : next)
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()
}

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
  vi.mocked(getMatchData).mockImplementation(async (season = '') => earlier(season))
  vi.mocked(getMatchSeasons).mockReset()
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2005/06', '2004/05'])
  vi.mocked(getReportSeasons).mockReset()
  vi.mocked(getReportSeasons).mockResolvedValue(['2005/06', '2026/27'])
  vi.mocked(getSeasonReportFigures).mockReset()
  vi.mocked(getSeasonReportFigures).mockResolvedValue(figuresData)
  vi.mocked(getSeasonFormations).mockReset()
  vi.mocked(getSeasonFormations).mockResolvedValue([])
  vi.mocked(ratingFigures).mockReset()
  vi.mocked(ratingFigures).mockResolvedValue(ratings)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /spelers/speeltijd/<season>', () => {
  it('has the cards of Speeltijd for a season with reports, with the season on the image and in the captions', async () => {
    const html = await render('2005-06')

    expect(cardsOf(html)).toEqual([
      'speeltijd-per-speler',
      'cijfers-van-supporters',
      'minuten',
      'doelmannen',
      'kaarten',
      'negentig-minuten',
      'starters',
      'finishers',
    ])
    expect(getSeasonReportFigures).toHaveBeenCalledWith('2005/06', 'all')
    expect(html).toContain('in het seizoen 2005/06')
    // A season that is over names itself on the image of each card that has one.
    expect(html).toContain('data-hf-card-share')
  })

  it('names the season on the cards of a season that is over, and not "nog", when they have nothing to show', async () => {
    vi.mocked(getSeasonReportFigures).mockResolvedValue({ ...figuresData, players: [] })

    const html = await render('2005-06')

    expect(cardText(html, 'speeltijd-per-speler')).toContain('In de wedstrijdgegevens van 2005/06 staan geen spelers.')
    expect(cardText(html, 'minuten')).toContain('In de wedstrijdgegevens van 2005/06 staan geen minuten.')
    expect(cardText(html, 'finishers')).toContain('In 2005/06 viel niemand in.')
    expect(html).not.toContain('Nog niemand')
  })

  it('has the card Cijfers van de fans only for a season that has ratings', async () => {
    const withRatings = await render('2005-06')
    const withoutRatings = await render('2004-05')

    expect(cardText(withRatings, 'cijfers-van-supporters')).toContain('Speler D')
    expect(cardText(withRatings, 'cijfers-van-supporters')).not.toContain('Speler A')
    expect(cardsOf(withoutRatings)).not.toContain('cijfers-van-supporters')
    expect(cardsOf(withoutRatings)).toContain('speeltijd-per-speler')
  })

  it('has the sentence and the two ways on for a season without a report', async () => {
    vi.mocked(getSeasonReportFigures).mockResolvedValue(noReports)

    const html = await render('2004-05')

    expect(html).toContain('Van 2004/05 hebben we geen opstellingen of minuten.')
    expect(html).toContain('<a href="/spelers/doelpunten/2004-05">Doelpunten van 2004/05</a>')
    // The latest season with line-ups is the current one, which is the base address.
    expect(html).toContain('<a href="/spelers/speeltijd">Speeltijd van 2026/27</a>')
    expect(cardsOf(html)).toEqual([])
  })

  it('names the theme and the season in the title, with the address of the season as the canonical one', async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ seizoen: '2005-06' }) })

    expect(metadata.title).toBe('Speeltijd 2005/06')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/spelers/speeltijd/2005-06')
    expect(metadata.description).toContain('2005/06')
    expect(metadata.description!.length).toBeLessThanOrEqual(160)
  })

  it('is the page "niet gevonden" for all seasons, which this page does not have', async () => {
    expect(await digestOf(render('alle'))).toContain('404')
  })

  it.each(['onzin', '2099-00', '2025-27'])('is the page "niet gevonden" for %j', async (seizoen) => {
    expect(await digestOf(render(seizoen))).toContain('404')
  })

  it('is the page "niet gevonden" for a choice of competition that is not known or is given twice', async () => {
    expect(await digestOf(render('2005-06', { competitie: 'onzin' }))).toContain('404')
    expect(await digestOf(render('2005-06', { competitie: ['beker', 'beker'] }))).toContain('404')
  })

  it('sends the current season to /spelers/speeltijd, which is its address', async () => {
    expect(await digestOf(render('2026-27'))).toContain('/spelers/speeltijd')
  })
})

describe('the card Formaties on Speeltijd (#2704)', () => {
  const formation = (name: string, competition: 'Eredivisie' | 'KNVB Beker' = 'Eredivisie') => ({
    competition,
    formation: name,
    goalsAgainst: 0,
    goalsFor: 2,
    penaltiesAgainst: null,
    penaltiesFor: null,
  })

  beforeEach(() => {
    vi.mocked(getSeasonFormations).mockResolvedValue([formation('4-3-3')])
  })

  it('stands in the wide column, white, before Cijfers van de fans, and the column says so', async () => {
    const html = await render('2005-06')

    expect(cardsOf(html).slice(0, 3)).toEqual(['speeltijd-per-speler', 'formaties', 'cijfers-van-supporters'])
    expect(html).toContain('<section class="hf-card" aria-labelledby="formaties">')
    expect(html).toContain('aria-label="De speeltijd per speler, de formaties en de cijfers van de fans"')
    expect(cardText(html, 'formaties')).toContain('4-3-3')
  })

  it('stands under the sentence in a season without a report', async () => {
    vi.mocked(getSeasonReportFigures).mockResolvedValue(noReports)

    const html = await render('2004-05')

    expect(cardsOf(html)).toEqual(['formaties'])
    expect(html).toContain('aria-label="De formaties"')
    expect(html.indexOf('hebben we geen opstellingen of minuten')).toBeLessThan(html.indexOf('id="formaties"'))
    expect(html).toContain('hf-sources-disclosure')
  })

  it('follows the choice of competition, and is left out when the choice has no formation', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...earlier('2005/06'),
      matches: [
        { ...played, competition: 'Eredivisie' },
        { ...played, competition: 'KNVB Beker' },
      ],
    })
    vi.mocked(getSeasonFormations).mockResolvedValue([formation('3-5-2', 'KNVB Beker')])

    expect(cardsOf(await render('2005-06', { competitie: 'beker' }))).toContain('formaties')
    expect(cardsOf(await render('2005-06', { competitie: 'eredivisie' }))).not.toContain('formaties')
  })

  it('is left out, and the page stays, when the formations cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getSeasonFormations).mockRejectedValue(new Error('down'))

    const html = await render('2005-06')

    expect(cardsOf(html)).toContain('speeltijd-per-speler')
    expect(cardsOf(html)).not.toContain('formaties')
    expect(error).toHaveBeenCalledWith('Could not read the formations for /spelers/speeltijd: down')
  })
})

describe('the bar "Op deze pagina:" of another season', () => {
  it('follows the cards of the season', async () => {
    const bar = await Shortcuts({ params: Promise.resolve({ seizoen: '2005-06' }), searchParams: Promise.resolve({}) })

    expect(expectShortcuts(bar, await render('2005-06'))).toBe(8)
  })

  it('counts the cards of the chosen competition', async () => {
    const bar = await Shortcuts({
      params: Promise.resolve({ seizoen: '2005-06' }),
      searchParams: Promise.resolve({ competitie: 'beker' }),
    })

    expect(expectShortcuts(bar, await render('2005-06', { competitie: 'beker' }))).toBe(8)
  })
})
