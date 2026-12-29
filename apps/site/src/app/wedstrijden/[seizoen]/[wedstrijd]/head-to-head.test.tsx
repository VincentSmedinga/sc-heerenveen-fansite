import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Shortcuts from '#src/app/@shortcuts/wedstrijden/[seizoen]/[wedstrijd]/page'
import { type MatchHeadToHead, readMatchHeadToHead } from '#src/match-head-to-head'
import { getMatchNeighbours } from '#src/match-neighbours'
import { readMatchReport } from '#src/match-report-read'
import { getLeagueResults, getMatchData } from '#src/matches'
import { getPublicRecord, getResultGoals, getUnrecordedMatch } from '#src/record-data'
import { matchData } from '#src/test-matches'
import { recordedMatch } from '#src/test-records'
import { withoutIcons } from '#src/without-icons'

import MatchRecordPage from './page'

// The card "Onderling" on the three pages of a match (#2908). What it says is tested in
// match-head-to-head.test.ts.

vi.mock('#src/match-head-to-head', () => ({ readMatchHeadToHead: vi.fn() }))
vi.mock('#src/match-report-read', () => ({ readMatchReport: vi.fn() }))
vi.mock('#src/match-neighbours', () => ({ getMatchNeighbours: vi.fn() }))
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getLeagueResults: vi.fn(),
  getMatchData: vi.fn(),
}))
vi.mock('#src/record-data', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getPreviewMatch: vi.fn(() => Promise.resolve(undefined)),
  getPublicRecord: vi.fn(),
  getResultGoals: vi.fn(),
  getUnrecordedMatch: vi.fn(),
}))

const card: MatchHeadToHead = {
  content: { sentence: 'Onze 3e zege op Testdorp FC in 7 duels.', tally: { drawn: 2, lost: 2, won: 3 } },
  counted: [{ ...recordedMatch().match, dataSource: 'oude-fansite', goalsAgainst: 0, goalsFor: 1 }],
  href: '/tegenstanders/testdorp-fc',
  pages: [
    {
      kind: 'matches',
      language: 'nl',
      readAt: new Date('2026-07-01T10:00:00Z'),
      season: '1999/00',
      title: 'Sc Heerenveen in het seizoen 1999/00 (mannen)',
    },
  ],
}

const params = () => Promise.resolve({ seizoen: '2026-27', wedstrijd: '2026-10-24-testdorp-fc' })

const render = async () => withoutIcons(renderToStaticMarkup(await MatchRecordPage({ params: params() })))

const played = (status: 'played' | 'result_unknown') => ({
  clubSlug: 'testdorp-fc',
  match: {
    ...recordedMatch().match,
    status,
    ...(status === 'played' ? {} : { goalsAgainst: null, goalsFor: null }),
  },
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-30T13:40:00Z'))
  vi.mocked(getMatchNeighbours).mockResolvedValue({ next: undefined, previous: undefined })
  vi.mocked(getMatchData).mockResolvedValue(matchData)
  vi.mocked(getLeagueResults).mockResolvedValue([])
  vi.mocked(readMatchReport).mockResolvedValue(undefined)
  vi.mocked(getResultGoals).mockResolvedValue([])
  vi.mocked(getPublicRecord).mockReset().mockResolvedValue(recordedMatch())
  vi.mocked(getUnrecordedMatch).mockReset().mockResolvedValue(undefined)
  vi.mocked(readMatchHeadToHead).mockReset().mockResolvedValue(card)
})

afterEach(() => {
  vi.useRealTimers()
})

describe.each([
  { kind: 'with a record', setUp: () => {} },
  {
    kind: 'without a record',
    setUp: () => {
      vi.mocked(getPublicRecord).mockResolvedValue(undefined)
      vi.mocked(getUnrecordedMatch).mockResolvedValue(played('played'))
    },
  },
])('the card Onderling of a played match $kind (#2908)', ({ setUp }) => {
  beforeEach(setUp)

  it('stands before Details and names the sources of what it counts', async () => {
    const html = await render()

    expect(html).toContain('href="/tegenstanders/testdorp-fc"')
    expect(html.indexOf('id="onderling"')).toBeGreaterThan(-1)
    expect(html.indexOf('id="onderling"')).toBeLessThan(html.indexOf('id="details"'))
    expect(html).toContain('seizoen_1999/00')
    expect(html).toContain('sc Heerenveen Fansite')
  })

  it('is not there without a card', async () => {
    vi.mocked(readMatchHeadToHead).mockResolvedValue(undefined)

    expect(await render()).not.toContain('id="onderling"')
  })
})

describe('the bar of the page of a match (#2908)', () => {
  it('links to the card Onderling, after the report and before Details', async () => {
    vi.mocked(readMatchReport).mockResolvedValue({
      conclusion: null,
      firstHalf: null,
      reactions: null,
      secondHalf: null,
      summary: 'Een verzonnen samenvatting.',
    })

    const bar = renderToStaticMarkup((await Shortcuts({ params: params() })) ?? <></>)

    expect(bar.indexOf('href="#verslag"')).toBeGreaterThan(-1)
    expect(bar.indexOf('href="#onderling"')).toBeGreaterThan(bar.indexOf('href="#verslag"'))
    expect(bar.indexOf('href="#onderling"')).toBeLessThan(bar.indexOf('href="#details"'))
  })
})

describe('the card Onderling of a match without a known result (#2908)', () => {
  it('has the heading and the link', async () => {
    vi.mocked(getPublicRecord).mockResolvedValue(undefined)
    vi.mocked(getUnrecordedMatch).mockResolvedValue(played('result_unknown'))
    vi.mocked(readMatchHeadToHead).mockResolvedValue({ ...card, content: {}, counted: [], pages: [] })

    const html = await render()

    expect(html).toContain('>Onderling</h2>')
    expect(html).toContain('href="/tegenstanders/testdorp-fc"')
  })
})
