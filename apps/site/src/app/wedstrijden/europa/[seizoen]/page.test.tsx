import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllMatch } from '#src/matches'
import type { RecordFigures } from '#src/record-figures'

import { getAllMatches, getEditedMatches, getMatchData, getMatchSeasons } from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { getLiveRecords, getPreviewAddresses, getRecordAddresses } from '#src/record-data'
import { getSeasonRecordFigures } from '#src/season-record-figures'
import { matchData } from '#src/test-matches'
import { earlierResults } from '#src/test-results'
import { withoutIcons } from '#src/without-icons'

import SeasonEuropeRoute, { generateMetadata } from './page'

// Only the queries are replaced: the page and its counting are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getEditedMatches: vi.fn(),
  getMatchData: vi.fn(),
  getMatchSeasons: vi.fn(),
}))
vi.mock('#src/opponents', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getSourcePages: vi.fn(),
}))
vi.mock('#src/record-data', () => ({
  getLiveRecords: vi.fn(),
  getPreviewAddresses: vi.fn(),
  getRecordAddresses: vi.fn(),
}))
vi.mock('#src/season-record-figures', () => ({ getSeasonRecordFigures: vi.fn() }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found')
  },
  usePathname: () => '/wedstrijden/europa',
}))

const league = earlierResults[0]!

const goal = {
  assistAppearanceId: null,
  minute: 12,
  ours: true,
  ownGoal: false,
  penalty: false,
  personId: null,
  player: 'Jan Jansen',
  playerFamilyName: null,
  playerGivenName: null,
  playerId: null,
  playerPage: null,
  stoppageMinutes: null,
} as unknown as AllMatch['goals'][number]

const european = (season: string, own: Partial<AllMatch> = {}): AllMatch => ({
  ...league,
  competition: 'UEFA Cup',
  goals: [goal],
  goalsAgainst: 2,
  goalsFor: 1,
  matchDate: `${season.slice(0, 4)}-10-28`,
  round: 'Groepsfase, wedstrijd 1/4',
  season,
  ...own,
})

// Europe in 2000/01, 2001/02 (two tournaments) and 2025/26; 2010/11 has only a league match.
const matches: AllMatch[] = [
  european('2000/01', { round: 'Eerste ronde' }),
  european('2001/02', { competition: 'Intertoto Cup', matchDate: '2001-07-01', round: 'Wedstrijd 1' }),
  european('2001/02'),
  european('2025/26', { round: 'Wedstrijd 2' }),
  { ...european('2010/11'), competition: 'Eredivisie' },
]

const group = {
  club: 'sc Heerenveen',
  competition: 'UEFA Cup' as const,
  drawn: 0,
  goalDifference: -9,
  goalsAgainst: 9,
  goalsFor: 0,
  groupName: 'Groep D',
  language: 'nl' as const,
  lost: 4,
  played: 4,
  points: 0,
  position: 5,
  readAt: new Date('2026-10-23T10:00:00Z'),
  sourcePage: 'UEFA Cup 2001/02 groepsfase',
  won: 0,
}

const player = {
  assists: 0,
  cleanSheets: 0,
  goals: 1,
  goalsInUnknownMinutes: 0,
  goalsWithoutAssist: 0,
  matches: 1,
  minutes: 90,
  name: 'Jan Jansen',
  penalties: 0,
  personFamilyName: 'Jansen',
  personFamilyNamePrefix: null,
  personGivenName: 'Jan',
  personLine: null,
  personSlug: null,
  playerId: 1,
  redCards: 0,
  starts: 1,
  substitutedOff: 0,
  substituteGoals: 0,
  substitutions: 0,
  unknownMinutes: [],
  wholeMatches: 1,
  yellowCards: 0,
} as unknown as RecordFigures['players'][number]

const render = async (season: string) =>
  withoutIcons(renderToStaticMarkup(await SeasonEuropeRoute({ params: Promise.resolve({ seizoen: season }) })))

