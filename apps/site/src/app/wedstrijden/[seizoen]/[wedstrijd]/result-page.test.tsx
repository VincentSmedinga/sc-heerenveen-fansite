import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getMatchNeighbours } from '#src/match-neighbours'
import { readMatchReport } from '#src/match-report-read'
import { getLeagueResults, getMatchData } from '#src/matches'
import { getPreviewMatch, getPublicRecord, getResultGoals, getUnrecordedMatch } from '#src/record-data'
import { matchData } from '#src/test-matches'
import { recordedMatch } from '#src/test-records'
import { withoutIcons } from '#src/without-icons'

import MatchPage, { generateMetadata } from './page'
import { ResultPage } from './result-page'

// The page of a played match without a record (#2744).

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

const found = (changes: object = {}) => ({
  clubSlug: 'testdorp-fc',
  match: {
    ...recordedMatch().match,
    afterNinetyAgainst: null,
    afterNinetyFor: null,
    attendance: 12_000,
    competition: 'Eredivisie' as const,
    dataSource: 'wikipedia' as const,
    extraTime: false,
    goalsAgainst: 1,
    goalsFor: 3,
    home: false,
    matchDate: '2009-12-12',
    opponent: 'Testdorp FC',
    penaltiesAgainst: null,
    penaltiesFor: null,
    referee: 'Jan Janssen',
    round: 'Speelronde 16',
    season: '2009/10',
    stadium: 'De Proefhal',
    status: 'played' as const,
    ...changes,
  },
})

const goalOf = (sourceName: string, minute: null | number, ours: boolean) => ({
  familyName: null,
  familyNamePrefix: null,
  givenName: null,
  minute,
  ours,
  ownGoal: false,
  penalty: false,
  slug: null,
  sourceName,
  stoppageMinutes: null,
})

const params = () => Promise.resolve({ seizoen: '2009-10', wedstrijd: '2009-12-12-testdorp-fc' })

const page = async (changes: object = {}, goals: ReturnType<typeof goalOf>[] = []) => {
  vi.mocked(getUnrecordedMatch).mockResolvedValue(found(changes))
  vi.mocked(getResultGoals).mockResolvedValue(goals)

  return withoutIcons(renderToStaticMarkup(await MatchPage({ params: params() })))
}

const plain = (html: string) =>
  html
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()

const fold = (html: string) => plain(/<details[\s\S]*?<\/details>/u.exec(html)?.[0] ?? '')

beforeEach(() => {
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(readMatchReport).mockReset()
  vi.mocked(getMatchData).mockReset()
  vi.mocked(getMatchData).mockResolvedValue({ ...matchData, season: '2009/10' })
  vi.mocked(getLeagueResults).mockReset()
  vi.mocked(getLeagueResults).mockResolvedValue([])
  vi.mocked(getPublicRecord).mockReset()
  vi.mocked(getPublicRecord).mockResolvedValue(undefined)
  vi.mocked(getPreviewMatch).mockReset()
  vi.mocked(getPreviewMatch).mockResolvedValue(undefined)
  vi.mocked(getMatchNeighbours).mockReset()
  vi.mocked(getMatchNeighbours).mockResolvedValue({ next: undefined, previous: undefined })
})

