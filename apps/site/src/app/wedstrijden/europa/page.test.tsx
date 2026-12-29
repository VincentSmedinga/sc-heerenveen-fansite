import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllMatch } from '#src/matches'

import { getSearchWorld } from '#src/match-search-data'
import { getAllMatches, getEditedMatches, getMatchSeasons } from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { getMatchPages } from '#src/record-data'
import { earlierResults } from '#src/test-results'
import { withoutIcons } from '#src/without-icons'

import EuropeRoute, { generateMetadata } from './page'

// Only the queries are replaced: the page and its counting are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getEditedMatches: vi.fn(),
  getMatchSeasons: vi.fn(),
}))
vi.mock('#src/match-search-data', () => ({ getSearchWorld: vi.fn() }))
vi.mock('#src/opponents', () => ({ getSourcePages: vi.fn() }))
vi.mock('#src/record-data', () => ({ getMatchPages: vi.fn() }))

const [league, draw, cupDefeat] = earlierResults as [AllMatch, AllMatch, AllMatch]

const european = (opponent: string, opponentCountry: null | string, matchDate: string): AllMatch => ({
  ...league,
  competition: 'UEFA Cup',
  matchDate,
  opponent,
  opponentCountry,
  season: '2001/02',
})

// The three matches of 2025/26, two cup finals of 2001/02, one won after a shoot-out and one
// lost, and three European matches, against clubs of one country and of an unknown one.
const matches: AllMatch[] = [
  {
    ...cupDefeat,
    goalsAgainst: 1,
    goalsFor: 1,
    matchDate: '2002-05-01',
    penaltiesAgainst: 3,
    penaltiesFor: 4,
    round: 'Finale',
    season: '2001/02',
  },
  { ...cupDefeat, matchDate: '2001-05-01', round: 'Finale', season: '2000/01' },
  european('Beispiel FC', 'DE', '2001-09-13'),
  european('Muster 04', 'DE', '2001-09-27'),
  european('Onbekende Club', null, '2001-10-25'),
  league,
  draw,
  cupDefeat,
]

const render = async () => withoutIcons(renderToStaticMarkup(await EuropeRoute()))

