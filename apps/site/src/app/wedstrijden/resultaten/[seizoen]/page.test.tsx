import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Shortcuts from '#src/app/@shortcuts/wedstrijden/resultaten/[seizoen]/page'
import { expectShortcuts } from '#src/expect-shortcuts'
import { getSearchWorld } from '#src/match-search-data'
import { getAllMatches, getMatchData, getMatchSeasons } from '#src/matches'
import { getReportAddresses } from '#src/report-data'
import { matchData } from '#src/test-matches'
import { earlierResults } from '#src/test-results'
import { themeMatches } from '#src/test-theme-matches'
import { withoutIcons } from '#src/without-icons'

import SeasonResultsPage, { generateMetadata } from './page'

// Only the queries are replaced: the page and its counting are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getMatchData: vi.fn(),
  getMatchSeasons: vi.fn(),
}))
vi.mock('#src/report-data', () => ({ getReportAddresses: vi.fn() }))
vi.mock('#src/match-search-data', () => ({ getSearchWorld: vi.fn() }))

// The afternoon of Friday 23 October 2026 in the Netherlands, in the season 2026/27.
const now = new Date('2026-10-23T13:40:00Z')

const earlier = { ...matchData, matches: earlierResults, season: '2025/26' }

type SearchParams = Record<string, string | string[] | undefined>

const page = (seizoen: string, searchParams: SearchParams = {}) =>
  SeasonResultsPage({ params: Promise.resolve({ seizoen }), searchParams: Promise.resolve(searchParams) })

const render = async (searchParams?: SearchParams, seizoen = '2025-26') =>
  withoutIcons(renderToStaticMarkup(await page(seizoen, searchParams)))

/** The digest of the error that `notFound()` and `redirect()` throw, which Next.js answers. */
const digestOf = async (promise: Promise<unknown>) =>
  promise.then(
    () => undefined,
    (error: unknown) => (error as { digest?: string }).digest,
  )

