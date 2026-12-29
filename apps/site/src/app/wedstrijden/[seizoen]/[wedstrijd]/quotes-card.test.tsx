import { predictionMatches } from '@fansite/db/prediction-matches'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { matchCrowd, oldMatchCrowd } from '#src/fans/prediction-crowd'
import { getMatchNeighbours } from '#src/match-neighbours'
import { readMatchQuotes } from '#src/match-quotes-read'
import { getLeagueResults, getMatchData } from '#src/matches'
import { getClubNews, getClubPage, getSquadPersonIds, getStadiumPlace } from '#src/opponents'
import { getPreviewMatch, getPublicRecord } from '#src/record-data'
import { matchData } from '#src/test-matches'
import { recordedMatch } from '#src/test-records'
import { withoutIcons } from '#src/without-icons'

import MatchPage from './page'

// The card "Wat fans ervan vonden" on the page of a match (#2188): quotes of forum
// members that an editor entered, with the cards of the fans, and nothing without a quote.

vi.mock('#src/match-report-read', () => ({ readMatchReport: vi.fn() }))
vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/match-quotes-read', () => ({ readMatchQuotes: vi.fn() }))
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

const quotes = {
  quotes: [
    { screenName: 'Zuidtribune', text: 'Wat een tweede helft!', url: 'https://forum.heerenveen.org/discussion/1/x/p1' },
    {
      screenName: 'Thialfjochie',
      text: 'Goeie start […] niet verwacht.',
      url: 'https://forum.heerenveen.org/discussion/1/x/p2',
    },
  ],
  thread: 'https://forum.heerenveen.org/discussion/1/x',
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
  vi.mocked(readMatchQuotes).mockReset().mockResolvedValue(quotes)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

const record = () => render('2026-27', '2026-10-24-testdorp-fc')

describe('the card of quotes of forum members on the page of a match', () => {
  it('shows each quote with its source, above the line-up and before the credit', async () => {
    const html = await record()
    const found = headings(html) ?? []

    expect(found).toContain('Wat fans ervan vonden')
    expect(found.indexOf('Wat fans ervan vonden')).toBeLessThan(found.indexOf('Opstelling'))
    expect(plain(html)).toContain('‘Wat een tweede helft!’ Zuidtribune Naar het bericht')
    expect(plain(html)).toContain('‘Goeie start […] niet verwacht.’ Thialfjochie Naar het bericht')
    expect(readMatchQuotes).toHaveBeenCalledWith(played().match.id)
  })

  it('has the quotes in a list, in the order they were entered, each link named after its member', async () => {
    const html = await record()
    const list = html.match(/<ul[^>]*role="list"[^>]*>(?:(?!<\/ul>).)*Zuidtribune(?:(?!<\/ul>).)*<\/ul>/s)?.[0] ?? ''

    expect(list.match(/<li/g)).toHaveLength(2)
    expect(list.indexOf('Zuidtribune')).toBeLessThan(list.indexOf('Thialfjochie'))
    expect(html).toContain('aria-label="Naar het bericht van Zuidtribune"')
    expect(html).toContain('aria-label="Naar het bericht van Thialfjochie"')
    expect(html).toContain('href="https://forum.heerenveen.org/discussion/1/x/p1"')
  })

  it('links to the thread when there is one, and has no such link without it', async () => {
    expect(plain(await record())).toContain('Lees de hele draad op het forum')
    expect(await record()).toContain('href="https://forum.heerenveen.org/discussion/1/x"')

    vi.mocked(readMatchQuotes).mockResolvedValue({ ...quotes, thread: null })

    expect(plain(await record())).not.toContain('Lees de hele draad')
  })

  it('says how to have a quote taken away, with the contact form on the subject of removing', async () => {
    const html = await record()

    expect(plain(html)).toContain(
      'Staat jouw bericht hier en wil je dat het weg is? Laat het ons weten via het contactformulier .',
    )
    expect(html).toContain('<a href="/contact?onderwerp=verwijderen">het contactformulier</a>')
  })

  it('has no card, not even an empty one, for a match without a quote', async () => {
    vi.mocked(readMatchQuotes).mockResolvedValue(undefined)

    const html = await record()

    expect(headings(html)).not.toContain('Wat fans ervan vonden')
    expect(plain(html)).not.toContain('contactformulier')
    expect(headings(html)).toContain('Opstelling')
  })

  it('shows the text of a quote as text, never as markup', async () => {
    vi.mocked(readMatchQuotes).mockResolvedValue({
      quotes: [
        {
          screenName: 'Testlid',
          text: '<script>alert(1)</script> <b>vet</b>',
          url: 'https://forum.heerenveen.org/d/p1',
        },
      ],
      thread: null,
    })

    const html = await record()

    expect(html).not.toContain('<script>alert(1)')
    expect(html).not.toContain('<b>vet</b>')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
  })

  it('loads nothing from the forum: its addresses are links only', async () => {
    const html = await record()
    const forum = html.match(/[^"'(]*forum\.heerenveen\.org[^"')]*/g) ?? []

    expect(forum.length).toBeGreaterThan(0)
    expect(html).not.toMatch(/<(?:img|script|iframe|link|source|video|audio)\b[^>]*forum\.heerenveen\.org/)
    expect(html).not.toMatch(/(?:src|srcset|poster|data)="[^"]*forum\.heerenveen\.org/)
  })

  it('keeps the page when the quotes cannot be read', async () => {
    vi.mocked(readMatchQuotes).mockResolvedValue(undefined)

    expect(headings(await record())).toContain('Verloop')
  })
})
