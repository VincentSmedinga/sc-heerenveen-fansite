import { predictionMatches } from '@fansite/db/prediction-matches'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { fjouwerCrowd } from '#src/fans/fjouwer-crowd'
import { matchCrowd, oldMatchCrowd } from '#src/fans/prediction-crowd'
import { getMatchNeighbours } from '#src/match-neighbours'
import { getLeagueResults, getMatchData } from '#src/matches'
import { getClubNews, getClubPage, getSquadPersonIds, getStadiumPlace } from '#src/opponents'
import { getPreviewMatch, getPublicRecord } from '#src/record-data'
import { matchData } from '#src/test-matches'
import { recordedMatch } from '#src/test-records'
import { withoutIcons } from '#src/without-icons'

import MatchPage from './page'

// The card Fjouwer on the page of a match (issue 1475): from the kick-off, never before it.

vi.mock('#src/match-report-read', () => ({ readMatchReport: vi.fn() }))
vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/fans/fjouwer-crowd', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fjouwerCrowd: vi.fn(),
}))
vi.mock('#src/fans/prediction-crowd', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  matchCrowd: vi.fn(),
  oldMatchCrowd: vi.fn(),
}))
vi.mock('#src/old-acquaintances', () => ({ getOldAcquaintances: vi.fn() }))
vi.mock('@fansite/db/prediction-matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  predictionMatches: vi.fn(),
}))
vi.mock('#src/match-neighbours', () => ({ getMatchNeighbours: vi.fn() }))
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getLeagueResults: vi.fn(),
  getMatchData: vi.fn(),
}))
vi.mock('#src/opponents', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getClubNews: vi.fn(),
  getClubPage: vi.fn(),
  getSquadPersonIds: vi.fn(),
  getStadiumPlace: vi.fn(),
}))
vi.mock('#src/record-data', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getPreviewMatch: vi.fn(),
  getPublicRecord: vi.fn(),
  getUnrecordedMatch: vi.fn(() => Promise.resolve(undefined)),
}))

// The afternoon of Friday 20 November 2026, the day before the match of the preview.
const now = new Date('2026-11-20T13:40:00Z')

const render = async (seizoen = '2026-27', wedstrijd = '2026-11-21-testdorp-fc') =>
  withoutIcons(renderToStaticMarkup(await MatchPage({ params: Promise.resolve({ seizoen, wedstrijd }) })))

const plain = (html: string) =>
  html
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()

const headings = (html: string) => html.match(/<h[1-6][^>]*>.*?<\/h[1-6]>/g)?.map((heading) => plain(heading))

const preview = (values = {}) => ({
  clubSlug: 'testdorp-fc',
  match: {
    ...recordedMatch().match,
    attendance: null,
    goalsAgainst: null,
    goalsFor: null,
    home: false,
    kickoffAt: new Date('2026-11-21T19:00:00Z'),
    matchDate: '2026-11-21',
    referee: null,
    refereeCountry: null,
    refereeFamilyName: null,
    refereeGivenName: null,
    round: 'Speelronde 13',
    stadiumId: 7,
    status: 'scheduled' as const,
    ...values,
  },
})

const crowd = {
  count: 87,
  players: [
    { name: 'Vente', percentage: 71 },
    { name: 'Noppert', percentage: 44 },
    { name: 'Proper', percentage: 39 },
  ],
}

const played = () => recordedMatch()

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getMatchNeighbours).mockResolvedValue({ next: undefined, previous: undefined })
  vi.mocked(getMatchData).mockResolvedValue(matchData)
  vi.mocked(getLeagueResults).mockResolvedValue([])
  vi.mocked(getClubPage).mockResolvedValue({ matches: [] } as never)
  vi.mocked(getClubNews).mockResolvedValue([])
  vi.mocked(getSquadPersonIds).mockResolvedValue([])
  vi.mocked(getStadiumPlace).mockResolvedValue('Testdorp')
  vi.mocked(getPreviewMatch).mockResolvedValue(preview())
  vi.mocked(getPublicRecord).mockImplementation((season, slug) =>
    Promise.resolve(season === '2026/27' && slug === '2026-10-24-testdorp-fc' ? played() : undefined),
  )
  vi.mocked(predictionMatches).mockResolvedValue({ next: { id: 1 }, upcoming: [{ id: 1 }] } as never)
  vi.mocked(matchCrowd).mockReset().mockResolvedValue(undefined)
  vi.mocked(oldMatchCrowd).mockReset()
  vi.mocked(fjouwerCrowd).mockReset().mockResolvedValue(crowd)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

const record = () => render('2026-27', '2026-10-24-testdorp-fc')

describe('the card Fjouwer on the page of a match', () => {
  it('shows the most chosen players with their share, and how many fans chose, from the kick-off', async () => {
    const html = await record()
    const text = plain(html)

    expect(headings(html)).toContain('Fjouwer')
    expect(headings(html)).toContain('Het vaakst gekozen')
    expect(text).toContain('Van de fans')
    expect(text).toMatch(/Vente\s*71%\s*Noppert\s*44%\s*Proper\s*39%/)
    expect(text).toContain('87 fans kozen hun vier.')
    // A full bar is all fans, so the most chosen player does not fill his (#2740).
    expect(html).toContain('--hf-bar-list-share:71"')
    expect(html).toContain('hf-card-game-fjouwer')
    expect(fjouwerCrowd).toHaveBeenCalledWith(expect.any(Number))
  })

  it('has no card and reads nothing before the kick-off, not even a count', async () => {
    const html = await render()

    expect(headings(html)).not.toContain('Fjouwer')
    expect(plain(html)).not.toContain('kozen hun vier')
    expect(fjouwerCrowd).not.toHaveBeenCalled()
  })

  it('shows only the count and a sentence under five fans', async () => {
    vi.mocked(fjouwerCrowd).mockResolvedValue({ count: 4 })

    const html = await record()

    expect(plain(html)).toContain('4 fans kozen hun vier. Er deden te weinig fans mee om de keuzes te laten zien.')
    expect(html).not.toContain('hf-bar-list')
  })

  it('has no card for a match without a four', async () => {
    vi.mocked(fjouwerCrowd).mockResolvedValue(undefined)

    expect(headings(await record())).not.toContain('Fjouwer')
  })

  it('stands after Foarsizzing and before the credit, and keeps the page when the figures cannot be read', async () => {
    vi.mocked(matchCrowd).mockResolvedValue({ count: 54 })

    const found = headings(await record()) ?? []

    expect(found.indexOf('Fjouwer')).toBeGreaterThan(found.indexOf('Foarsizzing'))
    expect(found.filter((heading) => heading === 'Fjouwer')).toHaveLength(1)

    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(fjouwerCrowd).mockRejectedValue(new Error('database away'))

    const html = await record()

    expect(headings(html)).not.toContain('Fjouwer')
    expect(headings(html)).toContain('Verloop')
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('what supporters chose for match'))
  })
})
