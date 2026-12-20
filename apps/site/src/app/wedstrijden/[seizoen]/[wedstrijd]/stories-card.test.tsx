import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getMatchNeighbours } from '#src/match-neighbours'
import { readMatchStories } from '#src/match-stories-read'
import { getLeagueResults, getMatchData } from '#src/matches'
import { getClubNews, getClubPage, getSquadPersonIds, getStadiumPlace } from '#src/opponents'
import { getPreviewMatch, getPublicReport, getUnknownResultMatch } from '#src/report-data'
import { matchData } from '#src/test-matches'
import { reportedMatch } from '#src/test-reports'
import { withoutIcons } from '#src/without-icons'

import MatchPage, { generateMetadata } from './page'

// Where the card "Van de tribune" (#2232) is on each kind of page of a match.

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/match-stories-read', () => ({ readMatchStories: vi.fn() }))
vi.mock('#src/match-quotes-read', () => ({ readMatchQuotes: vi.fn(() => Promise.resolve(undefined)) }))
vi.mock('#src/PredictionCrowdCard', () => ({
  OldPredictionCrowdCard: () => null,
  PredictionCrowdCard: () => null,
  readOldPredictionCrowd: vi.fn(),
  readPredictionCrowd: vi.fn(),
}))
vi.mock('#src/match-neighbours', () => ({ getMatchNeighbours: vi.fn() }))
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getEditorSources: vi.fn(() => Promise.resolve([])),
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
vi.mock('#src/report-data', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getPreviewMatch: vi.fn(),
  getPublicReport: vi.fn(),
  getUnknownResultMatch: vi.fn(),
}))

const story = {
  id: 1,
  screenName: 'Testfan',
  submittedAt: new Date('2026-11-20T10:00:00Z'),
  text: 'Wat een middag op de tribune.',
}

const scheduled = (kickoff: string) => ({
  clubSlug: 'testdorp-fc',
  match: {
    ...reportedMatch().match,
    attendance: null,
    goalsAgainst: null,
    goalsFor: null,
    kickoffAt: new Date(kickoff),
    matchDate: kickoff.slice(0, 10),
    referee: null,
    refereeCountry: null,
    refereeFamilyName: null,
    refereeGivenName: null,
    status: 'scheduled' as const,
  },
})

const params = () => Promise.resolve({ seizoen: '2026-27', wedstrijd: '2026-11-21-testdorp-fc' })
const render = async () => withoutIcons(renderToStaticMarkup(await MatchPage({ params: params() })))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-20T13:40:00Z'))
  vi.stubEnv('SITE_ENV', 'production')
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  vi.mocked(getMatchNeighbours).mockResolvedValue({ next: undefined, previous: undefined })
  vi.mocked(getMatchData).mockResolvedValue(matchData)
  vi.mocked(getLeagueResults).mockResolvedValue([])
  vi.mocked(getClubPage).mockResolvedValue({ matches: [] } as never)
  vi.mocked(getClubNews).mockResolvedValue([])
  vi.mocked(getSquadPersonIds).mockResolvedValue([])
  vi.mocked(getStadiumPlace).mockResolvedValue('Testdorp')
  vi.mocked(getPublicReport).mockReset().mockResolvedValue(undefined)
  vi.mocked(getPreviewMatch).mockReset().mockResolvedValue(undefined)
  vi.mocked(getUnknownResultMatch).mockReset().mockResolvedValue(undefined)
  vi.mocked(readMatchStories).mockReset().mockResolvedValue([story])
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

describe('the card Van de tribune on the pages of a match', () => {
  it('is on the report, after the line-up, with no story in the title or description', async () => {
    vi.mocked(getPublicReport).mockResolvedValue(reportedMatch())
    const html = await render()

    expect(html).toContain('Wat een middag op de tribune.')
    expect(html.indexOf('Van de tribune')).toBeGreaterThan(html.indexOf('Opstelling'))
    expect(JSON.stringify(await generateMetadata({ params: params() }))).not.toContain('Wat een middag')
  })

  it('leaves the report as it was when the stories can not be read', async () => {
    vi.mocked(getPublicReport).mockResolvedValue(reportedMatch())
    vi.mocked(readMatchStories).mockResolvedValue(undefined)
    const html = await render()

    expect(html).toContain('Opstelling')
    expect(html).not.toContain('Van de tribune')
  })

  it('is on the Voorbeschouwing once the match has begun', async () => {
    vi.mocked(getPreviewMatch).mockResolvedValue(scheduled('2026-11-20T13:00:00Z'))

    expect(await render()).toContain('Wat een middag op de tribune.')
  })

  it('is not there before the kick-off, when a fan can not write yet', async () => {
    vi.mocked(getPreviewMatch).mockResolvedValue(scheduled('2026-11-21T19:00:00Z'))

    expect(await render()).not.toContain('Van de tribune')
    expect(readMatchStories).not.toHaveBeenCalled()
  })

  it('is on the page of a match without a result', async () => {
    vi.mocked(getUnknownResultMatch).mockResolvedValue({
      ...scheduled('2026-11-01T13:00:00Z'),
      match: { ...scheduled('2026-11-01T13:00:00Z').match, status: 'result_unknown' },
    })

    expect(await render()).toContain('Wat een middag op de tribune.')
  })
})
