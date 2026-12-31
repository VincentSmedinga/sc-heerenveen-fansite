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

const penalty = (personId: number, familyName: string): Goal => ({
  minute: 10,
  ours: true,
  ownGoal: false,
  penalty: true,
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

const match = (goals: Goal[], competition: AllTimeMatch['competition'] = 'Eredivisie'): AllTimeMatch => ({
  competition,
  dataSource: 'wikipedia',
  extraTime: false,
  goals,
  goalsAgainst: 0,
  goalsFor: goals.length,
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
})

// Seven players, more than the card shows; two of them share the first place.
const names = ['Acker', 'Bakker', 'Dijk', 'Evers', 'Faber', 'Gerrits', 'Hof']
const matches = [
  match([...names.map((name, index) => penalty(index + 1, name)), penalty(1, 'Acker'), penalty(2, 'Bakker')]),
  match([penalty(3, 'Dijk')], 'KNVB Beker'),
  match([], 'UEFA Cup'),
]

const render = async (searchParams: Record<string, string> = {}) =>
  withoutIcons(renderToStaticMarkup(await Route({ searchParams: Promise.resolve(searchParams) })))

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

describe('the page /spelers/doelpunten/strafschoppen', () => {
  it('has every player with a penalty, shared places as on the card, the sentence and the way back', async () => {
    const html = await render()

    expect(html).toContain('<h1 class="hf-heading-1">Strafschopnemers sinds 1990/91</h1>')
    expect(html).toContain('7 spelers benutten een strafschop voor ons.')
    for (const name of names) {
      expect(html).toContain(name)
    }
    // Acker, Bakker and Dijk took two each, so they share the first row.
    expect(html.match(/<tr[ >]/g)).toHaveLength(3)
    expect(html).toContain('10 van de 10 doelpunten waren strafschoppen (100%)')
    expect(html).toContain('href="/spelers/doelpunten/alle#strafschopnemers"')
    expect(html).toContain('hf-page-toolbar')
  })

  it('counts the chosen competition and keeps it on the way back', async () => {
    const html = await render({ competitie: 'beker' })

    expect(html).toContain('1 speler benutte een strafschop voor ons.')
    expect(html).not.toContain('Acker')
    expect(html).toContain('href="/spelers/doelpunten/alle?competitie=beker#strafschopnemers"')
  })

  it('keeps the sentence and the line of missing data of the card when nobody scored a penalty', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([
      match([{ ...penalty(1, 'Acker'), penalty: false }]),
      { ...match([]), goalsFor: 2 },
    ])
    const html = await render()

    expect(html).toContain('We kennen geen benutte strafschop in deze wedstrijden.')
    expect(html).toContain('Ons enige doelpunt was geen strafschop')
    expect(html).toContain('Van 1 van de 2 wedstrijden kennen we de doelpuntenmakers niet.')
  })

  it('says so when a competition has no penalty', async () => {
    const html = await render({ competitie: 'europa' })

    expect(html).toContain('We kennen geen benutte strafschop in deze wedstrijden.')
    expect(html).not.toContain('<table')
  })

  it('has a title of its own and the canonical link', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Strafschopnemers sinds 1990/91')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/spelers/doelpunten/strafschoppen')
  })
})
