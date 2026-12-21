import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Ranking } from '#src/fans/prediction-ranking'

import PredictionPage from './page'

const { currentSupporter, matchRanking, rankedMatches, scoredPredictions, seasonRanking } = vi.hoisted(() => ({
  currentSupporter: vi.fn(),
  matchRanking: vi.fn(),
  rankedMatches: vi.fn(),
  scoredPredictions: vi.fn(),
  seasonRanking: vi.fn(),
}))

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/fans/require-supporter', () => ({ currentSupporter }))
vi.mock('#src/fans/game-figures', () => ({
  predictionFigures: () => Promise.resolve({ archive: 17_119, season: 6 }),
}))
vi.mock('#src/fans/prediction', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  findPrediction: () => Promise.resolve(undefined),
  predictionMatches: () => Promise.resolve({ started: undefined, upcoming: [] }),
}))
vi.mock('#src/fans/prediction-ranking', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  matchRanking,
  rankedMatches,
  seasonRanking,
}))
vi.mock('#src/fans/prediction-results', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  crowdFigures: () => Promise.resolve({ average: 18.4, count: 54, exact: 2, outcome: 3 }),
  scoredPredictions,
}))
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`redirect to ${url}`)
  },
}))

const row = (supporterId: number, place: number, total: number) => ({
  average: 10,
  count: 3,
  place,
  screenName: `fan${supporterId}`,
  supporterId,
  total,
})
const season: Ranking = { counted: 2, matchCount: 3, rows: [row(1, 1, 184), row(7, 2, 165)] }
const round: Ranking = { counted: 2, matchCount: 1, rows: [row(1, 1, 30), row(7, 2, 25)] }

const render = async () => renderToStaticMarkup(await PredictionPage({ searchParams: Promise.resolve({}) }))
const order = (html: string, names: string[]) =>
  names
    .map((name) => [name, html.indexOf(`>${name}</h2>`)] as const)
    .filter(([, place]) => place >= 0)
    .toSorted(([, one], [, other]) => one - other)
    .map(([name]) => name)

beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers({ now: new Date('2026-11-25T12:00:00Z'), toFake: ['Date'] })
  currentSupporter.mockResolvedValue(undefined)
  matchRanking.mockResolvedValue(round)
  rankedMatches.mockResolvedValue([
    {
      away: 'Fortuna Sittard',
      awayGoals: 0,
      home: 'sc Heerenveen',
      homeGoals: 3,
      id: 5,
      matchDate: '2026-11-21',
      season: '2026/27',
    },
  ])
  scoredPredictions.mockResolvedValue([])
  seasonRanking.mockResolvedValue(season)
})

describe('the cards beside Prognose', () => {
  it('has "In cijfers" and then "Spelregels" for a visitor, with the figures as they are', async () => {
    const html = await render()

    expect(order(html, ['In cijfers', 'Vorige ronde', 'Stand', 'Spelregels'])).toEqual(['In cijfers', 'Spelregels'])
    expect(html).toContain('>6<')
    expect(html).toContain('fans voorspelden dit seizoen')
    expect(html).toContain('17.119')
    expect(html).toContain('voorspellingen in het archief van de Fansite, 2001 tot 2007')
    expect(html).not.toContain('Je punten')
  })

  it('has the points, the last round, the ranking and the rules for a supporter', async () => {
    currentSupporter.mockResolvedValue({ disabledAt: null, id: 7, remindByEmail: false })

    const html = await render()

    expect(order(html, ['Je punten', 'Vorige ronde', 'Stand', 'Spelregels', 'In cijfers'])).toEqual([
      'Je punten',
      'Vorige ronde',
      'Stand',
      'Spelregels',
    ])
    // Each card beside the game keeps the colour and the drawing of the game.
    expect(html.match(/hf-card-game-prognose/gu)?.length).toBeGreaterThanOrEqual(4)
    // The season points and the place come from the ranking of the season.
    expect(html).toContain('165')
    expect(html).toContain('2e')
    // The last round: the match, how everybody did, and the points of this fan with a plus.
    expect(html).toContain('sc Heerenveen 3–0 Fortuna Sittard')
    expect(html).toContain('2 fans hadden de eindstand precies goed.')
    expect(html).toContain('Jij kreeg +25 punten.')
    // The best of the match, as a table.
    expect(html).toContain('Beste voorspellers bij sc Heerenveen tegen Fortuna Sittard')
    // Without predictions of their own there is no link to them.
    expect(html).not.toContain('Al je ')
    // The column "Ronde" of the ranking has the points of the same round.
    expect(html).toContain('+30')
  })

  it('has no "Vorige ronde" before a match has a result', async () => {
    currentSupporter.mockResolvedValue({ disabledAt: null, id: 7, remindByEmail: false })
    rankedMatches.mockResolvedValue([])

    const html = await render()

    expect(html).not.toContain('Vorige ronde')
    expect(order(html, ['Je punten', 'Stand', 'Spelregels'])).toEqual(['Je punten', 'Stand', 'Spelregels'])
  })
})