const headingsOf = (html: string) =>
  [...html.matchAll(/<h([1-6])[^>]*?(?: id="([^"]+)")?>/g)].map(([, level, id]) => `${level} ${id ?? ''}`)

const keyFiguresOf = (html: string) =>
  [...(html.match(/<ul aria-label="Kerngetallen".*?<\/ul>/s)?.[0] ?? '').matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(
    ([, item]) => item?.replaceAll(/<[^>]*>/g, ''),
  )

const cardOf = (html: string, id: string) => {
  const from = html.indexOf(`id="${id}"`)

  return html.slice(from, html.indexOf('</section>', from))
}

const rowLinksOf = (card: string) => [...card.matchAll(/<th scope="row"><a href="([^"]+)"/g)].map(([, href]) => href)

const allHeadings = ['1 ', '2 per-seizoen', '2 europa-per-land']

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-23T13:40:00Z'))
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllMatches).mockResolvedValue(matches)
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2001/02', '2000/01'])
  vi.mocked(getMatchPages).mockResolvedValue(new Map())
  vi.mocked(getSearchWorld).mockResolvedValue({ clubs: [], matches: [], seasons: [] } as never)
  vi.mocked(getSourcePages).mockResolvedValue([
    { kind: 'results', language: 'nl', readAt: new Date('2026-10-23T10:00:00Z'), season: '2025/26', title: 'x' },
  ] as never)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /wedstrijden/europa', () => {
  it('has Europa as its only h1, then Per seizoen and Europa per land as h2', async () => {
    const html = await render()

    expect(headingsOf(html)).toEqual(allHeadings)
    expect(html).toContain('<h1 class="hf-heading-1">Europa</h1>')
    expect(html).not.toContain('Op deze pagina')
  })

  it('has two columns as wide as each other: the seasons on the left and the countries on the right', async () => {
    const html = await render()
    const sections = [...html.matchAll(/<section class="hf-page-section" style="[^"]+" aria-label="([^"]+)">/g)]

    expect(sections.map(([, label]) => label)).toEqual(['De seizoenen', 'De landen'])
    expect(html).toContain('--hf-page-columns:var(--hf-page-columns-equal)')
    expect(html.indexOf('id="per-seizoen"')).toBeLessThan(sections[1]!.index)
    expect(html.indexOf('id="europa-per-land"')).toBeGreaterThan(sections[1]!.index)
    expect(html).toContain('<section class="hf-card" aria-labelledby="europa-per-land">')
    expect(html).not.toContain('id="per-competitie"')
    expect(html).not.toContain('id="hoe-ver-we-kwamen"')
  })

  it('has a season picker with the European seasons, and no switch of the competitions', async () => {
    const html = await render()

    expect(html).toContain('action="/wedstrijden/europa/kies"')
    expect([...html.matchAll(/<option[^>]*>([^<]*)<\/option>/g)].map(([, label]) => label)).toEqual([
      'Alle seizoenen',
      '2001/02',
    ])
    expect(html).not.toContain('Welke wedstrijden')
  })

  it('has the European matches and the countries since the first season, and nothing of the cup', async () => {
    expect(keyFiguresOf(await render())).toEqual([
      '3 wedstrijden in Europa, gespeeld sinds 2000/01',
      '1 land, van onze Europese tegenstanders sinds 2000/01',
    ])
  })

  it('has every European match per country, the unknown one last', async () => {
    const card = cardOf(await render(), 'europa-per-land')

    expect(card).toContain('Duitsland')
    expect(card.indexOf('Duitsland')).toBeLessThan(card.indexOf('Land onbekend'))
  })

  it('has our European seasons under Per seizoen', async () => {
    expect(rowLinksOf(cardOf(await render(), 'per-seizoen'))).toEqual(['/wedstrijden/europa/2001-02'])
  })

  it('has the seasons alone when no European match is played yet', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([
      ...matches.filter((match) => match.competition !== 'UEFA Cup'),
      {
        ...european('Beispiel FC', 'DE', '2026-11-05'),
        goalsAgainst: null,
        goalsFor: null,
        round: 'Eerste ronde',
        season: '2026/27',
        status: 'scheduled',
      },
    ])

    const html = await render()

    expect(headingsOf(html)).toEqual(['1 ', '2 per-seizoen'])
    expect(html).not.toContain('aria-label="De landen"')
    expect(keyFiguresOf(html)).toEqual([])
  })

  it('credits Wikipedia', async () => {
    expect(await render()).toContain('Wikipedia')
  })

  it('shows the cards without the numbers of the search when its matches cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getSearchWorld).mockRejectedValue(new Error('down'))

    expect(headingsOf(await render())).toEqual(allHeadings)
    expect(error).toHaveBeenCalledWith('Could not read the matches for the links of /wedstrijden/europa: down')
  })

  it('has a sentence in place of the figures and the cards without a European match', async () => {
    vi.mocked(getAllMatches).mockResolvedValue(matches.filter((match) => match.competition !== 'UEFA Cup'))

    const html = await render()

    expect(html).toContain('We hebben nog geen Europese wedstrijden.')
    expect(html).toContain('<h1 class="hf-heading-1">Europa</h1>')
    expect(html).not.toContain('<h2')
    expect(html).not.toContain('Kerngetallen')
  })

  it('shows the error page when the database cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getAllMatches).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/wedstrijden/europa"')
    expect(error).toHaveBeenCalledWith('Could not read the matches of all seasons for /wedstrijden/europa: down')
    expect(await generateMetadata()).toMatchObject({ robots: { index: false } })
  })

  it('has a title and a description of its own', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Europa sinds 1990/91')
    expect(metadata.description).toContain('per land')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/wedstrijden/europa')
  })
})
