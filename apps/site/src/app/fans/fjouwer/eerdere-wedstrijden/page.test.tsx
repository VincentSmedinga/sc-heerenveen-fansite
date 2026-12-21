import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { FourRanking } from '#src/fans/fjouwer-ranking'

import EarlierMatchesPage from './page'

const { currentSupporter, supporterFours } = vi.hoisted(() => ({
  currentSupporter: vi.fn(),
  supporterFours: vi.fn(),
}))

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/fans/require-supporter', () => ({ currentSupporter }))
vi.mock('#src/fans/fjouwer-points', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  supporterFours,
}))
vi.mock('#src/fans/fjouwer-ranking', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  rankedSeasons: () => Promise.resolve(['2026/27']),
  seasonRanking: () => Promise.resolve(ranking),
}))
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`redirect to ${url}`)
  },
}))
vi.mock('#src/app/fans/inloggen/PageLogIn', () => ({
  PageLogIn: ({ message }: { message: string }) => <p>{message}</p>,
}))

const ranking: FourRanking = {
  hidden: new Map(),
  matchCount: 2,
  rows: [{ matches: 2, place: 2, screenName: 'fan7', supporterId: 7, total: 190 }],
}

const four = (id: number, matchDate: string) => ({
  match: {
    clubSlug: 'fortuna-sittard',
    competition: 'Eredivisie',
    dateText: null,
    goalsAgainst: 0,
    goalsFor: 3,
    home: true,
    id,
    kickoffAt: new Date(`${matchDate}T19:00:00Z`),
    matchDate,
    opponent: 'Fortuna Sittard',
    round: 'Speelronde 14',
    season: '2026/27',
    status: 'played',
  },
  names: ['Wiersma'],
  ready: true,
  rows: [{ counted: true, name: 'Wiersma', points: { total: 12 }, summary: 'Doelpunt' }],
  total: 12,
})

const render = async () => renderToStaticMarkup(await EarlierMatchesPage())

beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers({ now: new Date('2026-11-25T12:00:00Z'), toFake: ['Date'] })
  currentSupporter.mockResolvedValue({ disabledAt: null, id: 7 })
  supporterFours.mockResolvedValue([])
})

describe('the page Eerdere wedstrijden', () => {
  it('has the link back to Fjouwer, the heading, the earlier matches, the points and the rules', async () => {
    supporterFours.mockResolvedValue([four(3, '2026-11-21'), four(2, '2026-11-14'), four(1, '2026-11-07')])

    const html = await render()

    expect(html).toMatch(/<h1[^>]*>Eerdere wedstrijden<\/h1>/)
    expect(html).toContain('href="/fans/fjouwer"')
    expect(html.match(/hf-prediction-list-item/g)).toHaveLength(2)
    expect(html).toContain('Wiersma 12')
    expect(html).toContain('190')
    expect(html).toMatch(/<h2[^>]*>Spelregels<\/h2>/)
    expect(html).not.toMatch(/<h2[^>]*>Stand<\/h2>/)
  })

  it('leaves out the last match, which stays on the page of the game', async () => {
    supporterFours.mockResolvedValue([four(3, '2026-11-21')])

    expect(await render()).toContain('Je hebt nog geen eerdere wedstrijd met een vier')
  })

  it('gives a visitor the way in and no points, and the rules', async () => {
    currentSupporter.mockResolvedValue(undefined)

    const html = await render()

    expect(html).toContain('Log in om je eerdere wedstrijden te zien.')
    expect(html).not.toContain('Je punten')
    expect(supporterFours).not.toHaveBeenCalled()
    expect(html).toMatch(/<h2[^>]*>Spelregels<\/h2>/)
  })

  it('sends a blocked account to the page that says so', async () => {
    currentSupporter.mockResolvedValue({ disabledAt: new Date(), id: 7 })

    await expect(render()).rejects.toThrow('redirect to')
  })

  it('is not indexed', async () => {
    const { generateMetadata } = await import('./page')

    expect(generateMetadata()).toMatchObject({ robots: { follow: false, index: false } })
  })
})
