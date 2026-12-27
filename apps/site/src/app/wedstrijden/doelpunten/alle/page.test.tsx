import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllMatch } from '#src/matches'

import Shortcuts from '#src/app/@shortcuts/wedstrijden/doelpunten/alle/page'
import { expectShortcuts } from '#src/expect-shortcuts'
import { getSearchWorld } from '#src/match-search-data'
import { getAllMatches, getEditedMatches, getMatchSeasons, getPersonTraits } from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { themeMatches } from '#src/test-theme-matches'
import { withoutIcons } from '#src/without-icons'

import AllSeasonsGoalsPage, { generateMetadata } from './page'

// Only the queries are replaced: the counting is the real one.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getEditedMatches: vi.fn(),
  getMatchSeasons: vi.fn(),
  getPersonTraits: vi.fn(),
}))
vi.mock('#src/match-search-data', () => ({ getSearchWorld: vi.fn() }))
vi.mock('#src/opponents', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getSourcePages: vi.fn(),
}))

// The three matches of 2025/26 and a goalless one of an older season.
const matches: AllMatch[] = [
  {
    ...themeMatches[0]!,
    goals: [],
    goalsAgainst: 0,
    goalsFor: 0,
    matchDate: '2001-09-01',
    opponent: 'Ouwe Bekende',
    season: '2001/02',
  },
  ...themeMatches,
]

const render = async (searchParams: Record<string, string | string[]> = {}) =>
  withoutIcons(renderToStaticMarkup(await AllSeasonsGoalsPage({ searchParams: Promise.resolve(searchParams) })))