const headingsOf = (html: string) =>
  [...html.matchAll(/<h([1-6])[^>]*?(?: id="([^"]+)")?>/g)].map(([, level, id]) => `${level} ${id ?? ''}`)

const keyFiguresOf = (html: string) =>
  [...(html.match(/<ul aria-label="Kerngetallen".*?<\/ul>/s)?.[0] ?? '').matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(
    ([, item]) => item?.replaceAll(/<[^>]*>/g, ''),
  )

/** The card of a heading: from its id to the end of its section. */
const cardOf = (html: string, id: string) => {
  const from = html.indexOf(`id="${id}"`)

  return html.slice(from, html.indexOf('</section>', from))
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllMatches).mockResolvedValue([])
  vi.mocked(getReportAddresses).mockReset()
  vi.mocked(getReportAddresses).mockResolvedValue(new Map())
  vi.mocked(getMatchData).mockReset()
  vi.mocked(getMatchData).mockResolvedValue(earlier)
  vi.mocked(getMatchSeasons).mockReset()
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2024/25'])
  vi.mocked(getSearchWorld).mockReset()
  vi.mocked(getSearchWorld).mockResolvedValue({ clubs: [], matches: earlierResults, seasons: [] } as never)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /wedstrijden/resultaten/2025-26', () => {
  it('has the theme as its only h1, then the six cards as h2, in the order of a phone, and no groups', async () => {
    const html = await render()

    expect(headingsOf(html)).toEqual([
      '1 ',
      '2 uitslagen-geteld',
      '2 hoe-de-wedstrijden-verlopen',
      '2 speelmoment',
      '2 thuis-en-uit',
      '2 records',
      '2 tegen-wie',
    ])
    expect(html).toContain('<h1 class="hf-heading-1">Resultaten</h1>')
    expect(html).not.toContain('hf-card-group')
    expect(html).not.toContain('Op deze pagina')
  })

  it('has the wide column first and the side column second, each a section with a name', async () => {
    const html = await render()
    const sections = [...html.matchAll(/<section class="hf-page-section" style="[^"]+" aria-label="([^"]+)">/g)]

    expect(sections.map(([, label]) => label)).toEqual([
      'De uitslagen, het wedstrijdverloop en het speelmoment',
      'Thuis en uit, de records en de tegenstanders',
    ])
    expect(html.indexOf('id="uitslagen-geteld"')).toBeLessThan(sections[1]!.index)
    expect(html.indexOf('id="thuis-en-uit"')).toBeGreaterThan(sections[1]!.index)
    // The choices and the key figures come before the cards, for the eye and for the keyboard.
    expect(html.indexOf('hf-page-toolbar')).toBeLessThan(html.indexOf('aria-label="Kerngetallen"'))
    expect(html.indexOf('aria-label="Kerngetallen"')).toBeLessThan(sections[0]!.index)
    expect(html).toContain('--hf-page-columns:var(--hf-page-columns-side)')
  })

  it('has the matches, the results, the points per match and the goal difference as its key figures', async () => {
    expect(keyFiguresOf(await render())).toEqual([
      '3 wedstrijden, gespeeld in alle competities',
      '1–1–1 gewonnen, gelijk, verloren, in alle competities',
      '1,33 punten per wedstrijd, 3 voor winst en 1 voor gelijk, in alle competities',
      '−2 doelsaldo, 5 voor en 7 tegen in alle competities',
    ])
  })

  it('has the key figures and the cards follow the choice of competition', async () => {
    const html = await render({ competitie: 'beker' })

    expect(keyFiguresOf(html)).toEqual([
      '1 wedstrijd, gespeeld in de Beker',
      '0–0–1 gewonnen, gelijk, verloren, in de Beker',
      '0,00 punten per wedstrijd, 3 voor winst en 1 voor gelijk, in de Beker',
      '−4 doelsaldo, 0 voor en 4 tegen in de Beker',
    ])
    expect(cardOf(html, 'uitslagen-geteld')).toContain('met 0–4')
    expect(cardOf(html, 'uitslagen-geteld')).not.toContain('3–1')
    // One match, away: nothing at home.
    expect(cardOf(html, 'thuis-en-uit')).toMatch(/<th scope="row">Gespeeld<\/th><td[^>]*>0<\/td><td[^>]*>1<\/td>/)
    expect(cardOf(html, 'records')).toContain('Voorbeeld United')
    expect(cardOf(html, 'records')).not.toContain('Vorig Seizoen FC')
  })

  it('has the card Hoe de wedstrijden verlopen, with its two tables side by side', async () => {
    // These matches have the minute of every goal, which the two tables need.
    vi.mocked(getMatchData).mockResolvedValue({ ...earlier, matches: themeMatches })

    const card = cardOf(await render(), 'hoe-de-wedstrijden-verlopen')
    const rows = [...card.matchAll(/<th scope="row">([^<]+)<\/th>/g)].map(([, name]) => name)

    expect(card).toContain('<div class="hf-data-table-beside">')
    expect(rows).toEqual(['Wij', 'Zij', 'Voor', 'Gelijk', 'Achter'])
    expect(card).toContain('Telt de gespeelde wedstrijden met een uitslag in')
  })

  describe('the card Speelmoment', () => {
    // The matches are on Saturday 20 September (a win), Saturday 4 October (a draw) and
    // Tuesday 28 October (a defeat in the cup).
    const rowsOf = (html: string) =>
      [...cardOf(html, 'speelmoment').matchAll(/<tr><th scope="row">([^<]*)<\/th>(.*?)<\/tr>/g)].map(
        ([, day, cells]) => [day, ...[...(cells ?? '').matchAll(/<td[^>]*>([^<]*)<\/td>/g)].map(([, cell]) => cell)],
      )

    it('comes after Hoe de wedstrijden verlopen, with the day as the header of its row and the days in a fixed order', async () => {
      const html = await render()

      expect(html.indexOf('id="uitslagen-geteld"')).toBeLessThan(html.indexOf('id="hoe-de-wedstrijden-verlopen"'))
      expect(html.indexOf('id="hoe-de-wedstrijden-verlopen"')).toBeLessThan(html.indexOf('id="speelmoment"'))
      expect(html.indexOf('id="speelmoment"')).toBeLessThan(html.indexOf('id="thuis-en-uit"'))
      expect(cardOf(html, 'speelmoment')).toContain('De uitslagen van sc Heerenveen per dag van de week in 2025/26')
      // The matches are in another order than the week, and the days stand in the order of it.
      expect(rowsOf(html).map(([day]) => day)).toEqual(['Dinsdag', 'Zaterdag'])
    })

    it('counts the days of all the matches, without points where the cup is among them', async () => {
      const html = await render()
      const card = cardOf(html, 'speelmoment')

      expect(rowsOf(html)).toEqual([
        ['Dinsdag', '1', '0', '0', '1'],
        ['Zaterdag', '2', '1', '1', '0'],
      ])
      expect(card).not.toContain('punten per wedstrijd')
      expect(card).toContain('Telt de gespeelde wedstrijden met een uitslag in alle competities.')
      expect(card).not.toContain('<table class="hf-data-table hf-data-table-sortable')
    })

    it('follows the choice of competition, and gives the points per match for the Eredivisie', async () => {
      const league = await render({ competitie: 'eredivisie' })
      const cup = await render({ competitie: 'beker' })

      expect(rowsOf(league)).toEqual([['Zaterdag', '2', '1', '1', '0', '2,00']])
      expect(cardOf(league, 'speelmoment')).toContain('in de Eredivisie.')
      expect(rowsOf(cup)).toEqual([['Dinsdag', '1', '0', '0', '1']])
      expect(cardOf(cup, 'speelmoment')).toContain('in de KNVB Beker en de Johan Cruijff Schaal.')
    })

    it('has the button for an image, as the cards beside it do', async () => {
      expect(cardOf(await render(), 'speelmoment')).toContain('data-hf-card-share')
    })
  })

  it('has the choices beside the heading: the season, with "Alle seizoenen" first, and the switch', async () => {
    const html = await render({ competitie: 'eredivisie' })
    const options = [...html.matchAll(/<option value="([^"]+)"( selected="")?>([^<]+)<\/option>/g)].map(
      ([, value, selected, label]) => [value, label, selected !== undefined],
    )

    expect(html).toMatch(
      /<h1 class="hf-heading-1">Resultaten<\/h1><\/div><div class="hf-page-toolbar"[^>]*><form [^>]*aria-label="Seizoen kiezen"/,
    )
    expect(html).toContain('action="/wedstrijden/resultaten/kies"')
    expect(html).toMatch(/<input[^>]*name="competitie"[^>]*value="eredivisie"/)
    expect(options).toEqual([
      ['alle', 'Alle seizoenen', false],
      ['2026-27', '2026/27', false],
      ['2025-26', '2025/26', true],
      ['2024-25', '2024/25', false],
    ])
    expect(html).toContain('aria-label="Welke wedstrijden"')
    expect(html).toContain('href="/wedstrijden/resultaten/2025-26"')
    expect(html).toContain('href="/wedstrijden/resultaten/2025-26?competitie=beker"')
  })

  it('has the card Records with the lines of the extremes of a season, under the anchor #records', async () => {
    const records = cardOf(await render(), 'records')

    expect(records).toContain('Records</a>')
    expect(records).toContain('Grootste zege')
    expect(records).toContain('Grootste nederlaag')
    expect(records).toContain('Meeste doelpunten')
    expect(records).not.toContain('Langste reeks')
    expect(await render()).not.toContain('Uitersten')
  })

  it('links a score, thuis and uit to the search with the season filled in', async () => {
    const html = await render()

    const season = '/wedstrijden/zoeken?van=2025%2F26&amp;tot=2025%2F26'

    expect(cardOf(html, 'uitslagen-geteld')).toContain(`href="${season}&amp;wij=3&amp;zij=1"`)
    expect(cardOf(html, 'thuis-en-uit')).toContain(`href="${season}&amp;waar=thuis"`)
    expect(cardOf(html, 'thuis-en-uit')).toContain(`href="${season}&amp;waar=uit"`)
  })

  it('has Uitslagen geteld on the white surface, and Thuis en uit on a soft surface', async () => {
    const html = await render()
    expect(html).toContain('<section class="hf-card hf-card-shareable" aria-labelledby="uitslagen-geteld">')
    expect(html).toContain('<section class="hf-card hf-card-soft hf-card-shareable" aria-labelledby="thuis-en-uit">')
  })

  it('shows the page without the links to the search when the matches for them cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getSearchWorld).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).toContain('id="records"')
    expect(html).not.toContain('/wedstrijden/zoeken')
    expect(error).toHaveBeenCalledOnce()
  })

  it('says that we have no results of a season without a played match, with the way to all seasons', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...earlier, matches: [] })

    const html = await render()

    expect(headingsOf(html)).toEqual(['1 '])
    expect(html).toContain('Van 2025/26 hebben we geen uitslagen.')
    expect(html).toContain('href="/wedstrijden/resultaten/alle"')
    expect(html).toContain('aria-label="Seizoen kiezen"')
    expect(keyFiguresOf(html)).toEqual([])
  })

  it.each(['2025-27', '2025/26', 'seizoen', '2025-26x', '2010-11', '2027-28'])(
    'is "niet gevonden" for %s, without asking for data',
    async (seizoen) => {
      expect(await digestOf(page(seizoen))).toContain('404')
      expect(getMatchData).not.toHaveBeenCalled()
    },
  )

  it.each([{ competitie: 'onzin' }, { competitie: ['beker', 'beker'] }])(
    'is "niet gevonden" for the choice %o',
    async (searchParams) => {
      expect(await digestOf(page('2025-26', searchParams))).toContain('404')
    },
  )

  it('sends the current season to /wedstrijden/resultaten, which is its address', async () => {
    const digest = await digestOf(page('2026-27'))

    expect(digest).toContain('NEXT_REDIRECT')
    expect(digest).toContain('/wedstrijden/resultaten;')
    expect(digest).not.toContain('308')
  })

  it('shows the error page, in the HTML, when the database cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getMatchSeasons).mockRejectedValue(new Error('connect ECONNREFUSED'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/wedstrijden/resultaten/2025-26"')
    expect(error).toHaveBeenCalledOnce()
  })
})

