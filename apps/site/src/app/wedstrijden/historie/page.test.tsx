import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllTimeClub } from '#src/alltime-eredivisie'
import type { AllMatch, FinalPlace } from '#src/matches'

import { getAllTimeEredivisie } from '#src/alltime-eredivisie-data'
import Shortcuts from '#src/app/@shortcuts/wedstrijden/historie/page'
import { expectShortcuts } from '#src/expect-shortcuts'
import { getSearchWorld } from '#src/match-search-data'
import {
  getAllMatches,
  getCoachResultData,
  getEditedMatches,
  getFinalPlaces,
  getLeagueTotals,
  getMatchSeasons,
} from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { getMatchPages } from '#src/report-data'
import { coachResultData, matchData } from '#src/test-matches'
import { earlierResults } from '#src/test-results'
import { withoutIcons } from '#src/without-icons'

import HistoryRoute, { generateMetadata } from './page'

// Only the queries are replaced: the page and its counting are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getCoachResultData: vi.fn(),
  getEditedMatches: vi.fn(),
  getFinalPlaces: vi.fn(),
  getLeagueTotals: vi.fn(),
  getMatchSeasons: vi.fn(),
}))
vi.mock('#src/alltime-eredivisie-data', () => ({ getAllTimeEredivisie: vi.fn() }))
vi.mock('#src/match-search-data', () => ({ getSearchWorld: vi.fn() }))
vi.mock('#src/opponents', () => ({ getSourcePages: vi.fn() }))
vi.mock('#src/report-data', () => ({ getMatchPages: vi.fn() }))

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

const row = (position: number, competition: 'Eerste divisie' | 'Eredivisie' = 'Eredivisie') => ({
  competition,
  goalDifference: 1,
  played: 34,
  points: 40,
  pointsDeducted: 0,
  position,
})