const keyFiguresOf = (html: string) =>
  [...(html.match(/<ul aria-label="Kerngetallen".*?<\/ul>/s)?.[0] ?? '').matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(
    ([, item]) => item?.replaceAll(/<[^>]*>/g, ''),
  )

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
  vi.mocked(getPersonTraits).mockResolvedValue(new Map())
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2001/02'])
  vi.mocked(getSearchWorld).mockResolvedValue({ clubs: [], matches, seasons: [] } as never)
  vi.mocked(getSourcePages).mockResolvedValue([
    { kind: 'results', language: 'nl', readAt: new Date('2026-10-23T10:00:00Z'), season: '2025/26', title: 'x' },
  ] as never)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /wedstrijden/doelpunten/alle', () => {
  it('has the theme as its only h1 and the same five cards as a season, in the same order', async () => {
    const html = await render()
    const headings = [...html.matchAll(/<h([1-6])[^>]*?(?: id="([^"]+)")?>/g)].map(
      ([, level, id]) => `${level} ${id ?? ''}`,
    )

    expect(headings).toEqual([
      '1 ',
      '2 doelpunten-per-kwartier',
      '2 doelpunten-in-een-wedstrijd',
      '2 de-nul-gehouden',
      '2 strafschoppen',
      '2 wie-scoorden',
    ])
    expect(html).toContain('<h1 class="hf-heading-1">Doelpunten</h1>')
    expect(html).toMatch(/<option value="alle" selected="">Alle seizoenen<\/option>/)
    expect(html).toContain('action="/wedstrijden/doelpunten/kies"')
  })

  it('has the card Per linie with the goals of every season, and leaves it out without a known line (#2694)', async () => {
    expect(await render()).not.toContain('per-linie')

    const [scored] = themeMatches.flatMap((match) => match.goals).filter((goal) => goal.ours && !goal.ownGoal)
    const goalsOf = (personId: number, count: number) => Array.from({ length: count }, () => ({ ...scored!, personId }))
    vi.mocked(getAllMatches).mockResolvedValue([
      { ...matches[0]!, goals: goalsOf(2, 3), season: '1990/91' },
      { ...matches[0]!, goals: goalsOf(1, 4), season: '2010/11' },
    ])
    vi.mocked(getPersonTraits).mockResolvedValue(
      new Map([
        [1, { country: null, line: 'aanvaller' }],
        [2, { country: null, line: 'verdediger' }],
      ]),
    )

    expect(cardOf(await render(), 'per-linie')).toContain('4 doelpunten van aanvallers en 3 van verdedigers.')
  })

  it('asks for the line of every goal of the chosen competition only, over all seasons (#2694)', async () => {
    const [scored] = themeMatches.flatMap((match) => match.goals).filter((goal) => goal.ours && !goal.ownGoal)
    const goalsOf = (personId: number, count: number) => Array.from({ length: count }, () => ({ ...scored!, personId }))
    vi.mocked(getAllMatches).mockResolvedValue([
      { ...matches[0]!, competition: 'Eredivisie', goals: goalsOf(1, 4), season: '2010/11' },
      { ...matches[0]!, competition: 'KNVB Beker', goals: goalsOf(2, 1), season: '1990/91' },
    ])
    vi.mocked(getPersonTraits).mockResolvedValue(new Map([[1, { country: null, line: 'aanvaller' }]]))

    expect(cardOf(await render(), 'per-linie')).toContain('Niet van elk doelpunt kennen we de linie.')
    expect(cardOf(await render({ competitie: 'eredivisie' }), 'per-linie')).toContain('4 doelpunten van aanvallers.')
  })

  it('counts every season in the three key figures, since the first season', async () => {
    expect(keyFiguresOf(await render())).toEqual([
      '5–6 doelpunten, voor en tegen in alle competities sinds 2001/02',
      '1,25 doelpunten per wedstrijd, door ons in alle competities sinds 2001/02',
      '2 keer de nul gehouden, in alle competities sinds 2001/02',
    ])
  })

  it('has the clean sheets as two sentences with a link to the search, and no list', async () => {
    const card = cardOf(await render(), 'de-nul-gehouden')

    expect(card).toContain('2 keer de nul gehouden in 4 wedstrijden. 1 daarvan eindigde in 0–0.')
    expect(card).toContain('/wedstrijden/zoeken')
    expect(card).not.toContain('<ul')
    expect(card).not.toContain('Laad 5 meer')
  })

  it('has the card Doelpunten in een wedstrijd with the matches of all seasons, and the same clean sheets', async () => {
    const html = await render()
    const card = cardOf(html, 'doelpunten-in-een-wedstrijd')

    expect(html.indexOf('id="doelpunten-per-kwartier"')).toBeLessThan(html.indexOf('id="doelpunten-in-een-wedstrijd"'))
    expect(card).toContain('<div class="hf-bar-chart-with-table">')
    expect(card).toContain('hielden we de nul.')
    // The clean sheets are the ones of the key figures and of De nul gehouden: 2 in 4 matches.
    expect(card).toContain('In <strong>2</strong> wedstrijden hielden we de nul.')
    expect(cardOf(html, 'de-nul-gehouden')).toContain('2 keer de nul gehouden in 4 wedstrijden.')
  })

  it('has the card follow the choice of competition', async () => {
    const card = cardOf(await render({ competitie: 'beker' }), 'doelpunten-in-een-wedstrijd')

    expect(card).toContain('We hielden niet één keer de nul.')
  })

  it('follows the choice of competition, and keeps it in the picker and the switch', async () => {
    const html = await render({ competitie: 'beker' })

    expect(keyFiguresOf(html)[0]).toBe('0–4 doelpunten, voor en tegen in de Beker sinds 2001/02')
    expect(cardOf(html, 'strafschoppen')).toContain('Geen strafschoppen')
    expect(html).toMatch(/<input[^>]*name="competitie"[^>]*value="beker"/)
    expect(html).toContain('href="/wedstrijden/doelpunten/alle?competitie=eredivisie"')
  })

  it('credits Wikipedia', async () => {
    expect(await render()).toContain('Wikipedia')
  })

  it('has a sentence in place of the figures and the cards without a single result', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([])

    const html = await render()

    expect(html).toContain('We hebben nog geen uitslagen.')
    expect(html).not.toContain('<h2')
    expect(html).not.toContain('doelpunten-in-een-wedstrijd')
    expect(html).not.toContain('Kerngetallen')
  })

  it.each([{ competitie: 'onzin' }, { competitie: ['beker', 'beker'] }])(
    'is "niet gevonden" for the choice %o',
    async (searchParams) => {
      await expect(render(searchParams)).rejects.toMatchObject({ digest: expect.stringContaining('404') })
    },
  )

  it('shows the error page when the database cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getAllMatches).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/wedstrijden/doelpunten/alle"')
    expect(error).toHaveBeenCalledWith(
      'Could not read the matches of all seasons for /wedstrijden/doelpunten/alle: down',
    )
  })

  it('has a title and a description of its own', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Doelpunten sinds 1990/91')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/wedstrijden/doelpunten/alle')
    expect(metadata.description).toContain('sinds 1990/91')
    expect(metadata.description!.length).toBeLessThanOrEqual(160)
  })
})

describe('the bar "Op deze pagina:"', () => {
  it('has a link to each card of the page, in its order', async () => {
    expect(expectShortcuts(await Shortcuts({ searchParams: Promise.resolve({}) }), await render())).toBe(5)
  })
})

describe('a match without known scorers, on Doelpunten of all seasons', () => {
  it('is said under Per linie', async () => {
    const [scored] = themeMatches.flatMap((match) => match.goals).filter((goal) => goal.ours && !goal.ownGoal)
    vi.mocked(getAllMatches).mockResolvedValue([
      { ...matches[0]!, goals: [{ ...scored!, personId: 1 }], goalsFor: 1 },
      { ...matches[0]!, goals: [], goalsFor: 2 },
    ])
    vi.mocked(getPersonTraits).mockResolvedValue(new Map([[1, { country: null, line: 'aanvaller' }]]))

    expect(cardOf(await render(), 'per-linie')).toContain(
      'Van 1 van de 2 wedstrijden kennen we de doelpuntenmakers niet.',
    )
  })
})
