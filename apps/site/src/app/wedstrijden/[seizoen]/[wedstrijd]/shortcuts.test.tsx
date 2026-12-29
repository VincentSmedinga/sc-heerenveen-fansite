import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Shortcuts from '#src/app/@shortcuts/wedstrijden/[seizoen]/[wedstrijd]/page'
import { expectShortcuts } from '#src/expect-shortcuts'
import { readFjouwerCard } from '#src/FjouwerCrowdCard'
import { readMatchFigures } from '#src/match-figures-read'
import { getMatchNeighbours } from '#src/match-neighbours'
import { readMatchQuotes } from '#src/match-quotes-read'
import { readMatchReport } from '#src/match-report-read'
import { getLeagueResults, getMatchData } from '#src/matches'
import { readNewMatchRatings } from '#src/MatchRatingsCard'
import { readPredictionCrowd } from '#src/PredictionCrowdCard'
import { getPublicRecord, getResultGoals, getUnrecordedMatch } from '#src/record-data'
import { readStories } from '#src/stories-read'
import { matchData } from '#src/test-matches'
import { recordedMatch } from '#src/test-records'

import MatchPage from './page'

// The bar "Op deze pagina:" of a match with every card that depends on its own data (#2489).

vi.mock('#src/match-report-read', () => ({ readMatchReport: vi.fn() }))
vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/FjouwerCrowdCard', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  readFjouwerCard: vi.fn(),
}))
vi.mock('#src/MatchRatingsCard', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  readNewMatchRatings: vi.fn(),
}))
vi.mock('#src/PredictionCrowdCard', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  readPredictionCrowd: vi.fn(),
}))
vi.mock('#src/match-figures-read', () => ({ readMatchFigures: vi.fn() }))
vi.mock('#src/match-neighbours', () => ({ getMatchNeighbours: vi.fn() }))
vi.mock('#src/match-quotes-read', () => ({ readMatchQuotes: vi.fn() }))
vi.mock('#src/stories-read', () => ({ readStories: vi.fn() }))
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getLeagueResults: vi.fn(),
  getMatchData: vi.fn(),
}))
vi.mock('#src/record-data', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getPublicRecord: vi.fn(),
  getResultGoals: vi.fn(),
  getUnrecordedMatch: vi.fn(),
}))

const params = () => Promise.resolve({ seizoen: '2026-27', wedstrijd: '2026-10-24-testdorp-fc' })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-30T13:40:00Z'))
  vi.mocked(getMatchNeighbours).mockResolvedValue({ next: undefined, previous: undefined })
  vi.mocked(getMatchData).mockResolvedValue(matchData)
  vi.mocked(getLeagueResults).mockResolvedValue([])
  vi.mocked(getPublicRecord).mockResolvedValue(recordedMatch())
  vi.mocked(readMatchReport).mockResolvedValue({
    conclusion: null,
    firstHalf: null,
    reactions: null,
    secondHalf: null,
    summary: 'Een verzonnen samenvatting.',
  })
  vi.mocked(readMatchQuotes).mockResolvedValue({
    quotes: [{ author: 'Testfan', quotedOn: '2026-10-25', text: 'Wat een middag.' }],
    thread: null,
  } as never)
  vi.mocked(readMatchFigures).mockResolvedValue({ rows: [{ away: 3, home: 5, label: 'Schoten' }] } as never)
  vi.mocked(readNewMatchRatings).mockResolvedValue({ ratings: { players: [], supporters: 31 }, state: 'closed' })
  vi.mocked(readPredictionCrowd).mockResolvedValue({ crowd: { count: 48 }, formOpen: false, reveal: true } as never)
  vi.mocked(readFjouwerCard).mockResolvedValue({ count: 12 } as never)
  vi.mocked(readStories).mockResolvedValue([])
})

afterEach(() => {
  vi.useRealTimers()
})

describe('the bar "Op deze pagina:" of a match with all its cards', () => {
  it('links to the quotes, the figures, the cards of the fans and their stories too', async () => {
    const page = renderToStaticMarkup(await MatchPage({ params: params() }))
    const bar = await Shortcuts({ params: params() })

    expectShortcuts(bar, page)

    const html = bar === null ? '' : renderToStaticMarkup(bar)
    // The cards of the fans come first, then the column of the line-up and then the others.
    const places = ['uitblinker-supporters', 'tribune', 'citaten', 'opstelling', 'details', 'cijfers'].map((id) =>
      html.indexOf(`href="#${id}"`),
    )

    expect(places).not.toContain(-1)
    expect(places).toEqual(places.toSorted((a, b) => a - b))

    for (const id of [
      'citaten',
      'verslag',
      'cijfers',
      'uitblinker-supporters',
      'prognose-supporters',
      'fjouwer-supporters',
      'tribune',
    ]) {
      expect(html).toContain(`href="#${id}"`)
    }
  })

  it('has the stories before the round on a played match without a record', async () => {
    const { match } = recordedMatch()

    vi.mocked(getPublicRecord).mockResolvedValue(undefined)
    vi.mocked(getResultGoals).mockResolvedValue([])
    vi.mocked(getUnrecordedMatch).mockResolvedValue({
      clubSlug: 'testdorp-fc',
      match: { ...match, competition: 'Eredivisie', round: 'Speelronde 16', status: 'played' },
    })
    vi.mocked(getLeagueResults).mockResolvedValue([
      {
        awayClub: 'Proefland',
        awayGoals: 1,
        homeClub: 'Voorbeeld United',
        homeGoals: 2,
        playedOn: match.matchDate,
        round: 16,
      },
    ])

    const page = renderToStaticMarkup(await MatchPage({ params: params() }))

    expectShortcuts(await Shortcuts({ params: params() }), page)

    // The cards of the fans come first in the source, then the others.
    const places = ['uitblinker-supporters', 'details', 'speelronde'].map((id) => page.indexOf(`id="${id}"`))

    expect(places).not.toContain(-1)
    expect(places).toEqual(places.toSorted((a, b) => a - b))
  })
})
