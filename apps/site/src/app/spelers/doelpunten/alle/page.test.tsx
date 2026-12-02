import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllTimeMatch } from '#src/all-time-players'

import {
  getAllTimeMatches,
  getEditedMatches,
  getMatchSeasons,
  getMatchSource,
  getPersonSeasons,
  getPersonTraits,
} from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { matchSeasons, sourcePages } from '#src/test-opponents'
import { withoutIcons } from '#src/without-icons'

import AllSeasonsPlayerGoalsPage, { generateMetadata } from './page'

// Only the queries are replaced: the page is the real one.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllTimeMatches: vi.fn(),
  getEditedMatches: vi.fn(),
  getMatchSeasons: vi.fn(),
  getMatchSource: vi.fn(),
  getPersonSeasons: vi.fn(),
  getPersonTraits: vi.fn(),
}))
vi.mock('#src/opponents', () => ({ getSourcePages: vi.fn() }))

type Goal = AllTimeMatch['goals'][number]

const goal = (player: string, options: Partial<Goal> = {}): Goal => ({
  minute: 10,
  ours: true,
  ownGoal: false,
  penalty: false,
  personFamilyName: player,
  personFamilyNamePrefix: null,
  personGivenName: 'Pier',
  personId: [...player].reduce((sum, letter) => sum + letter.charCodeAt(0), 0),
  personSlug: null,
  player,
  playerId: null,
  playerPage: null,
  stoppageMinutes: null,
  ...options,
})

const match = (season: string, goals: Goal[], options: Partial<AllTimeMatch> = {}): AllTimeMatch => ({
  competition: 'Eredivisie',
  dataSource: 'wikipedia',
  goals,
  goalsAgainst: goals.filter((item) => !item.ours).length,
  goalsFor: goals.filter((item) => item.ours).length,
  home: true,
  matchDate: `${season.slice(0, 4)}-09-12`,
  opponent: 'FC Proef',
  round: 'Speelronde 1',
  season,
  status: 'played',
  ...options,
})

/** Twelve scorers with 12 down to 1 goals, so there are places beyond the first ten. */
const manyScorers = Array.from({ length: 12 }, (_, round) =>
  match(
    '1998/99',
    Array.from({ length: 12 - round }, (_, index) => goal(`Speler${String.fromCharCode(65 + index)}`)),
    { matchDate: `1998-09-${String(round + 1).padStart(2, '0')}`, round: `Speelronde ${round + 20}` },
  ),
)

const matches: AllTimeMatch[] = [
  ...manyScorers,
  match('2003/04', [goal('Drie'), goal('Drie'), goal('Drie', { penalty: true }), goal('Eigen', { ownGoal: true })]),
  // A match with a score and no scorers: we don't know them.
  match('2000/01', [], { goalsFor: 2 }),
  match('2001/02', [goal('Beker')], { competition: 'KNVB Beker' }),
]

const render = async (searchParams: Record<string, string | string[] | undefined> = {}) =>
  withoutIcons(renderToStaticMarkup(await AllSeasonsPlayerGoalsPage({ searchParams: Promise.resolve(searchParams) })))

const keyFiguresOf = (html: string) =>
  [...html.matchAll(/<li class="hf-card hf-key-figure"[^>]*>(.*?)<\/li>/gs)].map(([, item]) =>
    item!
      .replaceAll(/<[^>]*>/g, ' ')
      .replaceAll(/\s+/g, ' ')
      .replaceAll(' ,', ',')
      .trim(),
  )

