import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllTimeMatch } from '#src/all-time-players'

import { getAllTimeMatches, getEditedMatches, getMatchSeasons, getMatchSource, getPersonBirthDates } from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { getReportAddresses } from '#src/report-data'
import { sourcePages } from '#src/test-opponents'
import { withoutIcons } from '#src/without-icons'

import PlayerRecordsRoute from './page'

// Only the queries are replaced: the page is the real one.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllTimeMatches: vi.fn(),
  getEditedMatches: vi.fn(),
  getMatchSeasons: vi.fn(),
  getMatchSource: vi.fn(),
  getPersonBirthDates: vi.fn(),
}))
vi.mock('#src/report-data', () => ({ getReportAddresses: vi.fn() }))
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
  status: 'played',
  ...options,
})

const render = async (searchParams: Record<string, string | string[] | undefined> = {}) =>
  withoutIcons(renderToStaticMarkup(await PlayerRecordsRoute({ searchParams: Promise.resolve(searchParams) })))

const textOf = (html: string) => html.replaceAll(/<[^>]*>/g, ' ').replaceAll(/\s+/g, ' ')

const idsOf = (html: string) => [...html.matchAll(/aria-labelledby="([^"]+)"/g)].map(([, id]) => id)

const matches: AllTimeMatch[] = [
  match('2003/04', [goal('Drie', { minute: 1 }), goal('Drie', { minute: 25 }), goal('Drie', { minute: 32 })]),
  // A match with a score and no scorers: we don't know them.
  match('2000/01', [], { goalsFor: 2 }),
  match('2001/02', [goal('Beker', { minute: null })], { competition: 'KNVB Beker' }),
]

beforeEach(() => {
  vi.mocked(getAllTimeMatches).mockResolvedValue(matches)
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getMatchSeasons).mockResolvedValue(['2003/04', '2001/02', '2000/01'])
  vi.mocked(getMatchSource).mockResolvedValue('wikipedia')
  vi.mocked(getPersonBirthDates).mockResolvedValue(new Map([[goal('Drie').personId!, '1980-01-01']]))
  vi.mocked(getReportAddresses).mockResolvedValue(new Map())
  vi.mocked(getSourcePages).mockResolvedValue(sourcePages)
})

describe('/spelers/records', () => {
  it('has the three cards in the order of a phone: Uitschieters, Leeftijd, Snelheid', async () => {
    const html = await render()

    expect(idsOf(html)).toEqual(['uitschieters', 'leeftijd', 'snelheid'])
    expect(textOf(html)).toContain('Meeste doelpunten in één wedstrijd')
    expect(textOf(html)).toContain('Meeste doelpunten in één seizoen')
    expect(textOf(html)).toContain('Meeste doelpunten in één kalenderjaar')
    expect(textOf(html)).toContain('Jongste doelpuntenmaker')
    expect(textOf(html)).toContain('Snelste hattrick 31 minuten')
    expect(textOf(html)).toContain('Laatste doelpunt')
  })

  it('has Leeftijd soft, as the narrow column is, and the wide cards white', async () => {
    const html = await render()

    expect(html.match(/hf-card-soft/g)).toHaveLength(1)
    expect(html).toMatch(
      /<section[^>]*hf-card-soft[^>]*aria-labelledby="leeftijd"|<section[^>]*aria-labelledby="leeftijd"[^>]*hf-card-soft/,
    )
  })

  it('computes the sentences about missing data, for the choice of the page', async () => {
    const all = textOf(await render())

    expect(all).toContain('Van 1 van de 3 wedstrijden kennen we de doelpunten niet.')
    expect(all).toContain('Van 1 van de 4 doelpunten kennen we de minuut niet.')

    const cup = textOf(await render({ competitie: 'beker' }))

    expect(cup).not.toContain('kennen we de doelpunten niet')
  })

  it('leaves out a card without data', async () => {
    const cup = await render({ competitie: 'beker' })

    expect(idsOf(cup)).toEqual(['uitschieters'])
    expect(textOf(cup)).not.toContain('Snelste doelpunt')
  })

  it('links to the records of the matches, with the choice', async () => {
    expect(await render({ competitie: 'beker' })).toContain('href="/wedstrijden/records?competitie=beker"')
  })

  it('is not found for an unknown choice', async () => {
    await expect(render({ competitie: 'onzin' })).rejects.toMatchObject({ digest: expect.stringContaining('404') })
  })
})
