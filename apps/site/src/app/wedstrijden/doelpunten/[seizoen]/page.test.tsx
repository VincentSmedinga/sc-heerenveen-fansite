import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Shortcuts from '#src/app/@shortcuts/wedstrijden/doelpunten/[seizoen]/page'
import { expectShortcuts } from '#src/expect-shortcuts'
import { getSearchWorld } from '#src/match-search-data'
import { getAllMatches, getMatchData, getMatchSeasons } from '#src/matches'
import { getReportAddresses } from '#src/report-data'
import { matchData } from '#src/test-matches'
import { themeMatches } from '#src/test-theme-matches'
import { withoutIcons } from '#src/without-icons'

import SeasonGoalsPage, { generateMetadata } from './page'

// The pages of the matches come from the database; a test that needs one gives it.
vi.mock('#src/report-data', () => ({ getReportAddresses: vi.fn() }))

// Only the queries are replaced: the page and its counting are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getMatchData: vi.fn(),
  getMatchSeasons: vi.fn(),
}))
vi.mock('#src/match-search-data', () => ({ getSearchWorld: vi.fn() }))

// The afternoon of Friday 23 October 2026 in the Netherlands, in the season 2026/27.
const now = new Date('2026-10-23T13:40:00Z')

const earlier = { ...matchData, matches: themeMatches, season: '2025/26' }

type SearchParams = Record<string, string | string[] | undefined>

const page = (seizoen: string, searchParams: SearchParams = {}) =>
  SeasonGoalsPage({ params: Promise.resolve({ seizoen }), searchParams: Promise.resolve(searchParams) })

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

