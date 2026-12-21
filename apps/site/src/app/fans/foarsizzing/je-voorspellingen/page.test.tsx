import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import PredictionsPage from './page'

const { requireSupporter, scoredPredictions, seasonRanking } = vi.hoisted(() => ({
  requireSupporter: vi.fn(),
  scoredPredictions: vi.fn(),
  seasonRanking: vi.fn(),
}))

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/fans/require-supporter', () => ({ requireSupporter }))
vi.mock('#src/fans/prediction-ranking', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  seasonRanking,
}))
vi.mock('#src/fans/prediction-results', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  scoredPredictions,
}))

const s = (home: number, away: number) => ({ away, home })
const part = (exact: boolean, outcome: boolean, goals: 'away' | 'home' | undefined, points: number) => ({
  exact,
  goals,
  outcome,
  points,
})

const predicted = (id: number, season: string, matchDate: string) => ({
  guess: { fullTime: s(4, 1), halfTime: s(1, 0) },
  match: {
    clubSlug: 'fortuna-sittard',
    competition: 'Eredivisie',
    dateText: null,
    goalsAgainst: 0,
    goalsFor: 3,
    home: true,
    id,
    kickoffAt: new Date(`${matchDate}T19:45:00Z`),
    matchDate,
    opponent: 'Fortuna Sittard',
    round: 'Speelronde 12',
    season,
    state: 'played',
  },
  points: { fullTime: part(false, true, undefined, 10), halfTime: part(true, true, undefined, 10), total: 20 },
  result: { fullTime: s(3, 0), halfTime: s(1, 0) },
})

const render = async (searchParams: Record<string, string> = {}) =>
  renderToStaticMarkup(await PredictionsPage({ searchParams: Promise.resolve(searchParams) }))

beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers({ now: new Date('2026-11-25T12:00:00Z'), toFake: ['Date'] })
  requireSupporter.mockResolvedValue({ supporterId: 7 })
  scoredPredictions.mockResolvedValue([predicted(5, '2026/27', '2026-11-21')])
  seasonRanking.mockResolvedValue({
    counted: 1,
    matchCount: 1,
    rows: [{ average: 20, count: 1, place: 3, screenName: 'fan7', supporterId: 7, total: 165 }],
  })
})

describe('the page "Je voorspellingen"', () => {
  it('sends a visitor without a session to log in, and comes back here', async () => {
    requireSupporter.mockRejectedValue(new Error('redirect'))

    await expect(render()).rejects.toThrow('redirect')
    expect(requireSupporter).toHaveBeenCalledWith({ from: '/fans/foarsizzing/je-voorspellingen' })
  })

  it('has the way back, the heading, a block for each match and the cards beside it', async () => {
    const html = await render()

    expect(html).toContain('href="/fans/foarsizzing"')
    expect(html).toMatch(/<h1[^>]*>Je voorspellingen<\/h1>/)
    expect(html).toContain('sc Heerenveen – Fortuna Sittard')
    expect(html).toContain('>Je punten</h2>')
    expect(html).toContain('165')
    expect(html).toContain('>Zo lees je het</h2>')
    expect(html).toContain('>Spelregels</h2>')
    expect(html.indexOf('>Je punten</h2>')).toBeLessThan(html.indexOf('>Zo lees je het</h2>'))
    expect(html.indexOf('>Zo lees je het</h2>')).toBeLessThan(html.indexOf('>Spelregels</h2>'))
  })

  it('says for Rust and for Eind how it went, in words', async () => {
    const html = await render()

    expect(html).toContain('Alles goed')
    expect(html).toContain('Uitslag goed')
  })

  it('shows this season, and the link to the other seasons when there are any', async () => {
    scoredPredictions.mockResolvedValue([predicted(5, '2026/27', '2026-11-21'), predicted(2, '2025/26', '2026-03-01')])

    const html = await render()

    expect(html).toContain('za 21 november')
    expect(html).not.toContain('za 1 maart')
    expect(html).toContain('href="/fans/foarsizzing/je-voorspellingen?alle=ja"')
  })

  it('shows every season with ?alle=ja, and the link back to this one', async () => {
    scoredPredictions.mockResolvedValue([predicted(5, '2026/27', '2026-11-21'), predicted(2, '2025/26', '2026-03-01')])

    const html = await render({ alle: 'ja' })

    expect(html).toContain('za 21 november')
    expect(html).toContain('zo 1 maart')
    expect(html).toMatch(/<a href="\/fans\/foarsizzing\/je-voorspellingen">Alleen dit /)
  })

  it('has no link to other seasons when there are none', async () => {
    expect(await render()).not.toContain('alle=ja')
  })

  it('says there is nothing yet, with no list, when no prediction has a result', async () => {
    scoredPredictions.mockResolvedValue([])

    const html = await render()

    expect(html).toContain('Nog geen voorspelling met een uitslag.')
  })
})
