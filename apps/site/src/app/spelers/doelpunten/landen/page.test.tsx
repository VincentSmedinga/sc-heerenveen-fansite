import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllTimeMatch } from '#src/all-time-players'

import { wikipediaSource } from '#src/match-sources'
import { getAllTimeMatches, getEditedMatches, getMatchSeasons, getMatchSource, getPersonTraits } from '#src/matches'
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
  getPersonTraits: vi.fn(),
}))
vi.mock('#src/opponents', () => ({ getSourcePages: vi.fn() }))

const goal = (personId: number): AllTimeMatch['goals'][number] => ({
  minute: 10,
  ours: true,
  ownGoal: false,
  penalty: false,
  personFamilyName: 'Proef',
  personFamilyNamePrefix: null,
  personGivenName: 'Pier',
  personId,
  personSlug: null,
  player: 'Proef',
  playerId: null,
  playerPage: null,
  stoppageMinutes: null,
})

const countries = ['NL', 'DK', 'SE', 'IS', 'NO', 'FI']

const match: AllTimeMatch = {
  competition: 'Eredivisie',
  dataSource: 'wikipedia',
  extraTime: false,
  goals: countries.map((_, index) => goal(index + 1)),
  goalsAgainst: 0,
  goalsFor: countries.length,
  home: true,
  matchDate: '1998-09-12',
  neutral: false,
  opponent: 'FC Proef',
  penaltiesAgainst: null,
  penaltiesFor: null,
  round: 'Speelronde 1',
  season: '1998/99',
  stadium: null,
  status: 'played',
}

// A European match without a goal of ours.
const european: AllTimeMatch = { ...match, competition: 'UEFA Cup', goals: [], goalsFor: 0 }

const render = async (searchParams: Record<string, string> = {}) =>
  withoutIcons(renderToStaticMarkup(await Route({ searchParams: Promise.resolve(searchParams) })))

beforeEach(() => {
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllTimeMatches).mockResolvedValue([match, european])
  vi.mocked(getPersonTraits).mockResolvedValue(
    new Map(countries.map((country, index) => [index + 1, { country, line: null }])),
  )
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getMatchSeasons).mockResolvedValue(matchSeasons)
  vi.mocked(getMatchSource).mockResolvedValue(wikipediaSource)
  vi.mocked(getSourcePages).mockResolvedValue(sourcePages)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /spelers/doelpunten/landen', () => {
  it('has every country, the words of the card and the way back', async () => {
    const html = await render()

    expect(html).toContain('<h1 class="hf-heading-1">Doelpunten per land sinds 1990/91</h1>')
    expect(html).toContain('6 landen, de meeste doelpunten bovenaan.')
    expect(html.match(/hf-bar-list-row/g)).toHaveLength(6)
    // What the chart shows stands above it, what it leaves out under it (#2950).
    expect(html.indexOf('Het land van de doelpuntenmaker.')).toBeLessThan(html.indexOf('hf-bar-list-row'))
    expect(html.indexOf('Eigen doelpunten tellen niet mee.')).toBeGreaterThan(html.lastIndexOf('hf-bar-list-row'))
    expect(html).toContain('href="/spelers/doelpunten/alle#doelpunten-per-land"')
    expect(html).toContain('hf-page-toolbar')
  })

  it('says the sentence of the card when a competition has no goal', async () => {
    const html = await render({ competitie: 'europa' })

    expect(html).toContain('We kennen nog geen doelpunten per land van')
    expect(html).not.toContain('hf-bar-list')
    expect(html).toContain('href="/spelers/doelpunten/alle?competitie=europa#doelpunten-per-land"')
  })

  it('says of how many matches we do not know the scorers, and nothing when we know them all', async () => {
    expect(await render()).not.toContain('kennen we de doelpuntenmakers niet')

    vi.mocked(getAllTimeMatches).mockResolvedValue([match, { ...match, goals: [], round: 'Speelronde 2' }])

    expect(await render()).toContain('Van 1 van de 2 wedstrijden kennen we de doelpuntenmakers niet.')
  })

  it('has a title of its own and the canonical link', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Doelpunten per land sinds 1990/91')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/spelers/doelpunten/landen')
  })
})
