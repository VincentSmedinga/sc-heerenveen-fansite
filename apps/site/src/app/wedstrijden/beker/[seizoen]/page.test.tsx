import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllMatch } from '#src/matches'
import type { RecordFigures } from '#src/record-figures'

import { anchorProblems, cupSeasonAnchors, cupShieldAnchor } from '#src/anchors'
import AllPlayersRoute from '#src/app/spelers/speeltijd/[seizoen]/alle-spelers/page'
import { getAllMatches, getEditedMatches, getMatchData, getMatchSeasons } from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { getLiveRecords, getPreviewAddresses, getRecordAddresses } from '#src/record-data'
import { getSeasonRecordFigures } from '#src/season-record-figures'
import { matchData } from '#src/test-matches'
import { earlierResults } from '#src/test-results'
import { withoutIcons } from '#src/without-icons'

import SeasonCupRoute, { generateMetadata } from './page'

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
vi.mock('#src/players-without-matches-data', () => ({ loadSeasonRoster: vi.fn() }))
vi.mock('#src/season-record-figures', () => ({ getSeasonRecordFigures: vi.fn() }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found')
  },
  usePathname: () => '/wedstrijden/beker',
}))

const cupDefeat = earlierResults[2]!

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

const cup = (season: string, own: Partial<AllMatch> = {}): AllMatch => ({
  ...cupDefeat,
  goals: [goal],
  goalsAgainst: 2,
  goalsFor: 1,
  matchDate: `${season.slice(0, 4)}-10-28`,
  round: 'Tweede ronde',
  season,
  ...own,
})

// The cup of 2000/01, 2001/02 (won) and 2025/26; 2010/11 has only a league match.
const matches: AllMatch[] = [
  cup('2000/01'),
  cup('2001/02', { goalsAgainst: 0, goalsFor: 2, round: 'Finale' }),
  cup('2025/26'),
  { ...cup('2010/11'), competition: 'Eredivisie' },
]

