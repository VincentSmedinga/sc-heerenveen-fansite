import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getMatchNeighbours } from '#src/match-neighbours'
import { getLeagueResults, getMatchData } from '#src/matches'
import { getClubNews, getClubPage, getSquadPersonIds, getStadiumPlace } from '#src/opponents'
import { getPreviewMatch, getPublicReport, getResultGoals, getUnreportedMatch } from '#src/report-data'
import { readStories } from '#src/stories-read'
import { matchData } from '#src/test-matches'
import { reportedMatch } from '#src/test-reports'
import { withoutIcons } from '#src/without-icons'

import MatchPage, { generateMetadata } from './page'

// Where the card "Fan ’e tribune" (#2232) is on each kind of page of a match.

vi.mock('#src/match-recap-read', () => ({ readMatchRecap: vi.fn() }))
vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/old-acquaintances', () => ({ getOldAcquaintances: vi.fn() }))
vi.mock('#src/stories-read', () => ({ readStories: vi.fn() }))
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
  getResultGoals: vi.fn(),
  getUnreportedMatch: vi.fn(),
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
  vi.mocked(getUnreportedMatch).mockReset().mockResolvedValue(undefined)
  vi.mocked(getResultGoals).mockReset().mockResolvedValue([])
  vi.mocked(readStories).mockReset().mockResolvedValue([story])
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

/** The page from the narrow column up to the previous and next match, or an empty string. */
const sideOf = (html: string) => /style="grid-area:side">(.*?)<div[^>]*style="grid-area:/su.exec(html)?.[1] ?? ''

/** The section of the cards of the fans, up to the next cell, or an empty string. */
const fansOf = (html: string) => /aria-label="Van de fans">(.*?)<div[^>]*style="grid-area:/su.exec(html)?.[1] ?? ''

/** A played match without a report, of which the page is small (#2744). */
const unreported = (values: object = {}) => ({
  ...scheduled('2026-11-01T13:00:00Z'),
  match: {
    ...scheduled('2026-11-01T13:00:00Z').match,
    goalsAgainst: 1,
    goalsFor: 2,
    status: 'played' as const,
    ...values,
  },
})

const noFacts = { attendance: null, referee: null, stadium: null }

describe('the card Fan ’e tribune on the pages of a match', () => {
  it('is on the report, above the line-up, with no story in the title or description', async () => {
    vi.mocked(getPublicReport).mockResolvedValue(reportedMatch())
    const html = await render()

    expect(html).toContain('Wat een middag op de tribune.')
    expect(html.indexOf('Fan ’e tribune')).toBeLessThan(html.indexOf('Opstelling'))
    expect(JSON.stringify(await generateMetadata({ params: params() }))).not.toContain('Wat een middag')
  })

  it('is with the cards of the fans when it has stories, with the stories one under another', async () => {
    vi.mocked(getPublicReport).mockResolvedValue(reportedMatch())
    const html = await render()

    expect(fansOf(html)).toContain('id="tribune"')
    expect(fansOf(html)).toContain('Wat een middag op de tribune.')
    expect(fansOf(html)).not.toContain('hf-list-across')
    expect(sideOf(html)).not.toContain('id="tribune"')
  })

  it('stands before Gegevens on a played match without a report, without stories or other cards of fans', async () => {
    vi.mocked(getUnreportedMatch).mockResolvedValue(unreported())
    vi.mocked(readStories).mockResolvedValue([])
    const side = sideOf(await render())

    expect(side.indexOf('id="tribune"')).toBeGreaterThan(-1)
    expect(side.indexOf('id="tribune"')).toBeLessThan(side.indexOf('id="gegevens"'))
    expect(side).toContain('Nog geen stukjes bij deze wedstrijd.')
  })

  it('is in the narrow column when there is nothing else for it', async () => {
    vi.mocked(getUnreportedMatch).mockResolvedValue(unreported({ ...noFacts, competition: 'KNVB Beker' }))
    vi.mocked(readStories).mockResolvedValue([])
    const html = await render()

    expect(sideOf(html)).toContain('id="tribune"')
    expect(sideOf(html)).not.toContain('id="gegevens"')
    expect(html).toContain('main side')
  })

  it('leaves the report as it was when the stories can not be read', async () => {
    vi.mocked(getPublicReport).mockResolvedValue(reportedMatch())
    vi.mocked(readStories).mockResolvedValue(undefined)
    const html = await render()

    expect(html).toContain('Opstelling')
    expect(html).not.toContain('Fan ’e tribune')
  })

  it('is on the Voorbeschouwing once the match has begun', async () => {
    vi.mocked(getPreviewMatch).mockResolvedValue(scheduled('2026-11-20T13:00:00Z'))

    expect(await render()).toContain('Wat een middag op de tribune.')
  })

  it('is not there before the kick-off, when a fan can not write yet', async () => {
    vi.mocked(getPreviewMatch).mockResolvedValue(scheduled('2026-11-21T19:00:00Z'))

    expect(await render()).not.toContain('Fan ’e tribune')
    expect(readStories).not.toHaveBeenCalled()
  })

  it('is on the page of a match without a result', async () => {
    vi.mocked(getUnreportedMatch).mockResolvedValue({
      ...scheduled('2026-11-01T13:00:00Z'),
      match: { ...scheduled('2026-11-01T13:00:00Z').match, status: 'result_unknown' },
    })

    expect(await render()).toContain('Wat een middag op de tribune.')
  })
})