/** The matches of the season with this many clean sheets, newest last. */
const cleanSheets = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    ...themeMatches[0]!,
    matchDate: `2025-09-${String(index + 1).padStart(2, '0')}`,
    opponent: `Nul ${index + 1}`,
  }))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllMatches).mockResolvedValue([])
  vi.mocked(getMatchData).mockReset()
  vi.mocked(getMatchData).mockResolvedValue(earlier)
  vi.mocked(getMatchSeasons).mockReset()
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2024/25'])
  vi.mocked(getSearchWorld).mockReset()
  vi.mocked(getReportAddresses).mockReset()
  vi.mocked(getSearchWorld).mockResolvedValue({ clubs: [], matches: themeMatches, seasons: [] } as never)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /wedstrijden/doelpunten/2025-26', () => {
  it('has the theme as its only h1, then the five cards as h2, in the order of a phone, and no groups', async () => {
    const html = await render()

    expect(headingsOf(html)).toEqual([
      '1 ',
      '2 doelpunten-per-kwartier',
      '2 doelpunten-in-een-wedstrijd',
      '2 de-nul-gehouden',
      '3 de-nul-gehouden-thuis',
      '3 de-nul-gehouden-uit',
      '2 strafschoppen',
      '2 wie-scoorden',
    ])
    expect(html).toContain('<h1 class="hf-heading-1">Doelpunten</h1>')
    expect(html).not.toContain('hf-card-group')
    expect(html).not.toContain('Op deze pagina')
  })

  it('has the wide column first and the side column second, each a section with a name', async () => {
    const html = await render()
    const sections = [...html.matchAll(/<section class="hf-page-section" style="[^"]+" aria-label="([^"]+)">/g)]

    expect(sections.map(([, label]) => label)).toEqual([
      'De doelpunten per kwartier en per wedstrijd',
      'De nul, de strafschoppen en de doelpuntenmakers',
    ])
    expect(html.indexOf('id="doelpunten-per-kwartier"')).toBeLessThan(sections[1]!.index)
    expect(html.indexOf('id="de-nul-gehouden"')).toBeGreaterThan(sections[1]!.index)
    expect(html.indexOf('aria-label="Kerngetallen"')).toBeLessThan(sections[0]!.index)
    expect(html).toContain('--hf-page-columns:var(--hf-page-columns-side)')
  })

  it('has the goals, our goals per match and the clean sheets as its key figures', async () => {
    expect(keyFiguresOf(await render())).toEqual([
      '5–6 doelpunten, voor en tegen in alle competities',
      '1,67 doelpunten per wedstrijd, door ons in alle competities',
      '1 keer de nul gehouden, in alle competities',
    ])
  })

  it('has the key figures and every card follow the choice of competition', async () => {
    const html = await render({ competitie: 'beker' })

    expect(keyFiguresOf(html)).toEqual([
      '0–4 doelpunten, voor en tegen in de Beker',
      '0,00 doelpunten per wedstrijd, door ons in de Beker',
      '0 keer de nul gehouden, in de Beker',
    ])
    expect(cardOf(html, 'doelpunten-per-kwartier')).toContain('Na de 80e minuut: 0 voor, 0 tegen.')
    expect(cardOf(html, 'de-nul-gehouden')).toContain('In 2025/26 hebben we de nul niet gehouden.')
    expect(cardOf(html, 'strafschoppen')).toContain('Geen strafschoppen')
  })

  it('puts the two charts beside their table, which stays the text of the numbers', async () => {
    const card = cardOf(await render(), 'doelpunten-per-kwartier')

    expect(card).toContain('<div class="hf-donut-chart-with-tables"><div class="hf-donut-chart-group')
    expect(card).toContain(
      '<div class="hf-donut-chart-table hf-flow"><div class="hf-card-columns hf-card-columns-compact">',
    )
    // Each chart keeps its name, and the charts stay hidden from a screen reader.
    expect(card.match(/aria-hidden="true" class="hf-donut-chart /g)).toHaveLength(2)
    expect(card).toContain('>Voor</p>')
    expect(card).toContain('>Tegen</p>')
    // The order of the source is the order of reading: the charts, the table, the sentences.
    expect(card.indexOf('hf-donut-chart-group')).toBeLessThan(card.indexOf('<table'))
    expect(card.indexOf('<table')).toBeLessThan(card.indexOf('Na de 80e minuut'))
    expect(card).toContain('Na de 80e minuut: 1 voor, 1 tegen.')
  })

  it('has the card Doelpunten in een wedstrijd under the card per quarter, with a chart and a table', async () => {
    const html = await render()
    const card = cardOf(html, 'doelpunten-in-een-wedstrijd')

    expect(html.indexOf('id="doelpunten-per-kwartier"')).toBeLessThan(html.indexOf('id="doelpunten-in-een-wedstrijd"'))
    expect(html.indexOf('id="doelpunten-in-een-wedstrijd"')).toBeLessThan(html.indexOf('id="de-nul-gehouden"'))
    expect(card).toContain('<div class="hf-bar-chart-with-table">')
    expect(card).toContain(
      'In <strong>1</strong> wedstrijd scoorden we niet. In <strong>1</strong> wedstrijd hielden we de nul.',
    )
    expect(card).toContain('<th scope="row">4 of meer</th>')
    expect(html).toContain('<section class="hf-card hf-card-shareable" aria-labelledby="doelpunten-in-een-wedstrijd">')
  })

  it('has the card follow the choice of competition, with the clean sheets of De nul gehouden', async () => {
    const cup = await render({ competitie: 'beker' })

    expect(cardOf(cup, 'doelpunten-in-een-wedstrijd')).toContain(
      'In <strong>1</strong> wedstrijd scoorden we niet. We hielden niet één keer de nul.',
    )
    expect(cardOf(cup, 'de-nul-gehouden')).toContain('In 2025/26 hebben we de nul niet gehouden.')
  })

  it('has the wide card on the default surface and the side cards soft', async () => {
    const html = await render()

    expect(html).toContain('<section class="hf-card hf-card-shareable" aria-labelledby="doelpunten-per-kwartier">')
    expect(html).toContain('<section class="hf-card hf-card-soft hf-card-shareable" aria-labelledby="de-nul-gehouden">')
    expect(html).toContain('<section class="hf-card hf-card-soft" aria-labelledby="strafschoppen">')
  })

  it('lists all the clean sheets of the season under Thuis and Uit, without a button or a choice in the address', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...earlier, matches: cleanSheets(12) })

    const html = await render({ competitie: 'eredivisie', nul: '15' })
    const card = cardOf(html, 'de-nul-gehouden')

    expect(card).toContain('id="de-nul-gehouden-thuis"')
    expect(card).toContain('id="de-nul-gehouden-uit"')
    expect(card.match(/<li/g)).toHaveLength(12)
    expect(card).toContain('Nul 1 ')
    expect(card).not.toContain('Laad 5 meer')
    expect(card).not.toContain('<form')
    expect(card).not.toMatch(/id="nul-\d/)
  })

  it('links a clean sheet to the page of its match when it has one', async () => {
    const [sheet] = cleanSheets(1)

    vi.mocked(getMatchData).mockResolvedValue({ ...earlier, matches: [sheet!] })
    vi.mocked(getReportAddresses).mockResolvedValue(
      new Map([[`${sheet!.competition}|${sheet!.round}`, '/wedstrijden/2025-26/2025-09-01-nul-1']]),
    )

    expect(cardOf(await render(), 'de-nul-gehouden')).toMatch(
      /<a href="\/wedstrijden\/2025-26\/2025-09-01-nul-1"><span class="hf-visually-hidden">(thuis|uit) tegen <\/span>Nul 1 /,
    )
    expect(getReportAddresses).toHaveBeenCalledWith('2025/26')
  })

  it('shows the clean sheets without links, and logs the error, when the pages of the matches cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getMatchData).mockResolvedValue({ ...earlier, matches: cleanSheets(2) })
    vi.mocked(getReportAddresses).mockRejectedValue(new Error('connect ECONNREFUSED'))

    const card = cardOf(await render(), 'de-nul-gehouden')

    expect(card.match(/<li/g)).toHaveLength(2)
    expect(card).not.toContain('<a href="/wedstrijden/')
    expect(error).toHaveBeenCalledExactlyOnceWith(
      'Could not read the match reports for /wedstrijden/doelpunten: connect ECONNREFUSED',
    )
  })

  it('has the choices beside the heading: the season, with "Alle seizoenen" first, and the switch', async () => {
    const html = await render({ competitie: 'eredivisie' })
    const options = [...html.matchAll(/<option value="([^"]+)"( selected="")?>([^<]+)<\/option>/g)].map(
      ([, value, selected, label]) => [value, label, selected !== undefined],
    )

    expect(html).toMatch(
      /<h1 class="hf-heading-1">Doelpunten<\/h1><\/div><div class="hf-page-toolbar"[^>]*><form [^>]*aria-label="Seizoen kiezen"/,
    )
    expect(html).toContain('action="/wedstrijden/doelpunten/kies"')
    expect(options).toEqual([
      ['alle', 'Alle seizoenen', false],
      ['2026-27', '2026/27', false],
      ['2025-26', '2025/26', true],
      ['2024-25', '2024/25', false],
    ])
    expect(html).toContain('aria-label="Welke wedstrijden"')
    expect(html).toContain('href="/wedstrijden/doelpunten/2025-26?competitie=beker"')
  })

  it('has no link to the search under the clean sheets of a season', async () => {
    expect(cardOf(await render(), 'de-nul-gehouden')).not.toContain('/wedstrijden/zoeken')
  })

  it('says that we have no results of a season without a played match, with the way to all seasons', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...earlier, matches: [] })

    const html = await render()

    expect(headingsOf(html)).toEqual(['1 '])
    expect(html).toContain('Van 2025/26 hebben we geen uitslagen.')
    expect(html).toContain('href="/wedstrijden/doelpunten/alle"')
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

  it('sends the current season to /wedstrijden/doelpunten, which is its address', async () => {
    const digest = await digestOf(page('2026-27'))

    expect(digest).toContain('NEXT_REDIRECT')
    expect(digest).toContain('/wedstrijden/doelpunten;')
  })

  it('shows the error page, in the HTML, when the database cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getMatchSeasons).mockRejectedValue(new Error('connect ECONNREFUSED'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/wedstrijden/doelpunten/2025-26"')
    expect(error).toHaveBeenCalledOnce()
  })

  it('names the theme and the season in the title, and has the address of the season as the canonical one', async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ seizoen: '2025-26' }) })

    expect(metadata.title).toBe('Doelpunten 2025/26')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/wedstrijden/doelpunten/2025-26')
    expect(metadata.description).toContain('in 2025/26')
    expect(metadata.description!.length).toBeLessThanOrEqual(160)
  })
})

describe('the bar "Op deze pagina:" of another season', () => {
  it('follows the cards of the season', async () => {
    const bar = await Shortcuts({ params: Promise.resolve({ seizoen: '2025-26' }), searchParams: Promise.resolve({}) })

    expect(expectShortcuts(bar, await render())).toBe(5)
  })

  it('counts the cards of the chosen competition', async () => {
    const bar = await Shortcuts({
      params: Promise.resolve({ seizoen: '2025-26' }),
      searchParams: Promise.resolve({ competitie: 'beker' }),
    })

    expect(expectShortcuts(bar, await render({ competitie: 'beker' }))).toBe(5)
  })
})
