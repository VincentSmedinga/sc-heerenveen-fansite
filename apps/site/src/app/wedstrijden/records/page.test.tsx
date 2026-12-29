import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllMatch } from '#src/matches'

import Shortcuts from '#src/app/@shortcuts/wedstrijden/records/page'
import { expectShortcuts } from '#src/expect-shortcuts'
import { getAllMatches, getEditedMatches, getFinalPlaces, getLeagueTotals, getMatchSeasons } from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { getMatchPages } from '#src/record-data'
import { matchData } from '#src/test-matches'
import { earlierResults } from '#src/test-results'
import { withoutIcons } from '#src/without-icons'

import RecordsRoute, { generateMetadata } from './page'

// Only the queries are replaced: the page and its counting are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getEditedMatches: vi.fn(),
  getFinalPlaces: vi.fn(),
  getLeagueTotals: vi.fn(),
  getMatchSeasons: vi.fn(),
}))
vi.mock('#src/opponents', () => ({ getSourcePages: vi.fn() }))
vi.mock('#src/record-data', () => ({ getMatchPages: vi.fn() }))

// The three matches of 2025/26, a match of the current season and one of the Eerste divisie
// from the archive of the old fansite.
const matches: AllMatch[] = [
  {
    ...(matchData.matches[0] as PublicMatch),
    clubName: null,
    clubSlug: null,
    competition: 'Eerste divisie',
    dataSource: 'oude-fansite',
    matchDate: '1991-09-01',
    opponent: 'Ouwe Bekende',
    opponentCountry: null,
    season: '1991/92',
  },
  ...earlierResults,
  {
    ...(matchData.matches[0] as PublicMatch),
    clubName: null,
    clubSlug: null,
    opponentCountry: null,
    season: '2026/27',
  },
]

// 248 matches of the Eredivisie in 1990/91, so the 250th is the second of 2025/26, which has
// two of them. 1991/92 was in the Eerste divisie, and doesn't count.
const leagueTotals = {
  firstDivision: ['1991/92'],
  totals: [
    { goalsFor: 400, played: 248, season: '1990/91', won: 90 },
    { goalsFor: 5, played: 2, season: '2025/26', won: 1 },
  ],
}

const render = async (searchParams: Record<string, string | string[]> = {}) =>
  withoutIcons(renderToStaticMarkup(await RecordsRoute({ searchParams: Promise.resolve(searchParams) })))