const textOf = (html: string) => html.replaceAll(/<[^>]*>/g, '')

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-23T13:40:00Z'))
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllMatches).mockResolvedValue(matches)
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2010/11', '2001/02', '2000/01'])
  vi.mocked(getMatchData).mockImplementation(async (season) => ({
    ...matchData,
    groupStandings: season === '2001/02' ? [group] : [],
    matches: matches.filter((match) => match.season === season),
    season: season!,
  }))
  vi.mocked(getSourcePages).mockResolvedValue([])
  vi.mocked(getRecordAddresses).mockResolvedValue(new Map())
  vi.mocked(getLiveRecords).mockResolvedValue(new Set())
  vi.mocked(getPreviewAddresses).mockResolvedValue(new Map())
  vi.mocked(getSeasonRecordFigures).mockResolvedValue({
    goalsFor: 0,
    known: 0,
    maxMinutes: 0,
    played: 1,
    players: [],
    seasonHasRecords: false,
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page of a European season', () => {
  it('has a card for each tournament, the first played first, with the group table under its matches', async () => {
    const html = await render('2001-02')
    const marks = [
      'aria-label="Kerngetallen"',
      'id="uitslagen-intertoto-cup"',
      'id="uitslagen-uefa-cup"',
      'Tabel van groep D',
      'id="spelers"',
      'aria-label="Vorig en volgend seizoen"',
    ]

    expect(marks.every((mark) => html.includes(mark))).toBe(true)
    expect(marks.map((mark) => html.indexOf(mark)).toSorted((a, b) => a - b)).toEqual(
      marks.map((mark) => html.indexOf(mark)),
    )
    expect(html).toContain('Tabel van groep D in de UEFA Cup van 2001/02')
    expect(textOf(html)).toContain('Groepsfase zo ver kwamen we, in de UEFA Cup')
    expect(textOf(html)).toContain('Alleen Europa. Van deze wedstrijden hebben we geen opstellingen.')
    expect(textOf(html)).toContain('UEFA Cup 2001/02 groepsfase')
  })

  it('counts the players over the European matches, with a link to all figures', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue({
      goalsFor: 1,
      known: 1,
      maxMinutes: 90,
      played: 1,
      players: [player],
      seasonHasRecords: true,
    })

    const html = await render('2001-02')

    expect(getSeasonRecordFigures).toHaveBeenCalledWith('2001/02', 'europe')
    expect(textOf(html)).toContain('Alleen Europa')
    expect(html).toContain('href="/spelers/speeltijd/2001-02/alle-spelers?competitie=europa"')
  })

  it('counts the matches when the round has no name', async () => {
    const html = await render('2025-26')

    expect(textOf(html)).toContain('1 wedstrijd, in de UEFA Cup')
    expect(html).not.toContain('Tabel van')
  })

  it('links to the European seasons before and after it, skipping the others, and to all seasons', async () => {
    const html = await render('2001-02')
    const nav = html.match(/<nav aria-label="Vorig en volgend seizoen".*?<\/nav>/s)?.[0] ?? ''

    expect([...nav.matchAll(/href="([^"]+)"/g)].map(([, href]) => href)).toEqual([
      '/wedstrijden/europa/2000-01',
      '/wedstrijden/europa',
      '/wedstrijden/europa/2025-26',
    ])
    expect(textOf(nav)).toContain('2000/01\u00a0· Eerste ronde')
  })

  it.each([
    ['2010-11', 'In 2010/11 speelden we niet in Europa.'],
    ['2026-27', 'Van 2026/27 hebben we geen Europese wedstrijden.'],
  ])('says that %s has no European match, with the nearest seasons that have one', async (slug, sentence) => {
    const html = await render(slug)

    expect(textOf(html)).toContain(sentence)
    expect(html).toContain('Europa van alle seizoenen')
    expect(textOf(html)).toContain(slug === '2010-11' ? 'Europa van 2001/02Europa van 2025/26' : 'Europa van 2025/26')
    expect([...html.matchAll(/<option[^>]*>([^<]*)<\/option>/g)].map(([, label]) => label)).toContain(
      slug.replace('-', '/'),
    )
  })

  it.each(['onzin', '1980-81'])('is "niet gevonden" for %s', async (slug) => {
    await expect(render(slug)).rejects.toThrow('not found')
  })

  it('has a title and a canonical address of its own', async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ seizoen: '2001-02' }) })

    expect(metadata.title).toBe('Europa 2001/02')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/wedstrijden/europa/2001-02')
  })
})
