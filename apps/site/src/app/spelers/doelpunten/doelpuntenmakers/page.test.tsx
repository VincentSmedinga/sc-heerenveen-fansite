import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllTimeMatch } from '#src/all-time-players'

import { wikipediaSource } from '#src/match-sources'
import { getAllTimeMatches, getEditedMatches, getMatchSeasons, getMatchSource, getPersonSeasons } from '#src/matches'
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
  getPersonSeasons: vi.fn(),
}))
vi.mock('#src/opponents', () => ({ getSourcePages: vi.fn() }))

type Goal = AllTimeMatch['goals'][number]

const personId = (player: string) => [...player].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), 0)

const goal = (player: string, options: Partial<Goal> = {}): Goal => ({
  minute: 10,
  ours: true,
  ownGoal: false,
  penalty: false,
  personFamilyName: player,
  personFamilyNamePrefix: null,
  personGivenName: 'Pier',
  personId: personId(player),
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
  extraTime: false,
  goals,
  goalsAgainst: goals.filter((item) => !item.ours).length,
  goalsFor: goals.filter((item) => item.ours).length,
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

/** A scorer for each count, the first with the most goals. */
const scorers = (counts: number[]) =>
  counts.flatMap((count, index) => Array.from({ length: count }, () => goal(`Speler${index + 10}`)))

// Thirty players: the first with 30 goals down to the last with one, so the list goes far past
// the first ten and past the 25 the card had before. The fifth and the sixth share a place.
const counts = Array.from({ length: 30 }, (_, index) => (index === 5 ? 26 : 30 - index))

const matches: AllTimeMatch[] = [
  match('1998/99', scorers(counts)),
  // A match with a score and no scorers: we don't know them.
  match('2000/01', [], { goalsFor: 2 }),
  match('2001/02', [goal('Beker')], { competition: 'KNVB Beker' }),
  // Europe has a played match and no goal of ours.
  match('2002/03', [], { competition: 'UEFA Cup', goalsAgainst: 1 }),
]

const render = async (searchParams: Record<string, string | string[] | undefined> = {}) =>
  withoutIcons(renderToStaticMarkup(await Route({ searchParams: Promise.resolve(searchParams) })))

const text = (html: string) =>
  html
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()

const tableOf = (html: string) => /<table class="hf-top-scorers-table[^"]*">.*?<\/table>/s.exec(html)?.[0] ?? ''

/** The names in the row headers of the table, without the years. */
const namesOf = (html: string) =>
  [...tableOf(html).matchAll(/<th scope="row">(.*?)<\/th>/g)].map(([, cell]) =>
    text(cell!.replace(/<span class="hf-meta hf-top-scorers-folded-years">.*$/u, '')),
  )

const backLinkOf = (html: string) =>
  /<div class="hf-page-back"[^>]*><p><a href="([^"]*)"[^>]*>(.*?)<\/a>/.exec(html)?.slice(1) ?? []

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
  vi.mocked(getMatchSource).mockResolvedValue(wikipediaSource)
  vi.mocked(getPersonSeasons).mockResolvedValue(new Map([[personId('Speler10'), ['1998/99', '2001/02']]]))
  vi.mocked(getSourcePages).mockResolvedValue(sourcePages)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /spelers/doelpunten/doelpuntenmakers', () => {
  it('has the heading as its only heading, the line with the number of players, and a link back to the card', async () => {
    const html = await render()

    expect(html.match(/<h[1-6]/g)).toEqual(['<h1'])
    expect(html).toContain('<h1 class="hf-heading-1">Alle doelpuntenmakers sinds 1990/91</h1>')
    expect(text(html)).toContain('31 spelers scoorden voor ons, in alle competities. Met hun jaren bij de club.')
    expect(backLinkOf(html).map(text)).toEqual(['/spelers/doelpunten/alle#doelpuntenmakers', 'Doelpunten'])
    // The way back comes before the heading in the source.
    expect(html.indexOf('hf-page-back')).toBeLessThan(html.indexOf('<h1'))
  })

  it('has every scorer in one table with the years, and no button to show more', async () => {
    const html = await render()

    expect(namesOf(html)).toHaveLength(31)
    expect(namesOf(html)[0]).toBe('Pier Speler10')
    expect(namesOf(html).at(-1)).toBe('Pier Speler39')
    expect(tableOf(html)).toContain('<th class="hf-top-scorers-years-column" scope="col">Jaren</th>')
    expect(tableOf(html)).toContain('1998–2002')
    expect(tableOf(html)).toContain(
      '<caption class="hf-visually-hidden">Doelpuntenmakers van sc Heerenveen sinds 1998/99, in alle competities, met de jaren bij de club</caption>',
    )
    expect(html).not.toContain('<button')
    expect(text(html)).toContain('Van 1 van de 4 wedstrijden kennen we de doelpuntenmakers niet.')
  })

  it('gives players with as many goals a row each, and writes their place once', async () => {
    const rows = [...tableOf(await render()).matchAll(/<tr>(.*?)<\/tr>/g)].slice(1).map(([, row]) => text(row!))

    // Speler14 and Speler15 both have 26 goals, at place 5; Speler16 is seventh.
    expect(rows[4]).toContain('Speler14')
    expect(rows[4]).toMatch(/^5 /)
    expect(rows[5]).toContain('Speler15')
    expect(rows[5]).not.toMatch(/^5 /)
    expect(rows[5]).toContain('gedeeld 5')
    expect(rows[6]).toMatch(/^7 /)
  })

  it('has a switch of the competitions with their own address, and marks the choice', async () => {
    const html = await render()
    const choices = [...html.matchAll(/<a [^>]*href="(\/spelers\/doelpunten\/doelpuntenmakers[^"]*)"/g)].map(
      ([, href]) => href,
    )

    expect(choices).toEqual(
      ['', '?competitie=eredivisie', '?competitie=beker', '?competitie=europa'].map(
        (query) => `/spelers/doelpunten/doelpuntenmakers${query}`,
      ),
    )
    expect(html.indexOf('<h1')).toBeLessThan(html.indexOf('hf-page-toolbar'))
    expect(html.indexOf('hf-page-toolbar')).toBeLessThan(html.indexOf('<table'))
  })

  it('counts the chosen competition, keeps the choice on the way back and says the words of the choice', async () => {
    const cup = await render({ competitie: 'beker' })

    expect(namesOf(cup)).toEqual(['Pier Beker'])
    expect(text(cup)).toContain(
      '1 speler scoorde voor ons, in de KNVB Beker en de Johan Cruijff Schaal. Met de jaren bij de club.',
    )
    expect(backLinkOf(cup)[0]).toBe('/spelers/doelpunten/alle?competitie=beker#doelpuntenmakers')

    const league = await render({ competitie: 'eredivisie' })

    expect(text(league)).toContain('30 spelers scoorden voor ons, in de Eredivisie.')
    expect(backLinkOf(league)[0]).toBe('/spelers/doelpunten/alle?competitie=eredivisie#doelpuntenmakers')
  })

  it('keeps the link back and the switch and says so when nobody scored in the competition', async () => {
    const html = await render({ competitie: 'europa' })

    expect(html).toContain('<div class="hf-card"><p>We hebben nog geen doelpuntenmakers.</p></div>')
    expect(html).not.toContain('<table')
    expect(html).not.toContain('scoorden voor ons')
    expect(backLinkOf(html)[0]).toBe('/spelers/doelpunten/alle?competitie=europa#doelpuntenmakers')
    expect(html).toContain('hf-page-toolbar')
  })

  it('says that we have no results without a played match, and has no switch', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([])

    const html = await render()

    expect(html).toContain('We hebben nog geen uitslagen.')
    expect(html).not.toContain('<table')
    expect(html).not.toContain('hf-page-toolbar')
    expect(backLinkOf(html)[0]).toBe('/spelers/doelpunten/alle#doelpuntenmakers')
  })

  it('credits the source under the card', async () => {
    const html = await render()

    expect(html).toContain('Wikipedia')
    expect(html.indexOf('<table')).toBeLessThan(html.indexOf('Wikipedia'))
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
    expect(html).toContain('href="/spelers/doelpunten/doelpuntenmakers"')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('/spelers/doelpunten/doelpuntenmakers'))
    expect(await generateMetadata()).toEqual({ robots: { index: false }, title: 'Er ging iets mis' })
  })

  it('has a title of its own, a description with the source and the canonical link', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Alle doelpuntenmakers sinds 1990/91')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/spelers/doelpunten/doelpuntenmakers')
    expect(metadata.description).toContain('Bron: Wikipedia')
  })
})
