import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getMatchNeighbours } from '#src/match-neighbours'
import { readMatchReport } from '#src/match-report-read'
import { getMatchData } from '#src/matches'
import { getPreviewMatch, getPublicRecord, getResultGoals, getUnrecordedMatch } from '#src/record-data'
import { matchData } from '#src/test-matches'
import { recordedMatch } from '#src/test-records'
import { withoutIcons } from '#src/without-icons'

import MatchPage, { generateMetadata } from './page'

vi.mock('#src/match-report-read', () => ({ readMatchReport: vi.fn() }))
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getLeagueResults: vi.fn(),
  getMatchData: vi.fn(),
}))
vi.mock('#src/match-neighbours', () => ({ getMatchNeighbours: vi.fn() }))
vi.mock('#src/record-data', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getPreviewMatch: vi.fn(),
  getPublicRecord: vi.fn(),
  getResultGoals: vi.fn(),
  getUnrecordedMatch: vi.fn(),
}))

const params = (wedstrijd = '1992-03-08-testdorp-fc') => Promise.resolve({ seizoen: '1991-92', wedstrijd })

/** A match of 1992 that was played, with no known result. */
const unknown = {
  clubSlug: 'testdorp-fc',
  match: {
    ...recordedMatch().match,
    attendance: null,
    goalsAgainst: null,
    goalsFor: null,
    home: true,
    kickoffAt: null,
    matchDate: '1992-03-08',
    opponent: 'Testdorp FC',
    referee: null,
    refereeCountry: null,
    refereeFamilyName: null,
    refereeGivenName: null,
    round: 'Speelronde 27',
    season: '1991/92',
    status: 'result_unknown' as const,
  },
}

const plain = (html: string) =>
  html
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()

beforeEach(() => {
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getMatchData).mockReset()
  vi.mocked(getMatchData).mockResolvedValue(matchData)
  vi.mocked(readMatchReport).mockReset()
  vi.mocked(getPublicRecord).mockReset()
  vi.mocked(getPublicRecord).mockResolvedValue(undefined)
  vi.mocked(getPreviewMatch).mockReset()
  vi.mocked(getPreviewMatch).mockResolvedValue(undefined)
  vi.mocked(getMatchNeighbours).mockReset()
  vi.mocked(getMatchNeighbours).mockResolvedValue({ next: undefined, previous: undefined })
  vi.mocked(getUnrecordedMatch).mockReset()
  vi.mocked(getUnrecordedMatch).mockImplementation((season, slug) =>
    Promise.resolve(season === '1991/92' && slug === '1992-03-08-testdorp-fc' ? unknown : undefined),
  )
})

describe('the page of a match without a result (#1622)', () => {
  it('says "Uitslag onbekend" with the clubs and the day, and no score, goals or line-up', async () => {
    const html = withoutIcons(renderToStaticMarkup(await MatchPage({ params: params() })))
    const text = plain(html)

    expect(text).toContain('Uitslag onbekend')
    expect(text).toContain('sc Heerenveen')
    expect(text).toContain('Testdorp FC')
    expect(text).toContain('Datum zo 8 mrt 1992')
    expect(text).toContain('Speelronde 27')
    expect(text).not.toMatch(/\d–\d|Eindstand|Ruststand|Opstelling/u)
  })

  it('has the written report of the archive, when there is one (#2872)', async () => {
    vi.mocked(readMatchReport).mockResolvedValue({
      conclusion: null,
      firstHalf: null,
      reactions: null,
      secondHalf: null,
      summary: 'Een verzonnen samenvatting.',
    })

    const text = plain(renderToStaticMarkup(await MatchPage({ params: params() })))

    expect(text).toContain('Een verzonnen samenvatting.')
    expect(text).toContain('seizoen 1991/92.')
  })

  it('is the error page when the written report cannot be read (#2872)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(readMatchReport).mockRejectedValue(new Error('verzonnen storing'))

    const text = plain(renderToStaticMarkup(await MatchPage({ params: params() })))

    expect(text).not.toContain('maar niet de uitslag')
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('verzonnen storing'))
  })

  it('is not indexed, and says the result is unknown in its title', async () => {
    const metadata = await generateMetadata({ params: params() })

    expect(metadata.robots).toEqual({ index: false })
    expect(String(metadata.title)).toContain('uitslag onbekend')
  })

  it('is "niet gevonden" for another day', async () => {
    await expect(MatchPage({ params: params('1992-03-09-testdorp-fc') })).rejects.toThrow()
  })
})

