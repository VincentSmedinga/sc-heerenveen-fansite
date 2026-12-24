import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { FourRanking } from '#src/fans/fjouwer-ranking'

import Shortcuts from '#src/app/@shortcuts/fans/fjouwer/page'
import { expectShortcuts } from '#src/expect-shortcuts'

import FjouwerPage from './page'

const { cachedStanding, currentSupporter, supporterFours } = vi.hoisted(() => ({
  cachedStanding: vi.fn(),
  currentSupporter: vi.fn(),
  supporterFours: vi.fn(),
}))

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/fans/require-supporter', () => ({ currentSupporter }))
// The figure of this season, which a test can change.
const counted = vi.hoisted(() => ({ season: 3 }))
vi.mock('#src/fans/game-figures', () => ({ fourFigures: () => Promise.resolve({ season: counted.season }) }))
vi.mock('#src/fans/fjouwer', () => ({
  fjouwerMatch: () => Promise.resolve(undefined),
  fjouwerSquad: () => Promise.resolve([]),
  fjouwerState: () => Promise.resolve({}),
}))
vi.mock('#src/fans/fjouwer-points', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  cachedStanding,
  seasonPoints: () => Promise.resolve(new Map()),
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

const row = (supporterId: number, place: number, total: number) => ({
  matches: 2,
  place,
  screenName: `fan${supporterId}`,
  supporterId,
  total,
})
const ranking: FourRanking = { hidden: new Map(), matchCount: 2, rows: [row(1, 1, 210), row(7, 2, 190)] }
const lastFour = {
  match: {
    clubSlug: 'fortuna-sittard',
    competition: 'Eredivisie',
    dateText: null,
    goalsAgainst: 0,
    goalsFor: 3,
    home: true,
    id: 5,
    kickoffAt: new Date('2026-11-21T19:00:00Z'),
    matchDate: '2026-11-21',
    opponent: 'Fortuna Sittard',
    round: 'Speelronde 14',
    season: '2026/27',
    status: 'played',
  },
  names: ['Wiersma'],
  ready: true,
  rows: [{ counted: true, name: 'Wiersma', points: { total: 12 }, summary: 'Doelpunt' }],
  total: 12,
}

const render = async () => renderToStaticMarkup(await FjouwerPage())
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
  supporterFours.mockResolvedValue([])
  cachedStanding.mockResolvedValue({ counted: 2, places: new Map([[7, { place: 2, points: 40 }]]) })
})

describe('the cards beside Fjouwer', () => {
  it('has "In cijfers" and then "Spelregels" for a visitor, with no archive figure', async () => {
    const html = await render()

    expect(order(html, ['In cijfers', 'Vorige ronde', 'Stand', 'Spelregels'])).toEqual(['In cijfers', 'Spelregels'])
    expect(html).toContain('fans kozen dit seizoen hun vier')
    expect(html).toContain('>Nieuw<')
    expect(html).not.toContain('het archief van de Fansite')
    expect(html).not.toContain('Je punten')
  })

  it('has the points, the last round, the ranking and the rules for a supporter', async () => {
    currentSupporter.mockResolvedValue({ disabledAt: null, id: 7 })
    supporterFours.mockResolvedValue([lastFour])

    const html = await render()

    expect(order(html, ['Je punten', 'Vorige ronde', 'Stand', 'Spelregels', 'In cijfers'])).toEqual([
      'Je punten',
      'Vorige ronde',
      'Stand',
      'Spelregels',
    ])
    expect(html).toContain('190')
    expect(html).toContain('2e')
    expect(html).toContain('Wiersma')
    expect(html).toContain('+40')
  })

  it('has no "Vorige ronde" without a four of a match that has been played', async () => {
    currentSupporter.mockResolvedValue({ disabledAt: null, id: 7 })

    const html = await render()

    expect(html).not.toContain('Vorige ronde')
    expect(order(html, ['Je punten', 'Stand', 'Spelregels'])).toEqual(['Je punten', 'Stand', 'Spelregels'])
  })
})

describe('the link to the earlier matches', () => {
  const earlier = { ...lastFour, match: { ...lastFour.match, id: 4 } }

  it('is in the card "Vorige ronde" when there is an earlier match with a finished report', async () => {
    currentSupporter.mockResolvedValue({ disabledAt: null, id: 7 })
    supporterFours.mockResolvedValue([lastFour, earlier])

    const html = await render()

    expect(html).toContain('href="/fans/fjouwer/eerdere-wedstrijden"')
    expect(html).not.toMatch(/<h2[^>]*>Eerdere wedstrijden<\/h2>/)
  })

  it('is not there without an earlier match', async () => {
    currentSupporter.mockResolvedValue({ disabledAt: null, id: 7 })
    supporterFours.mockResolvedValue([lastFour])

    expect(await render()).not.toContain('eerdere-wedstrijden')
  })
})

describe('the figure of this season in "In cijfers"', () => {
  it('counts the fans in the singular for one, and in the plural for none (#2352)', async () => {
    const usual = counted.season

    counted.season = 1
    expect(await render()).toContain('fan koos dit seizoen zijn vier')

    counted.season = 0
    expect(await render()).toContain('fans kozen dit seizoen hun vier')
    counted.season = usual
  })
})

describe('the bar "Op deze pagina:" of Fjouwer', () => {
  it('has none for a visitor, with fewer than five cards', async () => {
    expect(expectShortcuts(await Shortcuts(), await render())).toBeLessThan(5)
  })

  it('links to each card of a supporter, in the order of a phone', async () => {
    currentSupporter.mockResolvedValue({ disabledAt: null, id: 7 })
    supporterFours.mockResolvedValue([lastFour])

    expect(expectShortcuts(await Shortcuts(), await render())).toBeGreaterThanOrEqual(5)
  })
})
