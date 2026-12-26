import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllMatch } from '#src/matches'

import Shortcuts from '#src/app/@shortcuts/wedstrijden/resultaten/alle/page'
import { expectShortcuts } from '#src/expect-shortcuts'
import { matchPageKey } from '#src/match-pages'
import { getSearchWorld } from '#src/match-search-data'
import { getAllMatches, getEditedMatches, getMatchSeasons } from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { getMatchPages } from '#src/report-data'
import { earlierResults } from '#src/test-results'
import { withoutIcons } from '#src/without-icons'

import AllSeasonsResultsPage, { generateMetadata } from './page'

// Only the queries are replaced: the counting is the real one.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getEditedMatches: vi.fn(),
  getMatchSeasons: vi.fn(),
}))
vi.mock('#src/report-data', () => ({ getMatchPages: vi.fn() }))
vi.mock('#src/match-search-data', () => ({ getSearchWorld: vi.fn() }))
vi.mock('#src/opponents', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getSourcePages: vi.fn(),
}))

// The three matches of 2025/26 and a big away win of an older season.
const matches: AllMatch[] = [
  {
    ...earlierResults[0]!,
    goalsAgainst: 0,
    goalsFor: 6,
    home: false,
    matchDate: '2001-09-01',
    opponent: 'Ouwe Bekende',
    season: '2001/02',
  },
  ...earlierResults,
]

const render = async (searchParams: Record<string, string | string[]> = {}) =>
  withoutIcons(renderToStaticMarkup(await AllSeasonsResultsPage({ searchParams: Promise.resolve(searchParams) })))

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
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2001/02'])
  vi.mocked(getMatchPages).mockReset()
  vi.mocked(getMatchPages).mockResolvedValue(new Map())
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