/** A match of the list of results (#2725): Parma away, lost 2-1. */
const parma = {
  clubSlug: 'parma-fc',
  match: {
    ...unknown.match,
    competition: 'UEFA Cup' as const,
    goalsAgainst: 2,
    goalsFor: 1,
    home: false,
    matchDate: '2006-11-23',
    opponent: 'Parma FC',
    round: 'Wedstrijd 5',
    season: '2006/07',
    status: 'played' as const,
  },
}

const goalOf = (sourceName: string, minute: number, ours: boolean, slug: null | string = null) => ({
  familyName: null,
  familyNamePrefix: null,
  givenName: null,
  minute,
  ours,
  ownGoal: false,
  penalty: false,
  slug,
  sourceName,
  stoppageMinutes: null,
})

const parmaGoals = [
  goalOf('Danijel Pranjić', 21, true, 'danijel-pranjic'),
  goalOf('Budan', 23, false),
  goalOf('Budan', 73, false),
]

const parmaParams = () => Promise.resolve({ seizoen: '2006-07', wedstrijd: '2006-11-23-parma-fc' })

const parmaPage = async (match = parma, goals = parmaGoals) => {
  vi.mocked(getUnrecordedMatch).mockResolvedValue(match)
  vi.mocked(getResultGoals).mockResolvedValue(goals)

  return withoutIcons(renderToStaticMarkup(await MatchPage({ params: parmaParams() })))
}

/** The names of the links in the fold "Bronnen", with their addresses. */
const sourcesOf = (html: string) =>
  [...(/<details[\s\S]*?<\/details>/u.exec(html)?.[0] ?? '').matchAll(/<a [^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gu)].map(
    ([, href, name]) => [plain(name ?? ''), href],
  )

describe('the page of a match of the list of results (#2725)', () => {
  it('has the score with the home club first, and the scorers with their minute', async () => {
    const html = await parmaPage()
    const text = plain(html)

    expect(text).toContain('Parma FC')
    expect(text).toMatch(/2\s*–\s*1/u)
    expect(text).toContain('Budan')
    expect(text).toContain('21')
    expect(html).toContain('href="/spelers/danijel-pranjic"')
    expect(text).toContain('geen opstellingen en geen andere wedstrijdgegevens')
    expect(text).not.toContain('Uitslag onbekend')
  })

  it('names the pages of Wikipedia and of RSSSF in the fold Bronnen, each as a link', async () => {
    expect(sourcesOf(await parmaPage())).toEqual([
      ['CC BY-SA 4.0', expect.any(String)],
      [
        'Lijst van Europese wedstrijden van sc Heerenveen',
        'https://nl.wikipedia.org/wiki/Lijst_van_Europese_wedstrijden_van_sc_Heerenveen',
      ],
      ['Sc Heerenveen in het seizoen 2006/07', 'https://nl.wikipedia.org/wiki/Sc_Heerenveen_in_het_seizoen_2006/07'],
      ['RSSSF, Europese wedstrijden 2006/07', 'https://www.rsssf.org/ec/ec200607.html'],
    ])
  })

  it('names each page only while the page shows what it gave', async () => {
    const otherScore = { ...parma, match: { ...parma.match, goalsAgainst: 3 } }
    const namesOf = async (...page: Parameters<typeof parmaPage>) =>
      sourcesOf(await parmaPage(...page)).map(([name]) => name)

    expect(await namesOf(parma, parmaGoals.slice(1))).not.toContain('Sc Heerenveen in het seizoen 2006/07')
    expect(await namesOf(otherScore)).toEqual(['CC BY-SA 4.0', 'Sc Heerenveen in het seizoen 2006/07'])
    expect(plain(await parmaPage(otherScore))).toContain('uit het archief van de sc Heerenveen Fansite')
    // With nothing of the list shown, the credit is that of any match without a record.
    expect(await namesOf(otherScore, parmaGoals.slice(1))).not.toContain('RSSSF, Europese wedstrijden 2006/07')
  })

  it('names the clubs and the score in its title, and may be indexed', async () => {
    vi.mocked(getUnrecordedMatch).mockResolvedValue(parma)

    const metadata = await generateMetadata({ params: parmaParams() })

    expect(String(metadata.title)).toContain('Parma FC 2–1 sc Heerenveen')
    expect(metadata.robots).toBeUndefined()
  })
})
