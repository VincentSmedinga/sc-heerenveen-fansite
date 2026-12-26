import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { withoutIcons } from '#src/without-icons'

import YearWinnersPage, { generateMetadata } from './page'

const { findFirstRatedMatch, highestGradeRows, ratingFigures, seasonsCredit } = vi.hoisted(() => ({
  findFirstRatedMatch: vi.fn(),
  highestGradeRows: vi.fn(),
  ratingFigures: vi.fn(),
  seasonsCredit: vi.fn(),
}))

vi.mock('#src/fans/season-ratings', async (importOriginal) => ({ ...(await importOriginal<object>()), ratingFigures }))
vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/all-seasons-credit', () => ({ seasonsCredit }))
vi.mock('#src/fans/highest-grades', () => ({ highestGradeRows }))
vi.mock('#src/fans/rating', () => ({ findFirstRatedMatch }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
}))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-22T12:00:00Z'))
  ratingFigures.mockReset()
  findFirstRatedMatch.mockReset()
  findFirstRatedMatch.mockResolvedValue(undefined)
  highestGradeRows.mockReset()
  highestGradeRows.mockResolvedValue([])
  ratingFigures.mockResolvedValue({
    figures: [],
    oldRatings: [{ average: 7.1, name: 'Speler A', playerId: null, season: '2000/01' }],
    overSeasons: new Set(['2000/01']),
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

describe('the page Útblinker van het jaar', () => {
  it('says from which day the matches of the running season count, and only for that season', async () => {
    findFirstRatedMatch.mockResolvedValue({ matchDate: '2027-01-09', season: '2026/27' })

    expect(renderToStaticMarkup(await YearWinnersPage())).toContain(
      'Dit seizoen tellen de wedstrijden vanaf 9 januari 2027.',
    )

    findFirstRatedMatch.mockResolvedValue({ matchDate: '2027-08-08', season: '2027/28' })

    expect(renderToStaticMarkup(await YearWinnersPage())).not.toContain('tellen de wedstrijden vanaf')
  })

  it('has the card "Hoogste cijfers" above the cards of the seasons, and none without grades', async () => {
    expect(renderToStaticMarkup(await YearWinnersPage())).not.toContain('Hoogste cijfers')

    highestGradeRows.mockResolvedValue([
      {
        average: 9.2,
        count: 24,
        extraTime: false,
        goalsAgainst: 0,
        goalsFor: 1,
        home: true,
        href: undefined,
        matchDate: '2004-11-25',
        name: 'Testspeler',
        neutral: false,
        opponent: 'Testclub',
        penaltiesAgainst: null,
        penaltiesFor: null,
        place: 1,
        playerName: { surname: 'Testspeler' },
        season: '2004/05',
      },
    ])
    const html = withoutIcons(renderToStaticMarkup(await YearWinnersPage()))

    expect(html.indexOf('Hoogste cijfers')).toBeGreaterThan(0)
    expect(html.indexOf('Hoogste cijfers')).toBeLessThan(html.indexOf('Seizoen 2026/27'))
    // The season of the grade is in the credit, after the running season and those of the
    // winners.
    const seasons = ['2026/27', '2026/27', '2000/01', '2004/05']

    expect(seasonsCredit).toHaveBeenLastCalledWith({ seasons, squadSeasons: seasons })
  })

  it('has no such line while the first match is not in the data', async () => {
    expect(renderToStaticMarkup(await YearWinnersPage())).not.toContain('tellen de wedstrijden vanaf')
  })

  it('has one h1, a card for the running season and for the winner that the season rating gives, with the best one in a soft card', async () => {
    const html = renderToStaticMarkup(await YearWinnersPage())

    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(html).toContain('Na het seizoen')
    expect(html).toContain('Speler A')
    expect(html.indexOf('Seizoen 2026/27')).toBeLessThan(html.indexOf('Seizoen 2000/01'))
    expect(html).not.toContain('<table')
    expect(html).toContain('Deze spelers kregen van jullie de hoogste gemiddelde cijfers:')
    expect(html).toContain('Útblinker van de útblinkers')
    expect(html).not.toContain('Útblinker van de Útblinkers')
    expect(html).not.toContain('hf-card-strong')
    expect(html.match(/hf-card-soft/g)).toHaveLength(1)
    expect(html).toContain('Tot 2006/07: cijfers van bezoekers van de Fansite.')
  })

  it('shows nothing but the running season while no season has ratings', async () => {
    ratingFigures.mockResolvedValue({ figures: [], oldRatings: [], overSeasons: new Set() })
    const html = renderToStaticMarkup(await YearWinnersPage())

    expect(html).toContain('Na het seizoen')
    expect(html).not.toContain('Seizoen 2000/01')
    expect(html).not.toContain('Útblinker van de útblinkers')
    expect(html).not.toContain('hf-card-soft')
  })

  it('starts with the link back to Útblinker, before the heading', async () => {
    const html = renderToStaticMarkup(await YearWinnersPage())

    expect(html).toMatch(/^<main[^>]*><div class="hf-page-back"[^>]*><p><a href="\/fans\/utblinker"/)
    expect(withoutIcons(html)).toContain('<a href="/fans/utblinker">Útblinker</a>')
    expect(html.indexOf('href="/fans/utblinker"')).toBeLessThan(html.indexOf('<h1'))
  })

  it('is not indexed', () => {
    expect(generateMetadata()).toMatchObject({ robots: { index: false } })
  })
})