describe('the page /wedstrijden/resultaten/alle', () => {
  it('has the theme as its only h1 and the same five cards as a season, in the same order', async () => {
    const html = await render()
    const headings = [...html.matchAll(/<h([1-6])[^>]*?(?: id="([^"]+)")?>/g)].map(
      ([, level, id]) => `${level} ${id ?? ''}`,
    )

    expect(headings).toEqual([
      '1 ',
      '2 uitslagen-geteld',
      '2 hoe-de-wedstrijden-verlopen',
      '2 speelmoment',
      '2 thuis-en-uit',
      '2 records',
      '2 tegen-wie',
    ])
    expect(html).toContain('<h1 class="hf-heading-1">Resultaten</h1>')
    expect(html).toMatch(/<option value="alle" selected="">Alle seizoenen<\/option>/)
  })

  it('counts every season in the four key figures, since the first season', async () => {
    const row = (await render()).match(/<ul aria-label="Kerngetallen".*?<\/ul>/s)?.[0] ?? ''
    const items = [...row.matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(([, item]) => item?.replaceAll(/<[^>]*>/g, ''))

    expect(items).toEqual([
      '4 wedstrijden, gespeeld in alle competities sinds 2001/02',
      '2–1–1 gewonnen, gelijk, verloren, in alle competities sinds 2001/02',
      '1,75 punten per wedstrijd, 3 voor winst en 1 voor gelijk, in alle competities sinds 2001/02',
      '+4 doelsaldo, 11 voor en 7 tegen in alle competities sinds 2001/02',
    ])
  })

  it('has the card Records of all seasons, with the streaks and the year of a match', async () => {
    const records = cardOf(await render(), 'records')

    expect(records).toContain('Ouwe Bekende')
    expect(records).toContain('1 sep 2001')
    expect(records).toContain('Langste reeks zonder nederlaag')
    expect(records).toContain('Langste reeks zonder zege')
    expect(records).not.toContain('Vroegste doelpunt')
    expect(records).not.toContain(' kennen we ')
    // One description list, also for the lines with text, and no list of items.
    expect(records.match(/<dl /g)).toHaveLength(1)
    expect(records).toContain('<dt class="hf-meta">Langste reeks zonder nederlaag</dt><dd><p>')
    // Each season of a streak is a link to the records of that season.
    expect(records).toMatch(
      /href="\/wedstrijden\/resultaten\/\d{4}-\d\d#records"><span class="hf-visually-hidden">Records van <\/span>\d{4}\/\d\d<\/a>/,
    )
    expect(records).toContain('<dt class="hf-meta">Grootste zege</dt><dd><div class="hf-match"')
  })

  it('has the card Hoe de wedstrijden verlopen, over the matches of the choice', async () => {
    expect(cardOf(await render(), 'hoe-de-wedstrijden-verlopen')).toContain('in alle competities.')
    expect(cardOf(await render({ competitie: 'eredivisie' }), 'hoe-de-wedstrijden-verlopen')).toContain(
      'in de Eredivisie.',
    )
  })

  it('has the card Speelmoment, over all seasons, with the button for an image', async () => {
    const card = cardOf(await render(), 'speelmoment')
    const rows = [...card.matchAll(/<tr><th scope="row">([^<]*)<\/th>(.*?)<\/tr>/g)].map(([, day, cells]) => [
      day,
      ...[...(cells ?? '').matchAll(/<td[^>]*>([^<]*)<\/td>/g)].map(([, cell]) => cell),
    ])

    // Three Saturdays, one of them in 2001/02, and the defeat in the cup on a Tuesday.
    expect(rows).toEqual([
      ['Dinsdag', '1', '0', '0', '1'],
      ['Zaterdag', '3', '2', '1', '0'],
    ])
    expect(card).toContain('De uitslagen van sc Heerenveen per dag van de week sinds 2001/02')
    expect(card).toContain('data-hf-card-share')
  })

  it('gives the points per match of the Eredivisie on that card, three for a win in every season', async () => {
    const card = cardOf(await render({ competitie: 'eredivisie' }), 'speelmoment')

    expect(card).toContain('<th scope="row">Zaterdag</th>')
    expect(card).toContain('2,33')
    expect(card).not.toContain('Dinsdag')
    expect(card).toContain('in de Eredivisie.')
  })

  it('links a score to the search, but not thuis and uit', async () => {
    const html = await render()

    expect(cardOf(html, 'uitslagen-geteld')).toContain('href="/wedstrijden/zoeken')
    expect(cardOf(html, 'thuis-en-uit')).not.toContain('/wedstrijden/zoeken')
    expect(cardOf(html, 'records')).not.toContain('/wedstrijden/zoeken')
  })

  it('follows the choice of competition, and keeps it in the picker and the switch', async () => {
    const html = await render({ competitie: 'beker' })

    expect(html).toContain('gespeeld in de Beker sinds 2001/02')
    expect(cardOf(html, 'records')).not.toContain('Ouwe Bekende')
    expect(html).toMatch(/<input[^>]*name="competitie"[^>]*value="beker"/)
    expect(html).toContain('href="/wedstrijden/resultaten/alle?competitie=eredivisie"')
  })

  it('credits Wikipedia', async () => {
    expect(await render()).toContain('Wikipedia')
  })

  it('has a sentence in place of the figures and the cards without a single result', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([])

    const html = await render()

    expect(html).toContain('We hebben nog geen uitslagen.')
    expect(html).not.toContain('<h2')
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
    expect(html).toContain('href="/wedstrijden/resultaten/alle"')
    expect(error).toHaveBeenCalledWith(
      'Could not read the matches of all seasons for /wedstrijden/resultaten/alle: down',
    )
  })

  it('has a title and a description of its own', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Resultaten sinds 1990/91')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/wedstrijden/resultaten/alle')
    expect(metadata.description).toContain('sinds 1990/91')
  })
})

describe('the bar "Op deze pagina:"', () => {
  it('has a link to each card of the page, in its order', async () => {
    expect(expectShortcuts(await Shortcuts({ searchParams: Promise.resolve({}) }), await render())).toBe(6)
  })
})

describe('the card Records of /wedstrijden/resultaten/alle and the pages of the matches', () => {
  // The biggest win and the match with the most goals are one match of 2001/02. The biggest
  // loss has no page.
  const older = matches[0]!
  const href = '/wedstrijden/2001-02/2001-09-01-ouwe-bekende'

  it('links the match that has a page, also of an older season, and leaves the others plain', async () => {
    vi.mocked(getMatchPages).mockResolvedValue(new Map([[matchPageKey(older), { href, live: false, preview: false }]]))
    const card = cardOf(await render(), 'records')

    expect(vi.mocked(getMatchPages).mock.calls[0]?.[0]).toContainEqual(older)
    expect(card.match(/<a [^>]*class="hf-match-link"/g)).toHaveLength(2)
    expect(card).toContain(`href="${href}"`)
    expect(card.match(/<p class="hf-match-clubs"/g)!.length).toBeGreaterThan(2)
    // The name of the link is the line with the two clubs and the result.
    expect(card.match(/<a class="hf-match-link"[\s\S]*?<\/a>/)?.[0].replaceAll(/<[^>]*>/g, '')).toContain(
      'Ouwe Bekende',
    )
  })

  it('has no links without a page of any match', async () => {
    expect(cardOf(await render(), 'records')).not.toContain('hf-match-link')
  })
})