const figures = (own: Partial<RecordFigures> = {}): RecordFigures => ({
  goalsFor: 0,
  known: 0,
  maxMinutes: 0,
  played: 1,
  players: [],
  seasonHasRecords: false,
  ...own,
})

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
  withoutIcons(renderToStaticMarkup(await SeasonCupRoute({ params: Promise.resolve({ seizoen: season }) })))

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
    matches: matches.filter((match) => match.season === season),
    season: season!,
  }))
  vi.mocked(getSourcePages).mockResolvedValue([])
  vi.mocked(getRecordAddresses).mockResolvedValue(new Map())
  vi.mocked(getLiveRecords).mockResolvedValue(new Set())
  vi.mocked(getPreviewAddresses).mockResolvedValue(new Map())
  vi.mocked(getSeasonRecordFigures).mockResolvedValue(figures())
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page of a season of the cup', () => {
  it('has the figures, the matches, the players, the season links and the credit, in this order', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue(figures({ known: 1, players: [player] }))

    const html = await render('2001-02')
    const marks = [
      'aria-label="Kerngetallen"',
      'id="uitslagen-knvb-beker"',
      'id="spelers"',
      'aria-label="Vorig en volgend seizoen"',
      'Wikipedia',
    ]

    expect(marks.map((mark) => html.indexOf(mark)).toSorted((a, b) => a - b)).toEqual(
      marks.map((mark) => html.indexOf(mark)),
    )
    expect(marks.every((mark) => html.includes(mark))).toBe(true)
    expect(textOf(html)).toContain('Gewonnen de beker, in de finale')
    expect(textOf(html)).toContain('voor en tegen in 1 wedstrijd')
    expect(html).toContain('hf-card-soft')
    expect(textOf(html)).toContain('Alleen de beker')
    expect(html).toContain('href="/spelers/speeltijd/2001-02/alle-spelers?competitie=beker"')
  })

  // 2001/02 with the Johan Cruijff Schaal of the summer before it, lost 1-5.
  const withShield = [
    ...matches,
    cup('2001/02', {
      competition: 'Johan Cruijff Schaal',
      goalsAgainst: 5,
      goalsFor: 1,
      matchDate: '2001-07-25',
      round: 'Finale',
    }),
  ]
  const playShield = () => {
    vi.mocked(getAllMatches).mockResolvedValue(withShield)
    vi.mocked(getMatchData).mockImplementation(async (season) => ({
      ...matchData,
      matches: withShield.filter((match) => match.season === season),
      season: season!,
    }))
  }

  it('shows the Johan Cruijff Schaal in a card of its own, before the KNVB Beker', async () => {
    playShield()
    vi.mocked(getSeasonRecordFigures).mockResolvedValue(figures({ known: 1, played: 2, players: [player] }))

    const html = await render('2001-02')

    expect([...html.matchAll(/<h2[^>]*? id="([^"]+)"/g)].map(([, id]) => id)).toEqual([
      cupShieldAnchor,
      ...cupSeasonAnchors,
    ])
    expect(anchorProblems('/wedstrijden/beker/2001-02', html, [cupShieldAnchor, ...cupSeasonAnchors])).toEqual([])
    expect(textOf(html)).toContain('3–5')
    expect(textOf(html)).toContain('voor en tegen in 2 wedstrijden')
    // How far we got is the KNVB Beker alone.
    expect(textOf(html)).toContain('Gewonnen de beker, in de finale')
    expect(textOf(html)).toContain('Alleen de KNVB Beker en de Johan Cruijff Schaal.')
    expect(textOf(html)).toContain(
      'Alle spelers die speelden voor sc Heerenveen in de KNVB Beker en de Johan Cruijff Schaal van 2001/02',
    )
    expect(getSeasonRecordFigures).toHaveBeenCalledWith('2001/02', 'cup')
  })

  it('counts the goal of the Schaal in a season without line-ups', async () => {
    playShield()

    const html = await render('2001-02')

    expect(textOf(html)).toContain('Alleen de KNVB Beker en de Johan Cruijff Schaal. Van deze')
    expect(textOf(html)).toContain(
      'De spelers van sc Heerenveen in de KNVB Beker en de Johan Cruijff Schaal van 2001/02 met een doelpunt of een kaart',
    )
    // One goal in the cup and one in the Schaal.
    expect(html).toMatch(/Jansen.*?<td[^>]*>2<\/td>/s)
  })

  it('has the same figures as the page behind "Alle cijfers"', async () => {
    playShield()
    // Other figures for the whole season, so a page that reads those shows other goals.
    vi.mocked(getSeasonRecordFigures).mockImplementation(async (_season, competition) =>
      figures({
        known: 2,
        played: 2,
        players: [{ ...player, goals: competition === 'cup' ? 7 : 9 }],
        seasonHasRecords: true,
      }),
    )

    const card = await render('2001-02')
    const all = withoutIcons(
      renderToStaticMarkup(
        await AllPlayersRoute({
          params: Promise.resolve({ seizoen: '2001-02' }),
          searchParams: Promise.resolve({ competitie: 'beker' }),
        }),
      ),
    )

    expect(card).toContain('href="/spelers/speeltijd/2001-02/alle-spelers?competitie=beker"')

    for (const html of [card, all]) {
      expect(html).toMatch(/<td[^>]*>7<\/td>/)
      expect(html).not.toMatch(/<td[^>]*>9<\/td>/)
    }
  })

  it('links to the seasons with a cup match before and after it, and to all seasons', async () => {
    const html = await render('2001-02')
    const nav = html.match(/<nav aria-label="Vorig en volgend seizoen".*?<\/nav>/s)?.[0] ?? ''

    expect([...nav.matchAll(/href="([^"]+)"/g)].map(([, href]) => href)).toEqual([
      '/wedstrijden/beker/2000-01',
      '/wedstrijden/beker',
      '/wedstrijden/beker/2025-26',
    ])
    expect(textOf(nav)).toContain('2000/01\u00a0· Tweede ronde')
  })

  it('has the season in the picker, with all seasons and the seasons of the cup', async () => {
    const html = await render('2010-11')

    expect([...html.matchAll(/<option[^>]*>([^<]*)<\/option>/g)].map(([, label]) => label)).toEqual([
      'Alle seizoenen',
      '2025/26',
      '2010/11',
      '2001/02',
      '2000/01',
    ])
  })

  it('has the goals and the cards of a season without line-ups, without a link to all figures', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue(figures({ players: [{ ...player, yellowCards: 1 }] }))

    const html = await render('2025-26')

    expect(textOf(html)).toContain('Alleen de beker. Twee keer geel in een wedstrijd telt als 1 gele en 1 rode kaart.')
    expect(textOf(html)).toContain('Van deze wedstrijden hebben we geen opstellingen.')
    expect(textOf(html)).toContain('Jan Jansen')
    expect(html).not.toContain('alle-spelers')
    expect(html).not.toContain('minuten')
  })

  it('says how two yellow cards count when every match has a line-up (#2950)', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue(
      figures({ known: 1, played: 1, players: [player], seasonHasRecords: true }),
    )

    const html = await render('2025-26')

    expect(textOf(html)).toContain('Alleen de beker. Twee keer geel in een wedstrijd telt als 1 gele en 1 rode kaart.')
    expect(textOf(html)).toContain('minuten')
  })

  it('counts every goal and gives a scorer without a line-up a row when only some matches have one (#2834)', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue(figures({ known: 1, played: 2, players: [] }))

    const html = await render('2025-26')

    expect(textOf(html)).toContain(
      'Alleen de beker. Twee keer geel in een wedstrijd telt als 1 gele en 1 rode kaart. Doelpunten en kaarten tellen ook de wedstrijden zonder opstelling. De andere cijfers komen uit 1 van de 2 wedstrijden, die met een opstelling.',
    )
    expect(textOf(html)).toContain('Jan Jansen')
    expect(textOf(html)).toContain('niet bekend')
  })

  it('says it in a sentence without line-ups, scorers or cards', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([cup('2025/26', { goals: [] })])
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: [cup('2025/26', { goals: [] })] })

    const html = await render('2025-26')

    expect(textOf(html)).toContain('Van deze wedstrijden hebben we geen opstellingen en geen doelpuntenmakers.')
    expect(html).not.toContain('<table')
  })

  it('has no figures and no players without a played match', async () => {
    const coming = cup('2026/27', { goals: [], goalsAgainst: null, goalsFor: null, status: 'scheduled' })

    vi.mocked(getAllMatches).mockResolvedValue([coming])
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: [coming] })

    const html = await render('2026-27')

    expect(html).toContain('id="uitslagen-knvb-beker"')
    expect(html).not.toContain('Kerngetallen')
    expect(html).not.toContain('id="spelers"')
  })

  it.each([
    ['2010-11', 'In 2010/11 speelden we niet in de beker.'],
    ['2026-27', 'Van 2026/27 hebben we nog geen bekerwedstrijden.'],
  ])('says that %s has no cup match, with the nearest seasons that have one', async (slug, sentence) => {
    const html = await render(slug)

    expect(textOf(html)).toContain(sentence)
    expect(html).toContain('Beker van alle seizoenen')
    expect(html).not.toContain('uitslagen-knvb-beker')
    expect(textOf(html)).toContain(slug === '2010-11' ? 'Beker van 2001/02Beker van 2025/26' : 'Beker van 2025/26')
  })

  // Only the Schaal of the summer: no match of the KNVB Beker (#2823).
  const shieldOnly = (season: string) => {
    const only = [
      ...matches,
      cup(season, {
        competition: 'Johan Cruijff Schaal',
        matchDate: `${season.slice(0, 4)}-07-25`,
        neutral: true,
        round: 'Finale',
        stadium: 'Teststadion',
      }),
    ]

    vi.mocked(getAllMatches).mockResolvedValue(only)
    vi.mocked(getMatchData).mockImplementation(async (wanted) => ({
      ...matchData,
      matches: only.filter((match) => match.season === wanted),
      season: wanted!,
    }))
  }

  it.each([
    ['2010-11', '2010/11', 'In 2010/11 speelden we niet in de KNVB Beker.'],
    ['2026-27', '2026/27', 'Van 2026/27 hebben we nog geen bekerwedstrijden.'],
  ])('has the page of %s with only the Schaal, with a sentence for the cup', async (slug, season, sentence) => {
    shieldOnly(season)
    vi.mocked(getSeasonRecordFigures).mockResolvedValue(figures({ known: 1, players: [player] }))

    const html = await render(slug)

    expect(textOf(html)).toContain('1 wedstrijd, om de Johan Cruijff Schaal')
    expect(textOf(html)).toContain('voor en tegen')
    expect(textOf(html)).toContain('Teststadion')
    expect(html.indexOf(`id="${cupShieldAnchor}"`)).toBeLessThan(html.indexOf(sentence))
    expect(html.indexOf(sentence)).toBeLessThan(html.indexOf('id="spelers"'))
    expect(html).not.toContain('uitslagen-knvb-beker')
    expect(html).not.toContain('Beker van alle seizoenen')
    // The picker and the links between the seasons are of the KNVB Beker alone.
    expect(html).not.toContain(`href="/wedstrijden/beker/${slug}"`)
    expect([...html.matchAll(/<option[^>]*>([^<]*)<\/option>/g)].map(([, label]) => label)).not.toContain(
      season === '2010/11' ? '2026/27' : '2010/11',
    )
  })

  it.each(['onzin', '1980-81'])('is "niet gevonden" for %s', async (slug) => {
    await expect(render(slug)).rejects.toThrow('not found')
  })

  it('shows the error page when the database cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getSeasonRecordFigures).mockRejectedValue(new Error('down'))

    const html = await render('2001-02')

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/wedstrijden/beker/2001-02"')
  })

  it('has a title, a description and a canonical address of its own, for this season too', async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ seizoen: '2025-26' }) })

    expect(metadata.title).toBe('KNVB Beker 2025/26')
    expect(metadata.description).toContain('KNVB Beker van 2025/26')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/wedstrijden/beker/2025-26')
  })
})