describe('the page of a played match without a record (#2744)', () => {
  it('has the score, the scorers, the facts and the sentence, and no card without data', async () => {
    const html = await page({}, [goalOf('Berg', 12, false), goalOf('Vos', 40, true)])
    const text = plain(html)

    expect(text).toMatch(/1\s*–\s*3/u)
    expect(text).toContain('Berg')
    expect(text).toContain('Van deze wedstrijd hebben we geen opstellingen en geen andere wedstrijdgegevens.')
    expect(text).toContain('De Proefhal')
    expect(text).toContain('Jan Janssen')
    expect(text).not.toContain('Speelronde 16 ·')
    expect(html).not.toContain('id="speelronde"')
    expect(text).not.toContain('Van de fans')
  })

  it('has the written report under a sentence that only misses the line-ups (#2872)', async () => {
    vi.mocked(readMatchReport).mockResolvedValue({
      conclusion: null,
      firstHalf: 'Een verzonnen eerste helft.',
      reactions: null,
      secondHalf: null,
      summary: 'Een verzonnen samenvatting.',
    })

    const html = await page()

    expect(plain(html)).toContain('Van deze wedstrijd hebben we geen opstellingen.')
    expect(plain(html)).not.toContain('geen verslag')
    expect(html.indexOf('id="verslag"')).toBeGreaterThan(html.indexOf('geen opstellingen'))
    expect(html.indexOf('id="verslag"')).toBeLessThan(html.indexOf('id="details"'))
    expect(plain(html)).toContain('Uit het archief van de Fansite, seizoen 2009/10.')
  })

  it('gives the written report a link for the bar, before the facts (#2872)', async () => {
    vi.mocked(getResultGoals).mockResolvedValue([])
    vi.mocked(readMatchReport).mockResolvedValue({
      conclusion: null,
      firstHalf: null,
      reactions: null,
      secondHalf: null,
      summary: 'Een verzonnen samenvatting.',
    })

    const content = await ResultPage({
      found: found(),
      season: '2009/10',
      seizoen: '2009-10',
      slug: '2009-12-12-testdorp-fc',
    })

    expect(content?.cards.slice(0, 2)).toEqual([
      { id: 'verslag', label: 'Verslag' },
      { id: 'details', label: 'Details' },
    ])
  })

  it('is the error page when the written report cannot be read (#2872)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(readMatchReport).mockRejectedValue(new Error('verzonnen storing'))

    expect(plain(await page())).not.toContain('geen opstellingen')
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('verzonnen storing'))
  })

  it('leaves out the card Details when nothing of it is known', async () => {
    const html = await page({ attendance: null, referee: null, stadium: null })

    expect(html).not.toContain('id="details"')
  })

  it('has the other results of the round', async () => {
    vi.mocked(getLeagueResults).mockResolvedValue([
      {
        awayClub: 'Proefland',
        awayGoals: 1,
        homeClub: 'Voorbeeld United',
        homeGoals: 2,
        playedOn: '2009-12-12',
        round: 16,
      },
    ])

    const text = plain(await page())

    expect(text).toContain('Speelronde 16')
    expect(text).toContain('Voorbeeld United')
  })

  it('has the bar of the course only when the goals with a minute make the result', async () => {
    const all = [goalOf('Vos', 12, true), goalOf('Vos', 20, true), goalOf('Vos', 30, true), goalOf('Berg', 40, false)]

    expect(plain(await page({}, all))).toContain('Wedstrijdverloop')
    expect(plain(await page({}, all.slice(1)))).not.toContain('Wedstrijdverloop')
    expect(plain(await page({ goalsAgainst: 0, goalsFor: 0 }))).toContain('Wedstrijdverloop')
  })

  it('names Wikipedia or the archive of the old Fansite as the source of the match', async () => {
    expect(fold(await page())).not.toContain('sc Heerenveen Fansite')
    expect(fold(await page({ dataSource: 'oude-fansite' }))).toContain(
      'Oudere wedstrijden komen van de sc Heerenveen Fansite.',
    )
  })

  it('says in the fold that the editors filled in data', async () => {
    // An entry elsewhere in the season says nothing of this match.
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, edited: true, season: '2009/10' })

    expect(fold(await page({ dataSource: 'redactie', editorEntered: true }))).toContain(
      'heeft onze redactie zelf ingevuld of aangepast',
    )
    expect(fold(await page())).not.toContain('onze redactie')
  })

  it('names the archive in a line when the season has no page of Wikipedia', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, pages: [], season: '2009/10' })

    expect(plain(await page({ dataSource: 'oude-fansite' }))).toContain('Bron: sc Heerenveen Fansite.')
    expect(plain(await page())).not.toContain('Bron:')
  })

  it('names the book in a line, with its licence, for a match of the book without a page of Wikipedia', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, pages: [], season: '2009/10' })

    const added = plain(await page({ dataSource: 'jubileumboek', previousSources: null }))
    const fromArchive = plain(await page({ dataSource: 'jubileumboek', previousSources: ['oude-fansite'] }))

    expect(added).toContain('jubileumboek 100 jaar vv &amp; sc Heerenveen (2020). Die gegevens vallen niet onder')
    expect(added).not.toContain('sc Heerenveen Fansite')
    expect(fromArchive).toContain('Bron: sc Heerenveen Fansite.')
    expect(fromArchive).toContain('jubileumboek')
  })

  it('names the clubs, the score, the day and the competition, and may be indexed', async () => {
    vi.mocked(getUnrecordedMatch).mockResolvedValue(found())

    const metadata = await generateMetadata({ params: params() })

    expect(String(metadata.title)).toBe('Testdorp FC 1–3 sc Heerenveen, 12 december 2009')
    expect(metadata.description).toContain('Eredivisie')
    expect(metadata.description).not.toMatch(/verslag|opstelling/u)
    expect(metadata.robots).toBeUndefined()
  })

  it('names the extra time and the shoot-out in the description (issue 2926)', async () => {
    vi.mocked(getUnrecordedMatch).mockResolvedValue(
      found({ extraTime: true, goalsAgainst: 2, goalsFor: 2, penaltiesAgainst: 5, penaltiesFor: 4 }),
    )

    const { description } = await generateMetadata({ params: params() })

    expect(description).toContain('de uitslag was 2–2, na verlenging. Testdorp FC won de strafschoppen met 5–4.')
  })
})