const headingsOf = (html: string) =>
  [...html.matchAll(/<h([1-6])[^>]*?(?: id="([^"]+)")?>/g)].map(([, level, id]) => `${level} ${id ?? ''}`)

const cardOf = (html: string, id: string) => {
  const from = html.indexOf(`id="${id}"`)

  return html.slice(from, html.indexOf('</section>', from))
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-23T13:40:00Z'))
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllMatches).mockResolvedValue(matches)
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getFinalPlaces).mockResolvedValue([])
  vi.mocked(getLeagueTotals).mockResolvedValue(leagueTotals)
  vi.mocked(getMatchPages).mockResolvedValue(new Map())
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '1991/92'])
  vi.mocked(getSourcePages).mockResolvedValue([
    { kind: 'results', language: 'nl', readAt: new Date('2026-10-23T10:00:00Z'), season: '2026/27', title: 'x' },
  ] as never)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /wedstrijden/records', () => {
  it('has Records as its only h1, then Uitschieters, Reeksen and Mijlpalen as h2', async () => {
    const html = await render()

    expect(headingsOf(html)).toEqual(['1 ', '2 uitschieters', '2 reeksen', '2 mijlpalen'])
    expect(html).toContain('<h1 class="hf-heading-1">Records</h1>')
    expect(html).not.toContain('Kerngetallen')
  })

  it('has the wide column and the narrow one, each a section with a name, with their surfaces', async () => {
    const html = await render()
    const sections = [...html.matchAll(/<section class="hf-page-section" style="[^"]+" aria-label="([^"]+)">/g)]

    expect(sections.map(([, label]) => label)).toEqual(['De uitschieters en de reeksen', 'De mijlpalen'])
    expect(html).toContain('--hf-page-columns:var(--hf-page-columns-side)')

    for (const id of ['uitschieters', 'reeksen']) {
      expect(html, id).toContain(`<section class="hf-card hf-card-shareable" aria-labelledby="${id}">`)
    }

    expect(html).toContain('<section class="hf-card hf-card-soft hf-card-shareable" aria-labelledby="mijlpalen">')
  })

  it('has the switch of competition as its one choice, without a season picker', async () => {
    const html = await render()

    expect(html).toContain('href="/wedstrijden/records?competitie=beker"')
    expect(html).not.toContain('<select')
  })

  it('has the extremes in Uitschieters, without the longest runs', async () => {
    const card = cardOf(await render(), 'uitschieters')

    for (const name of ['Grootste zege', 'Meeste doelpunten']) {
      expect(card).toContain(name)
    }

    expect(card).not.toContain('Langste reeks')
  })

  it('has the card Mijlpalen with the matches in which we reached them', async () => {
    const card = cardOf(await render(), 'mijlpalen').replaceAll(/<[^>]*>/g, '')

    expect(card).toContain('250e wedstrijd')
    expect(card).toContain('Alleen de Eredivisie sinds 1990/91, ook bij een andere keuze')
    expect(card).toContain('Testdorp FC')
    expect(card).toContain('Volgende: de 100e zege, nog 9 te gaan.')
  })

  it('counts the Eredivisie alone, whatever the choice, so the card is the same for every choice', async () => {
    const all = cardOf(await render(), 'mijlpalen')

    for (const competitie of ['eredivisie', 'play-offs', 'beker', 'europa']) {
      expect(cardOf(await render({ competitie }), 'mijlpalen'), competitie).toBe(all)
    }

    expect(all).toContain(
      'Alleen de Eredivisie sinds 1990/91, ook bij een andere keuze. In 1991/92 speelden we in de Eerste divisie.',
    )
  })

  it('asks for the pages of the matches of the rows only', async () => {
    await render()

    // The cards Uitschieters and Reeksen ask for the pages of their own matches too.
    expect(vi.mocked(getMatchPages).mock.calls.map(([matches]) => matches)).toContainEqual([
      expect.objectContaining({ competition: 'Eredivisie', opponent: 'Testdorp FC', season: '2025/26' }),
    ])
  })

  it('has no card without a reached milestone', async () => {
    vi.mocked(getLeagueTotals).mockResolvedValue({
      firstDivision: [],
      totals: [{ goalsFor: 5, played: 3, season: '2025/26', won: 1 }],
    })

    const html = await render()

    expect(html).not.toContain('mijlpalen')
    expect(html).not.toContain('aria-label="De mijlpalen"')
  })

  it('shows the page without the card Mijlpalen when the standings can not be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getLeagueTotals).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).not.toContain('id="mijlpalen"')
    expect(html).toContain('id="uitschieters"')
    expect(error).toHaveBeenCalledWith('Could not read the milestones for /wedstrijden/records: down')
  })

  it('has the longest runs and the series of wins in one card, the series closed', async () => {
    const html = await render()
    const card = cardOf(html, 'reeksen')

    expect(card).toContain('Langste reeks zonder nederlaag')
    expect(card).toContain('Langste reeks zonder zege')
    // The win in the Eerste divisie of 1991/92 and the first of 2025/26: a draw follows.
    expect(card.replaceAll(/<[^>]*>/g, ' ').replaceAll(/\s+/g, ' ')).toContain(
      '2 1 sep 1991 tot 20 sep 2025 Seizoenen 1991/92 tot 2025/26. De 2 wedstrijden van 1 sep 1991 tot 20 sep 2025',
    )
    expect(card).toContain('<details class="hf-disclosure hf-disclosure-plain">')
    expect(card).not.toContain('Loopt nog')
    expect(card).toContain('Alle wedstrijden tellen, ook de beker en Europa. Een zege na strafschoppen telt mee.')
  })

  it('follows the choice with Reeksen, and has no table without two wins in a row', async () => {
    expect(cardOf(await render({ competitie: 'eredivisie' }), 'reeksen')).toContain('Alleen de competitie telt.')

    const cup = cardOf(await render({ competitie: 'beker' }), 'reeksen')

    expect(cup).toContain('Langste reeks zonder')
    expect(cup).not.toContain('<table')
  })

  it('asks for the pages of the matches of the series only', async () => {
    await render()

    expect(vi.mocked(getMatchPages).mock.calls.map(([matches]) => matches)).toContainEqual([
      expect.objectContaining({ matchDate: '1991-09-01', season: '1991/92' }),
      expect.objectContaining({ matchDate: '2025-09-20', season: '2025/26' }),
    ])
  })

  it('shows the page without the card Reeksen when the pages of its matches can not be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getMatchPages).mockImplementation(async (wanted) =>
      wanted.length === 2 ? Promise.reject(new Error('down')) : new Map(),
    )

    const html = await render()

    expect(html).not.toContain('id="reeksen"')
    expect(html).toContain('id="mijlpalen"')
    expect(error).toHaveBeenCalledWith('Could not read the series for /wedstrijden/records: down')
  })

  it.each([{ competitie: 'onzin' }, { competitie: ['beker', 'beker'] }])(
    'is "niet gevonden" for the choice %o',
    async (searchParams) => {
      await expect(render(searchParams)).rejects.toMatchObject({ digest: expect.stringContaining('404') })
    },
  )

  it('has a sentence in place of the cards without a single result', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([])

    const html = await render()

    expect(html).toContain('We hebben nog geen uitslagen.')
    expect(html).not.toContain('<h2')
  })

  it('has a title and a description of its own', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Records sinds 1990/91')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/wedstrijden/records')
    expect(metadata.description).toContain('De grootste uitslagen, de langste reeksen en de mijlpalen')
    expect(metadata.description!.length).toBeLessThanOrEqual(160)
  })
})

describe('the bar "Op deze pagina:"', () => {
  it('has a link to each card of the page, in its order', async () => {
    expect(expectShortcuts(await Shortcuts({ searchParams: Promise.resolve({}) }), await render())).toBe(3)
  })
})

describe('a league season with results we do not know, on Records', () => {
  it('is said under Uitschieters, from the table of the season', async () => {
    const row = { goalDifference: 0, played: 34, points: 0, pointsDeducted: 0, position: 2 }
    vi.mocked(getFinalPlaces).mockResolvedValue([
      { now: false, row: { ...row, competition: 'Eerste divisie' }, season: '1991/92' },
    ])

    expect(cardOf(await render(), 'uitschieters')).toContain(
      'Van 33 van de 34 competitiewedstrijden van 1991/92 kennen we de uitslag niet.',
    )
  })
})
