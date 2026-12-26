import type { ReactNode } from 'react'

import { DataTable, type DataTableTextRow } from '@fansite/design-system'
import { isValidElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllTimeMatch } from '#src/all-time-players'

import { getAllTimeMatches, getEditedMatches, getMatchSeasons, getMatchSource, getReportSeasons } from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { getReportAddresses } from '#src/report-data'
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
  getReportSeasons: vi.fn(),
}))
vi.mock('#src/report-data', () => ({ getReportAddresses: vi.fn() }))
vi.mock('#src/opponents', () => ({ getSourcePages: vi.fn() }))

type Goal = AllTimeMatch['goals'][number]

const goal = (familyName: string, options: Partial<Goal> = {}): Goal => ({
  minute: 10,
  ours: true,
  ownGoal: false,
  penalty: false,
  personFamilyName: familyName,
  personFamilyNamePrefix: null,
  personGivenName: 'Pier',
  personId: [...familyName].reduce((sum, letter) => sum + letter.charCodeAt(0), 0),
  personSlug: null,
  player: familyName,
  playerId: null,
  playerPage: null,
  stoppageMinutes: null,
  ...options,
})

/** The goals of one player in a match. */
const goalsOf = (familyName: string, count: number, options: Partial<Goal> = {}) =>
  Array.from({ length: count }, () => goal(familyName, options))

const match = (date: string, goals: Goal[], options: Partial<AllTimeMatch> = {}): AllTimeMatch => ({
  competition: 'Eredivisie',
  dataSource: 'wikipedia',
  extraTime: false,
  goals,
  goalsAgainst: 1,
  goalsFor: goals.length,
  home: true,
  matchDate: date,
  neutral: false,
  opponent: 'FC Proef',
  penaltiesAgainst: null,
  penaltiesFor: null,
  round: 'Speelronde 1',
  season: '1998/99',
  status: 'played',
  ...options,
})

const matches: AllTimeMatch[] = [
  // Two players with a hattrick in one match, one of them of four goals.
  match('2005-04-22', [...goalsOf('Proefman', 4), ...goalsOf('Bakker', 3, { personFamilyNamePrefix: 'van' })], {
    goalsAgainst: 0,
    opponent: 'Testdorp FC',
    season: '2004/05',
  }),
  // The oldest one, away and lost.
  match('1998-10-03', goalsOf('Zandstra', 3), {
    goalsAgainst: 4,
    home: false,
    opponent: 'Nepstad SV',
    season: '1998/99',
  }),
  // The newest one, in the cup.
  match('2010-09-12', goalsOf('Acker', 3), { competition: 'KNVB Beker', opponent: 'AGOVV', season: '2010/11' }),
  // A match with a score and no scorers: we don't know them.
  match('2000-10-07', [], { goalsFor: 2, season: '2000/01' }),
  // Europe has a played match without a hattrick.
  match('2002-09-18', goalsOf('Acker', 2), { competition: 'UEFA Cup', season: '2002/03' }),
]

const render = async (searchParams: Record<string, string | string[] | undefined> = {}) =>
  withoutIcons(renderToStaticMarkup(await Route({ searchParams: Promise.resolve(searchParams) })))

const text = (html: string) =>
  html
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()

const tableOf = (html: string) => /<table[^>]*>.*?<\/table>/s.exec(html)?.[0] ?? ''

/** The rows of the table as text, without the header. */
const rowsOf = (html: string) =>
  [...(/<tbody>(.*?)<\/tbody>/s.exec(tableOf(html))?.[1] ?? '').matchAll(/<tr>(.*?)<\/tr>/g)].map(([, row]) =>
    text(row!),
  )

const backLinkOf = (html: string) =>
  /<div class="hf-page-back"[^>]*><p><a href="([^"]*)"[^>]*>(.*?)<\/a>/.exec(html)?.slice(1) ?? []

/** The rows the page gives the table, with what they sort on. */
const tableRows = async () => {
  const find = (node: ReactNode): readonly DataTableTextRow[] | undefined => {
    if (Array.isArray(node)) {
      return node.map(find).find((rows) => rows !== undefined)
    }
    if (!isValidElement<{ children?: ReactNode; rows?: readonly DataTableTextRow[] }>(node)) {
      return undefined
    }

    return node.type === DataTable ? node.props.rows : find(node.props.children)
  }

  return find(await Route({ searchParams: Promise.resolve({}) })) ?? []
}

