import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllTimeMatch } from '#src/all-time-players'

import { wikipediaSource } from '#src/match-sources'
import { getAllTimeMatches, getEditedMatches, getMatchSeasons, getMatchSource } from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { matchSeasons, sourcePages } from '#src/test-opponents'
import { withoutIcons } from '#src/without-icons'

import Route, { generateMetadata } from './page'

// Only the queries are replaced: the page is the real one.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllTimeMatches: vi.fn(),
  getEditedMatches: vi.fn(),
  getMatchSeasons: vi.fn(),
  getMatchSource: vi.fn(),
}))
vi.mock('#src/opponents', () => ({ getSourcePages: vi.fn() }))

type Goal = AllTimeMatch['goals'][number]

const goal = (personId: number, familyName: string): Goal => ({
  minute: 10,
  ours: true,
  ownGoal: false,
  penalty: false,
  personFamilyName: familyName,
  personFamilyNamePrefix: null,
  personGivenName: 'Pier',
  personId,
  personSlug: null,
  player: familyName,
  playerId: null,
  playerPage: null,
  stoppageMinutes: null,
})

const match = (season: string, goals: Goal[], options: Partial<AllTimeMatch> = {}): AllTimeMatch => ({
  competition: 'Eredivisie',
  dataSource: 'wikipedia',
  extraTime: false,
  goals,
  goalsAgainst: 0,
  goalsFor: goals.length,
  home: true,
  matchDate: `${season.slice(0, 4)}-09-12`,
  neutral: false,
  opponent: 'FC Proef',
  penaltiesAgainst: null,
  penaltiesFor: null,
  round: 'Speelronde 1',
  season,
  stadium: null,
  status: 'played',
  ...options,
})

// Seven seasons, more than the card shows. In 2001/02 two players share the first place, and in
// 2002/03 a match has a score and no scorers, so we don't know them all. The cup counts too.
const matches: AllTimeMatch[] = [
  match('1998/99', [goal(1, 'Een')]),
  match('1999/00', [goal(1, 'Een')]),
  match('2000/01', [goal(2, 'Twee')], { competition: 'KNVB Beker' }),
  match('2001/02', [goal(2, 'Twee'), goal(1, 'Een')]),
  match('2002/03', [goal(1, 'Een'), goal(1, 'Een'), goal(1, 'Een')]),
  match('2002/03', [], { goalsFor: 1, matchDate: '2002-10-12' }),
  match('2003/04', [goal(3, 'Drie'), goal(3, 'Drie')]),
  match('2004/05', [goal(3, 'Drie')]),
]

const render = async () => withoutIcons(renderToStaticMarkup(await Route()))

const text = (html: string) =>
  html
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()

const tableOf = (html: string) => /<table[^>]*class="hf-data-table[^"]*"[^>]*>.*?<\/table>/s.exec(html)?.[0] ?? ''

/** The rows of the table as text, from the newest season down. */
const rowsOf = (html: string) =>
  [...tableOf(html).matchAll(/<tr[^>]*>(.*?)<\/tr>/gs)].slice(1).map(([, row]) => text(row!))

const backLinkOf = (html: string) =>
  /<div class="hf-page-back"[^>]*><p><a href="([^"]*)"[^>]*>(.*?)<\/a>/.exec(html)?.slice(1) ?? []

