import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Ranking } from '#src/fans/prediction-ranking'

import Shortcuts from '#src/app/@shortcuts/fans/foarsizzing/page'
import { expectShortcuts } from '#src/expect-shortcuts'

import PredictionPage from './page'

const { currentSupporter, matchRanking, predictionMatches, rankedMatches, scoredPredictions, seasonRanking } =
  vi.hoisted(() => ({
    currentSupporter: vi.fn(),
    matchRanking: vi.fn(),
    predictionMatches: vi.fn(),
    rankedMatches: vi.fn(),
    scoredPredictions: vi.fn(),
    seasonRanking: vi.fn(),
  }))

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/fans/require-supporter', () => ({ currentSupporter }))
// The figure of this season, which a test can change.
const counted = vi.hoisted(() => ({ season: 6 }))
vi.mock('#src/fans/game-figures', () => ({
  predictionFigures: () => Promise.resolve({ archive: 17_119, season: counted.season }),
}))
vi.mock('#src/fans/prediction', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  findPrediction: () => Promise.resolve(undefined),
  predictionMatches,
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

const render = async () => renderToStaticMarkup(await PredictionPage())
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
  predictionMatches.mockResolvedValue({ started: undefined, upcoming: [] })
  scoredPredictions.mockResolvedValue([])
  seasonRanking.mockResolvedValue(season)
})

describe('the cards beside Foarsizzing', () => {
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

const upcomingMatch = (id: number, opponent: string) => ({
  clubSlug: opponent.toLowerCase().replace(' ', '-'),
  competition: 'Eredivisie',
  dateText: null,
  home: true,
  id,
  kickoffAt: new Date(`2026-12-0${id}T15:45:00Z`),
  matchDate: `2026-12-0${id}`,
  opponent,
  round: `Speelronde ${10 + id}`,
  season: '2026/27',
  status: 'scheduled',
})

describe('the cards with the matches', () => {
  beforeEach(() => {
    predictionMatches.mockResolvedValue({
      started: undefined,
      upcoming: [upcomingMatch(1, 'FC Twente'), upcomingMatch(2, 'FC Utrecht'), upcomingMatch(3, 'Ajax')],
    })
  })

  it('has a card for the next match and one card with one form for the two after it', async () => {
    currentSupporter.mockResolvedValue({ disabledAt: null, id: 7 })

    const html = await render()

    expect(html).toContain('>Voorspel de volgende wedstrijd<')
    expect(html).not.toContain('Voorspel ook de wedstrijd daarna')
    expect(html.match(/>Voorspel alvast de wedstrijden daarna</g)).toHaveLength(1)
    expect(html.match(/Voorspelling opslaan/g)).toHaveLength(1)
    expect(html.match(/Voorspellingen opslaan/g)).toHaveLength(1)
    expect(html.match(/<form/g)).toHaveLength(2)
    expect(html).not.toContain('<details')
  })

  it('has only the first match for a visitor', async () => {
    const html = await render()

    expect(html).toContain('>Voorspel de volgende wedstrijd<')
    expect(html).not.toContain('Voorspel alvast')
    expect(html).not.toContain('FC Utrecht')
    expect(html).not.toContain('Ajax')
  })

  it('has no list of predictions and no card with the points of a match any more', async () => {
    currentSupporter.mockResolvedValue({ disabledAt: null, id: 7 })

    const html = await render()

    expect(html).not.toContain('Jouw voorspellingen')
    expect(html).not.toContain('Je punten bij deze wedstrijd')
  })
})

describe('the way to the page with the predictions', () => {
  const played = {
    guess: { fullTime: { away: 0, home: 3 }, halfTime: { away: 0, home: 1 } },
    match: { ...upcomingMatch(5, 'Fortuna Sittard'), goalsAgainst: 0, goalsFor: 3, state: 'played' },
    points: { fullTime: { exact: true, goals: undefined, outcome: true, points: 20 }, halfTime: undefined, total: 20 },
    result: { fullTime: { away: 0, home: 3 }, halfTime: { away: 0, home: 1 } },
  }

  it('is in the cards "Je punten" and "Vorige ronde" once a prediction has points', async () => {
    currentSupporter.mockResolvedValue({ disabledAt: null, id: 7 })
    scoredPredictions.mockResolvedValue([
      { ...played, points: { ...played.points, halfTime: { ...played.points.fullTime, points: 10 } } },
    ])

    const html = await render()

    expect(html.match(/href="\/fans\/foarsizzing\/je-voorspellingen"/g)).toHaveLength(2)
  })

  it('is not there without a prediction that has points', async () => {
    currentSupporter.mockResolvedValue({ disabledAt: null, id: 7 })

    expect(await render()).not.toContain('/fans/foarsizzing/je-voorspellingen')
  })
})

describe('the figure of this season in "In cijfers"', () => {
  it('counts the fans in the singular for one, and in the plural for none (#2352)', async () => {
    const usual = counted.season

    counted.season = 1
    expect(await render()).toContain('fan voorspelde dit seizoen')

    counted.season = 0
    expect(await render()).toContain('fans voorspelden dit seizoen')
    counted.season = usual
  })
})

describe('the bar "Op deze pagina:" of Foarsizzing', () => {
  it('has none for a visitor, with fewer than five cards', async () => {
    expect(expectShortcuts(await Shortcuts(), await render())).toBeLessThan(5)
  })

  it('links to each card of a supporter, in the order of a phone', async () => {
    currentSupporter.mockResolvedValue({ disabledAt: null, id: 7 })
    predictionMatches.mockResolvedValue({
      started: undefined,
      upcoming: [upcomingMatch(1, 'Ajax'), upcomingMatch(2, 'PSV')],
    })

    expect(expectShortcuts(await Shortcuts(), await render())).toBeGreaterThanOrEqual(5)
  })
})