const digestOf = async (promise: Promise<unknown>) =>
  promise.then(
    () => undefined,
    (error: unknown) => (error as { digest?: string }).digest,
  )

beforeEach(() => {
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllTimeMatches).mockResolvedValue(matches)
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getMatchSeasons).mockResolvedValue(matchSeasons)
  vi.mocked(getMatchSource).mockResolvedValue('wikipedia')
  vi.mocked(getReportSeasons).mockResolvedValue([])
  vi.mocked(getReportAddresses).mockResolvedValue(new Map())
  vi.mocked(getSourcePages).mockResolvedValue(sourcePages)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /spelers/doelpunten/hattricks', () => {
  it('has the heading as its only heading, the line with the number, and a link back to the card', async () => {
    const html = await render()

    expect(html.match(/<h[1-6]/g)).toEqual(['<h1'])
    expect(html).toContain('<h1 class="hf-heading-1">Hattricks sinds 1990/91</h1>')
    expect(text(html)).toContain('4 hattricks voor ons, de nieuwste bovenaan.')
    expect(backLinkOf(html).map(text)).toEqual(['/spelers/doelpunten/alle#hattricks-en-strafschoppen', 'Doelpunten'])
    expect(html.indexOf('hf-page-back')).toBeLessThan(html.indexOf('<h1'))
  })

  it('has a row for every hattrick, the newest first, with the day, the player and the match', async () => {
    const html = await render()

    expect(rowsOf(html)).toEqual([
      '12 sep 2010 Pier Acker AGOVV thuis 3–1 , 3 tegen 1, gewonnen',
      '22 apr 2005 Pier van Bakker Testdorp FC thuis 7–0 , 7 tegen 0, gewonnen',
      '22 apr 2005 Pier Proefman (4 doelpunten) Testdorp FC thuis 7–0 , 7 tegen 0, gewonnen',
      '3 okt 1998 Pier Zandstra Nepstad SV uit 4–3 , 4 tegen 3, verloren',
    ])
  })

  it('follows the shoot-out in the result of a match that had one, won away or lost at home', async () => {
    const cup = { competition: 'KNVB Beker' as const, goalsAgainst: 3 }
    vi.mocked(getAllTimeMatches).mockResolvedValue([
      match('2009-05-17', goalsOf('Proefman', 3), {
        ...cup,
        home: false,
        opponent: 'Nepstad SV',
        penaltiesAgainst: 4,
        penaltiesFor: 5,
      }),
      match('2008-03-01', goalsOf('Acker', 3), {
        ...cup,
        opponent: 'Testdorp FC',
        penaltiesAgainst: 3,
        penaltiesFor: 1,
      }),
    ])
    const html = await render()

    expect(rowsOf(html)).toEqual([
      '17 mei 2009 Pier Proefman Nepstad SV uit 3–3 , 3 tegen 3, na strafschoppen 4 tegen 5, gewonnen (4–5 n.s. )',
      '1 mrt 2008 Pier Acker Testdorp FC thuis 3–3 , 3 tegen 3, na strafschoppen 1 tegen 3, verloren (1–3 n.s. )',
    ])
    expect(tableOf(html)).toContain('hf-short-match-win')
    expect(tableOf(html)).toContain('hf-short-match-loss')
  })

  it('says "n.v." after a match with extra time (#2644)', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([
      match('2010-09-12', goalsOf('Acker', 3), { competition: 'KNVB Beker', extraTime: true }),
    ])

    expect(tableOf(await render())).toContain('class="hf-short-match-extra-time')
  })

  it('says the number of goals behind a name from four goals on, and not for three', async () => {
    const table = tableOf(await render())

    expect(table).toContain('<span class="hf-meta hf-player-name-meta">(4 doelpunten)</span>')
    expect(table).not.toContain('(3 doelpunten)')
  })

  it('is a table with a hidden caption, column headers and the days as row headers, and plain headers without JavaScript', async () => {
    const html = await render()
    const table = tableOf(html)

    expect(table).toContain(
      '<caption class="hf-visually-hidden">Alle hattricks voor sc Heerenveen sinds 1998/99, in alle competities</caption>',
    )
    expect([...table.matchAll(/<th [^>]*scope="col">(.*?)<\/th>/g)].map(([, cell]) => text(cell!))).toEqual([
      'Datum',
      'Speler',
      'Wedstrijd',
    ])
    expect([...table.matchAll(/<th class="hf-data-table-quiet" scope="row">/g)]).toHaveLength(4)
    expect(html).not.toContain('<button')
  })

  it('sorts the day on the date, the player on the surname and the match on the opponent', async () => {
    const rows = await tableRows()

    expect(rows.map((row) => row.sortHeader)).toEqual(['2010-09-12', '2005-04-22', '2005-04-22', '1998-10-03'])
    expect(rows.map((row) => row.cells.map((cell) => (cell as { sortValue: string }).sortValue))).toEqual([
      ['Acker, Pier', 'AGOVV'],
      ['Bakker, Pier', 'Testdorp FC'],
      ['Proefman, Pier', 'Testdorp FC'],
      ['Zandstra, Pier', 'Nepstad SV'],
    ])
    // Two hattricks of one match have the same day, so each row has an id of its own.
    expect(new Set(rows.map((row) => row.id)).size).toBe(rows.length)
  })

  it('links a player with a page, and a match with a page', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([
      match('2005-04-22', goalsOf('Proefman', 3, { personSlug: 'pier-proefman' }), { season: '2004/05' }),
    ])
    vi.mocked(getReportSeasons).mockResolvedValue(['2004/05'])
    vi.mocked(getReportAddresses).mockResolvedValue(
      new Map([['Eredivisie|Speelronde 1', '/wedstrijden/2004-05/2005-04-22-fc-proef']]),
    )

    const table = tableOf(await render())

    expect(table).toContain('href="/spelers/pier-proefman"')
    expect(table).toContain('href="/wedstrijden/2004-05/2005-04-22-fc-proef"')
  })

  it('says under the table for how many matches we do not know the goals', async () => {
    const html = await render()

    expect(text(html)).toContain('Van 1 van de 5 wedstrijden kennen we de doelpunten niet.')
    expect(html.indexOf('</table>')).toBeLessThan(html.indexOf('kennen we de doelpunten niet'))
  })

  it('counts the chosen competition, with the choice on the way back and "1 hattrick" for one', async () => {
    const cup = await render({ competitie: 'beker' })

    expect(rowsOf(cup)).toHaveLength(1)
    expect(text(cup)).toContain('1 hattrick voor ons.')
    expect(text(cup)).not.toContain('de nieuwste bovenaan.')
    expect(backLinkOf(cup)[0]).toBe('/spelers/doelpunten/alle?competitie=beker#hattricks-en-strafschoppen')
    expect(cup).toContain('hf-page-toolbar')
  })

  it('keeps the link back and the switch and says so when the competition has no hattrick', async () => {
    const html = await render({ competitie: 'europa' })

    expect(html).toContain('<div class="hf-card"><p>We kennen geen hattrick in deze wedstrijden.</p></div>')
    expect(html).not.toContain('<table')
    expect(html).not.toContain('voor ons')
    expect(backLinkOf(html)[0]).toBe('/spelers/doelpunten/alle?competitie=europa#hattricks-en-strafschoppen')
    expect(html).toContain('hf-page-toolbar')
  })

  it('says that we have no results without a played match, and has no switch', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([])

    const html = await render()

    expect(html).toContain('We hebben nog geen uitslagen.')
    expect(html).not.toContain('<table')
    expect(html).not.toContain('hf-page-toolbar')
  })

  it('credits the source under the card', async () => {
    const html = await render()

    expect(html.indexOf('</table>')).toBeLessThan(html.indexOf('Wikipedia'))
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
    expect(html).toContain('href="/spelers/doelpunten/hattricks"')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('/spelers/doelpunten/hattricks'))
    expect(await generateMetadata()).toEqual({ robots: { index: false }, title: 'Er ging iets mis' })
  })

  it('has a title of its own, a description with the source and the canonical link', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Hattricks sinds 1990/91')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/spelers/doelpunten/hattricks')
    expect(metadata.description).toContain('Bron: Wikipedia')
  })
})