describe('the title, description and canonical address of Resultaten of a season', () => {
  const metadataOf = (seizoen: string) => generateMetadata({ params: Promise.resolve({ seizoen }) })

  it('names the theme and the season in the title, and has the address of the season as the canonical one', async () => {
    const metadata = await metadataOf('2025-26')

    expect(metadata.title).toBe('Resultaten 2025/26')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/wedstrijden/resultaten/2025-26')
    expect(metadata.openGraph?.url).toBe('https://sc.heerenveen.org/wedstrijden/resultaten/2025-26')
    expect(metadata.description).toBe(
      'Gewonnen, gelijk en verloren, thuis en uit en de records van sc Heerenveen 1 in 2025/26. Bron: de Nederlandse Wikipedia.',
    )
    expect(metadata.description!.length).toBeLessThanOrEqual(160)
  })

  it('is noindex on the error page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getMatchSeasons).mockRejectedValue(new Error('down'))

    expect(await metadataOf('2025-26')).toEqual({ robots: { index: false }, title: 'Er ging iets mis' })
  })
})

describe('the bar "Op deze pagina:" of another season', () => {
  it('follows the cards of the season', async () => {
    const bar = await Shortcuts({ params: Promise.resolve({ seizoen: '2025-26' }), searchParams: Promise.resolve({}) })

    expect(expectShortcuts(bar, await render())).toBe(6)
  })

  it('counts the cards of the chosen competition', async () => {
    const bar = await Shortcuts({
      params: Promise.resolve({ seizoen: '2025-26' }),
      searchParams: Promise.resolve({ competitie: 'beker' }),
    })

    expect(expectShortcuts(bar, await render({ competitie: 'beker' }))).toBe(6)
  })
})

describe('the card Records of a season and the pages of the matches', () => {
  const href = '/wedstrijden/2025-26/een-wedstrijd'
  const linked = () => earlierResults.map((match) => [`${match.competition}|${match.round}`, href] as const)

  it('links every match that has a page, by its competition and round, of the season of the page', async () => {
    vi.mocked(getReportAddresses).mockResolvedValue(new Map(linked()))
    const card = cardOf(await render(), 'records')

    expect(vi.mocked(getReportAddresses)).toHaveBeenCalledWith('2025/26')
    expect(card.match(/<a class="hf-match-link"/g)).toHaveLength(card.match(/<p class="hf-match-clubs"/g)!.length)
  })

  it('leaves a match without a page plain text', async () => {
    const card = cardOf(await render(), 'records')

    expect(card).toContain('hf-match-clubs')
    expect(card).not.toContain('hf-match-link')
  })

  it('is there without links when the pages can not be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getReportAddresses).mockRejectedValue(new Error('no database'))
    const card = cardOf(await render(), 'records')

    expect(card).toContain('hf-match-clubs')
    expect(card).not.toContain('hf-match-link')
  })
})