/** The digest of the error that `notFound()` throws, which Next.js answers. */
const digestOf = async (promise: Promise<unknown>) =>
  promise.then(
    () => undefined,
    (error: unknown) => (error as { digest?: string }).digest,
  )

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-23T13:40:00Z'))
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllTimeMatches).mockResolvedValue(matches)
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getMatchSeasons).mockResolvedValue(matchSeasons)
  vi.mocked(getMatchSource).mockResolvedValue('wikipedia')
  vi.mocked(getPersonSeasons).mockResolvedValue(new Map())
  vi.mocked(getPersonTraits).mockResolvedValue(new Map())
  vi.mocked(getSourcePages).mockResolvedValue(sourcePages)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page with all seasons, /spelers/doelpunten/alle', () => {
  it('has the heading Doelpunten and a picker that has Alle seizoenen first and chosen', async () => {
    const html = await render()
    const options = [...html.matchAll(/<option value="([^"]+)"( selected="")?>/g)].map(([, value, selected]) => [
      value,
      selected !== undefined,
    ])

    expect(html.match(/<h1[^>]*>.*?<\/h1>/g)).toEqual(['<h1 class="hf-heading-1">Doelpunten</h1>'])
    expect(options[0]).toEqual(['alle', true])
    expect(html).toMatch(/<form [^>]*action="\/spelers\/doelpunten\/kies"/)
  })

  it('has one card, Doelpuntenmakers, with the anchor of the card of a season and the years, and no card without a goal to show', async () => {
    const html = await render()

    expect([...html.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id)).toEqual(['doelpuntenmakers'])
    expect(html).not.toContain('topscorers-sinds-1990-91')
    expect(html).not.toContain('hf-heading-alias')
    expect(html).toContain('<th class="hf-top-scorers-years-column" scope="col">Jaren</th>')
    expect(html).toContain('De top 10 van 14 spelers die scoorden sinds 1998/99')
    expect(html).toContain('Toon de top 25')
    expect(html).not.toContain('doelpunten-per-linie')
    expect(html).not.toContain('Op deze pagina')
  })

  it('has the cards Doelpunten per linie and Doelpunten per land in the side column when we know the line and the country', async () => {
    vi.mocked(getPersonTraits).mockResolvedValue(
      new Map(
        matches.flatMap((item) => item.goals).map((item) => [item.personId!, { country: 'NL', line: 'aanvaller' }]),
      ),
    )

    const html = await render()

    expect([...html.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id)).toEqual([
      'doelpuntenmakers',
      'doelpunten-per-linie',
      'doelpunten-per-land',
    ])
    expect(html.indexOf('id="doelpuntenmakers"')).toBeLessThan(html.indexOf('style="grid-area:side"'))
    expect(html.indexOf('id="doelpunten-per-linie"')).toBeGreaterThan(html.indexOf('style="grid-area:side"'))
  })

  it('has the key figures count every match since the first season, and says from how many matches they come', async () => {
    const html = await render()

    // The 12 matches of 1998/99 have 78 goals, 2003/04 has 3 and the cup 1. The own goal of the
    // opponent is nobody's goal.
    expect(keyFiguresOf(html)).toEqual([
      '82 doelpunten van spelers, in alle competities sinds 1998/99',
      '14 spelers scoorden, in alle competities sinds 1998/99',
      '1 strafschop benut, in alle competities sinds 1998/99',
      '1 eigen doelpunt, 1 voor ons, 0 tegen ons',
    ])
    expect(html).toContain('Op basis van 14 van de 15 wedstrijden.')
  })

  it('follows the choice of competition in the key figures and the card', async () => {
    const html = await render({ competitie: 'beker' })

    expect(keyFiguresOf(html)[0]).toBe('1 doelpunt van spelers, in de Beker sinds 1998/99')
    expect(html).toContain('<p>1 speler heeft gescoord sinds 1998/99</p>')
    expect(html).toContain('href="/spelers/doelpunten/alle?competitie=eredivisie"')
  })

  it('says that we have no results without a played match', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([])

    const html = await render()

    expect(html).toContain('We hebben nog geen uitslagen.')
    expect(html).not.toContain('<h2')
    expect(html).not.toContain('Kerngetallen')
  })

  it('has the key figures and a sentence in place of the card when matches are played and nobody scored', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([match('2003/04', [])])

    const html = await render()

    expect(keyFiguresOf(html)[0]).toBe('0 doelpunten van spelers, in alle competities sinds 2003/04')
    expect(html).toContain('We hebben nog geen doelpuntenmakers. Kijk straks nog eens.')
    expect(html).not.toContain('<h2')
  })

  it('is "niet gevonden" for a choice of competition that is not known, or given twice', async () => {
    expect(await digestOf(render({ competitie: 'onzin' }))).toContain('404')
    expect(await digestOf(render({ competitie: ['beker', 'beker'] }))).toContain('404')
  })

  it('shows the error page in the HTML, and logs the reason, when the database cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getAllTimeMatches).mockRejectedValue(new Error('connect ECONNREFUSED'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/spelers/doelpunten/alle"')
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('Could not read the matches for /spelers/doelpunten/alle'),
    )
    expect(await generateMetadata()).toEqual({ robots: { index: false }, title: 'Er ging iets mis' })
  })

  it('has a title of its own, a description and the canonical link', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Doelpunten sinds 1990/91')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/spelers/doelpunten/alle')
    expect(metadata.description).toContain('doelpuntenmakers')
    expect(metadata.description!.length).toBeLessThanOrEqual(160)
  })
})