const places: FinalPlace[] = [
  { now: false, row: row(3, 'Eerste divisie'), season: '1991/92' },
  { now: false, row: row(9), season: '2025/26' },
  { now: true, row: row(6), season: '2026/27' },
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

/** Clubs added up, in the order of the ranking, each with 88 points less than the one above. */
const allTimeOf = (...clubs: string[]) =>
  clubs.map((club, index): AllTimeClub => ({
    club,
    drawn: 0,
    goalsAgainst: 0,
    goalsFor: 0,
    lost: 0,
    ours: club === 'sc Heerenveen',
    place: index + 1,
    played: 34,
    points: 1700 - index * 88,
    pointsDeducted: 0,
    seasons: 20 - index,
    won: 0,
  }))

// Five clubs added up, with us in the third place.
const allTimeClubs = allTimeOf('Voorbeeld United', 'Testclub Oost', 'sc Heerenveen', 'Proefstad SV', 'Demo Boys')

const render = async (searchParams: Record<string, string | string[]> = {}) =>
  withoutIcons(renderToStaticMarkup(await HistoryRoute({ searchParams: Promise.resolve(searchParams) })))

const headingsOf = (html: string) =>
  [...html.matchAll(/<h([1-6])[^>]*?(?: id="([^"]+)")?>/g)].map(([, level, id]) => `${level} ${id ?? ''}`)

const keyFiguresOf = (html: string) =>
  [...(html.match(/<ul aria-label="Kerngetallen".*?<\/ul>/s)?.[0] ?? '').matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(
    ([, item]) => item?.replaceAll(/<[^>]*>/g, ''),
  )

/** The rows of the table of a card: the place, the club, its words and the figures. */
const tableRowsOf = (card: string) =>
  [...(card.match(/<tbody>.*?<\/tbody>/s)?.[0] ?? '').matchAll(/<tr[^>]*>(.*?)<\/tr>/gs)].map(([, row]) =>
    [...(row ?? '').matchAll(/<t([hd])[^>]*>(.*?)<\/t\1>/gs)].map(([, , cell]) => cell?.replaceAll(/<[^>]*>/g, '')),
  )

const cardOf = (html: string, id: string) => {
  const from = html.indexOf(`id="${id}"`)

  return html.slice(from, html.indexOf('</section>', from))
}

/** The links in the first column of the table of the seasons, as the address and the text. */
const seasonLinksOf = (html: string) =>
  [...cardOf(html, 'de-seizoenen').matchAll(/<th scope="row"><a href="([^"]+)">(.*?)<\/a>/g)].map(([, href, text]) => [
    href,
    text?.replaceAll(/<[^>]*>/g, ''),
  ])

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-23T13:40:00Z'))
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllMatches).mockResolvedValue(matches)
  vi.mocked(getAllTimeEredivisie).mockResolvedValue({ clubs: allTimeClubs, pages: [], seasons: ['2025/26'] })
  vi.mocked(getCoachResultData).mockResolvedValue(coachResultData)
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getFinalPlaces).mockResolvedValue(places)
  vi.mocked(getLeagueTotals).mockResolvedValue(leagueTotals)
  vi.mocked(getMatchPages).mockResolvedValue(new Map())
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '1991/92'])
  vi.mocked(getSearchWorld).mockResolvedValue({ clubs: [], matches: [], seasons: [] } as never)
  vi.mocked(getSourcePages).mockResolvedValue([
    { kind: 'results', language: 'nl', readAt: new Date('2026-10-23T10:00:00Z'), season: '2026/27', title: 'x' },
  ] as never)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /wedstrijden/historie', () => {
  it('has the theme as its only h1, then the chart, the seasons, Per competitie, Zegereeksen, the head coaches, Mijlpalen and Records as h2', async () => {
    const html = await render()

    expect(headingsOf(html)).toEqual([
      '1 ',
      '2 seizoen-voor-seizoen',
      '2 de-seizoenen',
      '2 per-competitie',
      '2 zegereeksen',
      '2 resultaten-per-hoofdtrainer',
      '2 mijlpalen',
      '2 eredivisie-sinds-1990-91',
      '2 records',
    ])
    expect(html).toContain('<h1 class="hf-heading-1">Historie</h1>')
    expect(html).not.toContain('Op deze pagina')
    expect(html).not.toContain('op-deze-dag')
  })

  it('has the chart across the page, then two columns as wide as each other, each a section with a name', async () => {
    const html = await render()
    const sections = [...html.matchAll(/<section class="hf-page-section" style="[^"]+" aria-label="([^"]+)">/g)]

    expect(sections.map(([, label]) => label)).toEqual([
      'De seizoenen, de competities en de zegereeksen',
      'De hoofdtrainers, de mijlpalen, de Eredivisie sinds 1990/91 en de records',
    ])
    // The chart comes before both columns, in a cell of its own over the width of the page.
    expect(html.indexOf('id="seizoen-voor-seizoen"')).toBeLessThan(sections[0]!.index)
    expect(html).toContain(
      '--hf-page-areas-wide:&quot;head toolbar&quot; &quot;figures figures&quot; &quot;full full&quot; &quot;main side&quot;',
    )
    expect(html).toContain('--hf-page-columns:var(--hf-page-columns-equal)')
    // The first column has De seizoenen, then Per competitie and Zegereeksen under it (#2016).
    expect(html.indexOf('id="de-seizoenen"')).toBeLessThan(html.indexOf('id="per-competitie"'))
    expect(html.indexOf('id="per-competitie"')).toBeLessThan(html.indexOf('id="zegereeksen"'))
    expect(html.indexOf('id="zegereeksen"')).toBeLessThan(sections[1]!.index)
    expect(html.indexOf('id="resultaten-per-hoofdtrainer"')).toBeGreaterThan(sections[1]!.index)
    expect(html.indexOf('id="mijlpalen"')).toBeGreaterThan(html.indexOf('id="resultaten-per-hoofdtrainer"'))
  })

  it('has Per competitie with a row for each kind of competition of the choice, each linked to the search', async () => {
    const rowLinksOf = (card: string) =>
      [...card.matchAll(/<th scope="row"><a href="([^"]+)"/g)].map(([, href]) => href)
    const all = cardOf(await render(), 'per-competitie')
    const cup = cardOf(await render({ competitie: 'beker' }), 'per-competitie')

    expect(rowLinksOf(all)).toEqual([
      '/wedstrijden/zoeken?competitie=eredivisie',
      '/wedstrijden/zoeken?competitie=eerste-divisie',
      '/wedstrijden/zoeken?competitie=knvb-beker',
    ])
    expect(all).toContain('<p class="hf-meta">Sinds 1991/92</p>')
    expect(rowLinksOf(cup)).toEqual(['/wedstrijden/zoeken?competitie=knvb-beker'])
    expect(cup).toContain('<p class="hf-meta">Alleen de KNVB Beker en de Johan Cruijff Schaal, sinds 1991/92</p>')
  })

  it('has the switch as its one choice, without a season picker', async () => {
    const html = await render()

    expect(html).toMatch(
      /<h1 class="hf-heading-1">Historie<\/h1><\/div><div class="hf-page-toolbar"[^>]*><div aria-label="Welke wedstrijden"/,
    )
    expect(html).toContain('href="/wedstrijden/historie?competitie=beker"')
    expect(html).not.toContain('<select')
  })

  it('has the seasons, the matches, won, drawn and lost, and the goals since the first season', async () => {
    expect(keyFiguresOf(await render())).toEqual([
      '3 seizoenen sinds 1991/92, met een wedstrijd in alle competities',
      '5 wedstrijden, gespeeld in alle competities sinds 1991/92',
      '3–1–1 gewonnen, gelijk, verloren, in alle competities sinds 1991/92',
      '11–9 doelpunten, voor en tegen in alle competities sinds 1991/92',
    ])
  })

  it('says under the chart what it shows, where the figures are and when the line is dotted', async () => {
    const chart = cardOf(await render(), 'seizoen-voor-seizoen')

    expect(chart).toContain('hf-bar-chart')
    expect(chart).not.toContain('<table')
    expect(chart).toContain(
      '<p class="hf-meta">Onze plek per seizoen in de competitie waarin we speelden. De cijfers van alle seizoenen staan in <a href="/wedstrijden/historie/seizoenen">De seizoenen<span class="hf-visually-hidden"> sinds 1990/91</span></a>. In 1991/92 speelden we in de Eerste divisie. In de grafiek zakt de lijn dan gestippeld onder de as.</p>',
    )
  })

  it('slices the chart with the head coaches and has them in words under it, closed', async () => {
    // The chart has a place for each season in a row, as `finalPlacesOf` makes them.
    vi.mocked(getFinalPlaces).mockResolvedValue([
      { now: false, row: row(7), season: '2024/25' },
      { now: false, row: row(9), season: '2025/26' },
      { now: true, row: row(6), season: '2026/27' },
    ])

    const chart = cardOf(await render(), 'seizoen-voor-seizoen')

    expect(chart).toContain('<p class="hf-meta">De vlakken zijn de hoofdtrainers. <em>Cursief</em> is interim.</p>')
    expect(chart).toMatch(/<details class="hf-disclosure"><summary>De 2 hoofdtrainers met hun periode/)
    // The newest first, and a coach without a match is here too: the periods are those of the
    // staff.
    expect([...chart.matchAll(/hf-player-name-surname">([^<]+)</g)].map(([, name]) => name)).toEqual([
      'Proef',
      'Voorbeeld',
    ])
    expect(chart).toContain('interim · jan 2026 – nu')
    expect(chart.match(/class="hf-bar-chart-name[ "]/g)).toHaveLength(2)
    expect(chart.match(/class="hf-bar-chart-slice[ "]/g)).toHaveLength(2)
  })

  it('shows the chart as a line alone and logs it when the head coaches can not be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getCoachResultData).mockRejectedValue(new Error('down'))

    const chart = cardOf(await render(), 'seizoen-voor-seizoen')

    expect(chart).toContain('hf-bar-chart')
    expect(chart).not.toContain('hf-bar-chart-slice')
    expect(chart).not.toContain('<details')
    expect(chart).not.toContain('De vlakken')
    expect(error).toHaveBeenCalledWith('Could not read the head coaches for the chart of /wedstrijden/historie: down')
  })

  it('has no slices and no list when there is no head coach with a period', async () => {
    vi.mocked(getCoachResultData).mockResolvedValue({ ...coachResultData, coaches: [] })

    const chart = cardOf(await render(), 'seizoen-voor-seizoen')

    expect(chart).toContain('hf-bar-chart')
    expect(chart).not.toContain('hf-bar-chart-slice')
    expect(chart).not.toContain('<details')
  })

  it('has the table of the seasons without the chart, with what it counts and misses under it', async () => {
    const table = cardOf(await render(), 'de-seizoenen')

    expect(table).not.toContain('hf-bar-chart')
    expect(table).toContain('<caption class="hf-visually-hidden">De seizoenen van sc Heerenveen:')
    expect(table).toContain('Een seizoen linkt naar zijn pagina Seizoen.')
    expect(table).toContain(
      'Winst, gelijk, verlies en doelpunten zijn van alle competities. De plek is die in de competitie.',
    )
    expect(table).toContain('Van 33 van de 34 competitiewedstrijden van 1991/92 kennen we de uitslag niet.')
    expect(table).not.toContain('gestippeld')
  })

  it('links the current season to /wedstrijden/seizoen and another season to its page Seizoen', async () => {
    expect(seasonLinksOf(await render())).toEqual([
      ['/wedstrijden/seizoen', '2026/27 (nu)'],
      ['/wedstrijden/seizoen/2025-26', '2025/26'],
      ['/wedstrijden/seizoen/1991-92', '1991/92'],
    ])
  })

  it('follows the choice of competition, except our place', async () => {
    const all = await render()
    const html = await render({ competitie: 'beker' })

    expect(keyFiguresOf(html)).toEqual([
      '1 seizoen sinds 1991/92, met een wedstrijd in de Beker',
      '1 wedstrijd, gespeeld in de Beker sinds 1991/92',
      '0–0–1 gewonnen, gelijk, verloren, in de Beker sinds 1991/92',
      '0–4 doelpunten, voor en tegen in de Beker sinds 1991/92',
    ])
    expect(cardOf(html, 'de-seizoenen')).toContain(
      'Winst, gelijk, verlies en doelpunten zijn van de KNVB Beker en de Johan Cruijff Schaal.',
    )
    // Only the link to the list of seasons keeps the choice.
    expect(cardOf(html, 'seizoen-voor-seizoen')).toBe(
      cardOf(all, 'seizoen-voor-seizoen').replace(
        'href="/wedstrijden/historie/seizoenen"',
        'href="/wedstrijden/historie/seizoenen?competitie=beker"',
      ),
    )
    expect(html).toContain('href="/wedstrijden/historie?competitie=eredivisie"')
  })

  it('has every card on the white surface', async () => {
    const html = await render()

    const cards = ['seizoen-voor-seizoen', 'de-seizoenen', 'resultaten-per-hoofdtrainer', 'records']

    for (const id of cards) {
      expect(html, id).toContain(`<section class="hf-card" aria-labelledby="${id}">`)
    }
  })

  it('has the card Mijlpalen under the head coaches and over Records, with the matches in which we reached them', async () => {
    const html = await render()
    const card = cardOf(html, 'mijlpalen').replaceAll(/<[^>]*>/g, '')

    expect(html.indexOf('id="resultaten-per-hoofdtrainer"')).toBeLessThan(html.indexOf('id="mijlpalen"'))
    expect(html.indexOf('id="mijlpalen"')).toBeLessThan(html.indexOf('id="records"'))
    expect(card).toContain('250e wedstrijd')
    expect(card).toContain('Alleen de Eredivisie sinds 1990/91 telt')
    expect(card).toContain('Testdorp FC')
    expect(card).toContain('Volgende: de 100e overwinning, nog 9 te gaan.')
  })

  it('counts the Eredivisie alone, whatever the choice, so the card is the same for every choice', async () => {
    const all = cardOf(await render(), 'mijlpalen')

    for (const competitie of ['eredivisie', 'play-offs', 'beker', 'europa']) {
      expect(cardOf(await render({ competitie }), 'mijlpalen'), competitie).toBe(all)
    }

    expect(all).toContain(
      'Alleen de Eredivisie sinds 1990/91 telt, ook bij een andere keuze. In 1991/92 speelden we in de Eerste divisie.',
    )
  })

  it('has the card of the added-up standings after Mijlpalen and before Records', async () => {
    const html = await render()
    const card = cardOf(html, 'eredivisie-sinds-1990-91')

    expect(html.indexOf('id="mijlpalen"')).toBeLessThan(html.indexOf('id="eredivisie-sinds-1990-91"'))
    expect(html.indexOf('id="eredivisie-sinds-1990-91"')).toBeLessThan(html.indexOf('id="records"'))
    expect(card).toContain('>Eredivisie sinds 1990/91</a></h2>')
    expect(card).toContain('>Onze eindstanden opgeteld, tot en met 2025/26.</p>')
    expect(card).not.toContain('staan we')
    expect(card).toMatch(/<a [^>]*href="\/wedstrijden\/historie\/eredivisie"[^>]*>Naar de ranglijst/)
    // A white card, as the column it stands in, without an image to share.
    expect(html).toMatch(
      /<section aria-labelledby="eredivisie-sinds-1990-91" class="hf-card">|<section class="hf-card" aria-labelledby="eredivisie-sinds-1990-91">/,
    )
    expect(html).not.toContain('delen/all-time-eredivisie')
  })

  it('has three clubs in that card with us in the middle, at their places in the whole ranking', async () => {
    const card = cardOf(await render(), 'eredivisie-sinds-1990-91')

    expect(card).toContain('>Eredivisie sinds 1990/91: drie clubs rond sc Heerenveen, tot en met 2025/26</caption>')
    expect(
      [...card.matchAll(/<th[^>]*scope="col"[^>]*>(.*?)<\/th>/g)].map(([, th]) => th?.replaceAll(/<[^>]*>/g, '')),
    ).toEqual(['#plaats', 'Club', 'seizoenen', 'punten'])
    expect(tableRowsOf(card)).toEqual([
      ['2', 'Testclub Oost', '19', '1.612'],
      ['3', 'sc Heerenveen, onze club', '18', '1.524'],
      ['4', 'Proefstad SV', '17', '1.436'],
    ])
    // Our row is marked by more than colour, and the names are no links.
    expect(card).toMatch(/<tr class="hf-data-table-highlight"><td[^>]*>3<\/td><th scope="row">/)
    expect(card).not.toMatch(/<th scope="row">(?:(?!<\/th>).)*<a[ >]/)
    // No columns that stay: with them the table scrolls on a phone of 320 pixels (#2062). Each
    // word of a club name is whole, so it breaks only at a space or after a hyphen.
    expect(card).not.toContain('hf-data-table-sticky')
    const whole = (word: string) => `<span class="hf-data-table-whole">${word}</span>`
    expect(card).toContain(`<th scope="row">${whole('sc')} ${whole('Heerenveen')}<span`)
    // The points are the key figure, and the legend under the table names both pictograms.
    expect(card).toMatch(/<td class="[^"]*hf-key[^"]*">1\.524<\/td>/)
    expect(card).toMatch(/class="hf-table-legend".*seizoenen.*punten.*Naar de ranglijst/s)
  })

  it('lets a club name in that card break after a hyphen', async () => {
    vi.mocked(getAllTimeEredivisie).mockResolvedValue({
      clubs: allTimeOf('Oefenveen-Proefpolder', 'sc Heerenveen', 'Demo Boys'),
      pages: [],
      seasons: ['2025/26'],
    })

    const card = cardOf(await render(), 'eredivisie-sinds-1990-91')

    // Two parts that stay whole, with nothing between them: the line can break there.
    const whole = (word: string) => `<span class="hf-data-table-whole">${word}</span>`
    expect(card).toContain(`<th scope="row">${whole('Oefenveen-')}${whole('Proefpolder')}</th>`)
  })

  it.each([
    {
      clubs: ['sc Heerenveen', 'Testclub Oost', 'Proefstad SV', 'Demo Boys'],
      expected: ['sc Heerenveen, onze club', 'Testclub Oost', 'Proefstad SV'],
      said: 'drie clubs',
      where: 'first',
    },
    {
      clubs: ['Voorbeeld United', 'Testclub Oost', 'Proefstad SV', 'sc Heerenveen'],
      expected: ['Testclub Oost', 'Proefstad SV', 'sc Heerenveen, onze club'],
      said: 'drie clubs',
      where: 'last',
    },
    {
      clubs: ['Testclub Oost', 'sc Heerenveen'],
      expected: ['Testclub Oost', 'sc Heerenveen, onze club'],
      said: 'de clubs',
      where: 'one of two clubs',
    },
  ])('has the three clubs or fewer of the card when we are $where', async ({ clubs, expected, said }) => {
    vi.mocked(getAllTimeEredivisie).mockResolvedValue({ clubs: allTimeOf(...clubs), pages: [], seasons: ['2025/26'] })

    const card = cardOf(await render(), 'eredivisie-sinds-1990-91')

    expect(tableRowsOf(card).map((row) => row[1])).toEqual(expected)
    // The hidden caption only says "drie" when there are three.
    expect(card).toContain(`>Eredivisie sinds 1990/91: ${said} rond sc Heerenveen, tot en met 2025/26</caption>`)
  })

  it('has no card to the added-up standings without our row', async () => {
    vi.mocked(getAllTimeEredivisie).mockResolvedValue({
      clubs: allTimeOf('Testclub Oost', 'Proefstad SV'),
      pages: [],
      seasons: ['2025/26'],
    })

    expect(await render()).not.toContain('eredivisie-sinds-1990-91')
  })

  it('has the same card for every choice of competition, as Mijlpalen', async () => {
    const all = cardOf(await render(), 'eredivisie-sinds-1990-91')

    for (const competitie of ['eredivisie', 'play-offs', 'beker', 'europa']) {
      expect(cardOf(await render({ competitie }), 'eredivisie-sinds-1990-91'), competitie).toBe(all)
    }
  })

  it('has no card to the added-up standings without final standings', async () => {
    vi.mocked(getAllTimeEredivisie).mockResolvedValue({ clubs: [], pages: [], seasons: [] })

    const html = await render()

    expect(html).not.toContain('eredivisie-sinds-1990-91')
    expect(html).toContain('aria-label="De hoofdtrainers, de mijlpalen en de records"')
  })

  it('shows the page without that card when the standings can not be read, and logs why', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getAllTimeEredivisie).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).not.toContain('eredivisie-sinds-1990-91')
    expect(html).toContain('id="records"')
    expect(error).toHaveBeenCalledWith(
      'Could not read the final standings for the card to /wedstrijden/historie/eredivisie: down',
    )
  })

  it('asks for the pages of the matches of the rows only', async () => {
    await render()

    // The card Zegereeksen asks for the pages of its own matches too (see below).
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
    expect(html).toContain('aria-label="De hoofdtrainers, de Eredivisie sinds 1990/91 en de records"')
  })

  it('shows the page without the card Mijlpalen when the standings can not be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getLeagueTotals).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).not.toContain('id="mijlpalen"')
    expect(html).toContain('id="resultaten-per-hoofdtrainer"')
    expect(error).toHaveBeenCalledWith('Could not read the milestones for /wedstrijden/historie: down')
  })

  it('has the card Zegereeksen under Per competitie in the first column, with its series closed', async () => {
    const html = await render()
    const card = cardOf(html, 'zegereeksen')

    expect(html.indexOf('id="per-competitie"')).toBeLessThan(html.indexOf('id="zegereeksen"'))
    expect(html.indexOf('id="zegereeksen"')).toBeLessThan(html.indexOf('id="resultaten-per-hoofdtrainer"'))
    // The win in the Eerste divisie of 1991/92 and the first of 2025/26: a draw follows.
    expect(card.replaceAll(/<[^>]*>/g, ' ').replaceAll(/\s+/g, ' ')).toContain(
      '2 1 sep 1991 tot 20 sep 2025 Seizoenen 1991/92 tot 2025/26. De 2 wedstrijden van 1 sep 1991 tot 20 sep 2025',
    )
    expect(card).toContain('<details class="hf-disclosure hf-disclosure-plain">')
    expect(card).not.toContain('Loopt nog')
    expect(card).toContain('Alle wedstrijden tellen, ook de beker en Europa. Een zege na strafschoppen telt mee.')
  })

  it('follows the choice with Zegereeksen, and has no card without two wins in a row', async () => {
    expect(cardOf(await render({ competitie: 'eredivisie' }), 'zegereeksen')).toContain('Alleen de competitie telt.')

    const cup = await render({ competitie: 'beker' })

    expect(cup).not.toContain('zegereeksen')
    expect(cup).toContain('aria-label="De hoofdtrainers, de mijlpalen, de Eredivisie sinds 1990/91 en de records"')
  })

  it('asks for the pages of the matches of the series only', async () => {
    await render()

    expect(vi.mocked(getMatchPages).mock.calls.map(([matches]) => matches)).toContainEqual([
      expect.objectContaining({ matchDate: '1991-09-01', season: '1991/92' }),
      expect.objectContaining({ matchDate: '2025-09-20', season: '2025/26' }),
    ])
  })

  it('shows the page without the card Zegereeksen when the pages of its matches can not be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getMatchPages).mockImplementation(async (wanted) =>
      wanted.length === 2 ? Promise.reject(new Error('down')) : new Map(),
    )

    const html = await render()

    expect(html).not.toContain('id="zegereeksen"')
    expect(html).toContain('id="mijlpalen"')
    expect(error).toHaveBeenCalledWith('Could not read the series of wins for /wedstrijden/historie: down')
  })

  it('credits Wikipedia and the old fansite when matches come from it', async () => {
    const html = await render()

    expect(html).toContain('hf-sources-disclosure')
    expect(html).toContain('Oudere wedstrijden komen van de sc Heerenveen Fansite.')
  })

  it('says under the chart that we do not know the place when the places can not be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getFinalPlaces).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(cardOf(html, 'seizoen-voor-seizoen')).toContain('De plek kennen we nog niet.')
    expect(cardOf(html, 'seizoen-voor-seizoen')).not.toContain('hf-bar-chart')
    expect(cardOf(html, 'de-seizoenen')).toContain('<table')
    expect(error).toHaveBeenCalledWith('Could not read our place in the seasons for /wedstrijden/historie: down')
  })

  it('shows the page without the head coaches when they can not be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getCoachResultData).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).not.toContain('resultaten-per-hoofdtrainer')
    expect(html).not.toContain('De hoofdtrainers')
    // The second column then has the cards Mijlpalen and Records.
    expect(html).toContain('aria-label="De mijlpalen, de Eredivisie sinds 1990/91 en de records"')
    expect(html).toContain('id="records"')
    expect(html).toContain('id="de-seizoenen"')
    expect(error).toHaveBeenCalledWith('Could not read the results per head coach for /wedstrijden/historie: down')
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
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getAllMatches).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/wedstrijden/historie"')
  })

  it('has a title and a description of its own', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Historie sinds 1990/91')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/wedstrijden/historie')
    expect(metadata.description).toContain('sinds 1990/91')
    expect(metadata.description!.length).toBeLessThanOrEqual(160)
  })
})

describe('the bar "Op deze pagina:"', () => {
  it('has a link to each card of the page, in its order', async () => {
    expect(
      expectShortcuts(await Shortcuts({ searchParams: Promise.resolve({}) }), await render()),
    ).toBeGreaterThanOrEqual(5)
  })
})