beforeEach(() => {
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllTimeMatches).mockResolvedValue(matches)
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getMatchSeasons).mockResolvedValue(matchSeasons)
  vi.mocked(getMatchSource).mockResolvedValue(wikipediaSource)
  vi.mocked(getSourcePages).mockResolvedValue(sourcePages)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /spelers/selecties/clubtopscorers', () => {
  it('has the heading as its only heading, the line with the number of seasons, and a link back to the card', async () => {
    const html = await render()

    expect(html.match(/<h[1-6]/g)).toEqual(['<h1'])
    expect(html).toContain('<h1 class="hf-heading-1">Clubtopscorers sinds 1990/91</h1>')
    expect(text(html)).toContain('De clubtopscorer van elk van de 7 seizoenen, het nieuwste bovenaan.')
    expect(backLinkOf(html).map(text)).toEqual(['/spelers/selecties#clubtopscorer-per-seizoen', 'Selecties'])
    expect(html.indexOf('hf-page-back')).toBeLessThan(html.indexOf('<h1'))
    // There is nothing to choose: no switch and no choice in any address.
    expect(html).not.toContain('hf-page-toolbar')
    expect(html).not.toContain('competitie=')
  })

  it('has every season in one table, the newest first, with no button to show more', async () => {
    const html = await render()

    expect(rowsOf(html).map((row) => row.match(/\d{4}\/\d{2}/)?.[0])).toEqual([
      '2004/05',
      '2003/04',
      '2002/03',
      '2001/02',
      '2000/01',
      '1999/00',
      '1998/99',
    ])
    expect(html).not.toContain('<button')
    expect(tableOf(html)).toContain(
      '<caption class="hf-visually-hidden">De clubtopscorer per seizoen van sc Heerenveen, in alle competities, met zijn doelpunten</caption>',
    )
    expect(tableOf(html)).toMatch(/<th scope="col"[^>]*>Seizoen<\/th><th scope="col"[^>]*>Speler<\/th>/)
  })

  it('has the players who share the first place in one row', async () => {
    const shared = rowsOf(await render()).find((row) => row.includes('2001/02'))

    expect(shared).toContain('Pier Een , Pier Twee')
    expect(shared).toMatch(/ 1$/)
  })

  it('links each season to Doelpunten of that season, and says so to a screen reader', async () => {
    const html = await render()

    expect(tableOf(html)).toContain(
      '<a href="/spelers/doelpunten/1998-99"><span class="hf-visually-hidden">Doelpunten van </span><span class="hf-data-table-whole">1998/99</span></a>',
    )
  })

  it('has a footnote at a season of which we do not know every scorer, and says it counts every match', async () => {
    const html = await render()

    expect(rowsOf(html).find((row) => row.includes('2002/03'))).toContain('*')
    expect(rowsOf(html).filter((row) => row.includes('*'))).toHaveLength(1)
    expect(text(html)).toContain(
      '* Van een deel van de wedstrijden van dit seizoen kennen we de doelpuntenmakers niet.',
    )
    expect(html).toContain('<p class="hf-meta hf-text-remark">In alle wedstrijden</p>')
  })

  it('names nobody for a season of which we know too few scorers, and says so in a footnote (#2610)', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([
      ...matches,
      match('2007/08', [goal(4, 'Vier')]),
      match('2007/08', [], { goalsFor: 9, matchDate: '2007-10-12' }),
    ])

    const html = await render()
    const row = rowsOf(html)[0]!

    expect(row).toContain('onbekend')
    expect(row).not.toContain('Vier')
    expect(row).toContain('niet bekend')
    expect(row).toContain('We kennen de maker van 1 van de 10 doelpunten.')
  })

  it('says 1 seizoen for one season', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue(matches.slice(0, 1))

    const html = await render()

    expect(text(html)).toContain('De clubtopscorer van 1 seizoen.')
    expect(text(html)).not.toContain('het nieuwste bovenaan')
  })

  it('says that we know no club top scorer yet, with the link back and no line or table', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([])

    const html = await render()

    expect(html).toContain('<div class="hf-card"><p>We kennen nog geen clubtopscorer.</p></div>')
    expect(html).not.toContain('<table')
    expect(text(html)).not.toContain('De clubtopscorer van')
    expect(backLinkOf(html)[0]).toBe('/spelers/selecties#clubtopscorer-per-seizoen')
  })

  it('credits the source under the card', async () => {
    const html = await render()

    expect(html.indexOf('<table')).toBeLessThan(html.indexOf('Wikipedia'))
  })

  it('shows the error page in the HTML, and logs the reason, when the database cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getAllTimeMatches).mockRejectedValue(new Error('connect ECONNREFUSED'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/spelers/selecties/clubtopscorers"')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('/spelers/selecties/clubtopscorers'))
    expect(await generateMetadata()).toEqual({ robots: { index: false }, title: 'Er ging iets mis' })
  })

  it('has a title of its own, a description with the source and the canonical link', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Clubtopscorers sinds 1990/91')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/spelers/selecties/clubtopscorers')
    expect(metadata.description).toContain('Bron: Wikipedia')
  })
})
