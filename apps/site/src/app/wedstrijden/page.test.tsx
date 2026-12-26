import type { PublicMatch, PublicStaff } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { loadOpenGames, type OpenMatch } from '#src/fans/open-games'
import { getAllMatches, getLeagueResults, getMatchData, getMatchSeasons } from '#src/matches'
import { matchShortcutsOf } from '#src/matchShortcuts'
import { getLiveReports, getPreviewAddresses, getReportAddresses } from '#src/report-data'
import { legendsOf } from '#src/test-legend'
import { allMatchesOf, leagueResultsData, leagueRoundOf, matchData } from '#src/test-matches'
import { withoutIcons } from '#src/without-icons'

import { MatchesPage as MatchesView } from './matches-page'
import MatchesPage, { generateMetadata } from './page'

// Only the query is replaced: the split into the programme and the results is the real one.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(() => Promise.resolve([])),
  getLeagueResults: vi.fn(),
  getMatchData: vi.fn(),
  getMatchSeasons: vi.fn(),
}))

// The card Opvallende uitslagen takes the names of the clubs from here; the tests give none.
vi.mock('#src/opponents', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getClubLastWins: vi.fn(() => Promise.resolve([])),
}))

// The names of the clubs come from the database; the tests have no club with a list of names.
vi.mock('#src/season-names', async (importOriginal) => {
  const original = await importOriginal<{ emptyNameBook: unknown }>()

  return { ...original, getNameBook: vi.fn(() => Promise.resolve(original.emptyNameBook)) }
})

// Which games are open is tested on its own (open-games.test.ts); here the page shows them.
vi.mock('#src/fans/open-games', () => ({ loadOpenGames: vi.fn() }))
vi.mock('next/headers', () => ({
  cookies: () => {
    throw new Error('The page must not read the cookies of the visitor')
  },
}))

vi.mock('#src/report-data', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getLiveReports: vi.fn(),
  getPreviewAddresses: vi.fn(),
  getReportAddresses: vi.fn(),
}))

// A first round with all nine matches, of 18 clubs, so Seizoen has Verloop op de ranglijst.
const fullRound = Array.from({ length: 9 }, (_, index) => ({
  awayClub: `Uit ${index}`,
  awayGoals: 0,
  homeClub: index === 0 ? 'sc Heerenveen' : `Thuis ${index}`,
  homeGoals: 1,
  round: 1,
})) as Awaited<ReturnType<typeof getLeagueResults>>

// The afternoon of Friday 23 October 2026 in the Netherlands.
const now = new Date('2026-10-23T13:40:00Z')

async function render(searchParams: Record<string, string | string[] | undefined> = {}) {
  return withoutIcons(renderToStaticMarkup(await MatchesPage({ searchParams: Promise.resolve(searchParams) })))
}

/** All the cards with results, from the first one to the end of the main. */
function resultCards(html: string) {
  const start = html.indexOf('<h2 class="hf-heading-2 hf-heading-anchored" id="uitslagen">')

  // The table comes after the results in the source, so the results end at its column.
  return html.slice(start, html.indexOf('aria-labelledby="stand"'))
}

/** The part of the page under the h2 with this id, up to the next h2 or the end. */
function section(html: string, id: string) {
  const start = html.indexOf(`<h2 class="hf-heading-2 hf-heading-anchored" id="${id}">`)
  const end = html.indexOf('<h2', start + 1)

  return html.slice(start, end === -1 ? undefined : end)
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllMatches).mockReset()
  vi.mocked(getAllMatches).mockResolvedValue([])
  vi.mocked(getLeagueResults).mockReset()
  vi.mocked(getMatchData).mockReset()
  vi.mocked(getMatchSeasons).mockReset()
  vi.mocked(getLeagueResults).mockResolvedValue([])
  vi.mocked(getMatchData).mockResolvedValue(matchData)
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27'])
  vi.mocked(getReportAddresses).mockReset()
  vi.mocked(getReportAddresses).mockResolvedValue(new Map())
  vi.mocked(getLiveReports).mockReset()
  vi.mocked(getLiveReports).mockResolvedValue(new Set())
  vi.mocked(getPreviewAddresses).mockReset()
  vi.mocked(getPreviewAddresses).mockResolvedValue(new Map())
  vi.mocked(loadOpenGames).mockReset()
  vi.mocked(loadOpenGames).mockResolvedValue([])
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the links to the pages of the matches', () => {
  it('has no link in the results when no match has a page', async () => {
    expect(resultCards(await render())).not.toContain('hf-match-link')
  })

  it('makes the line with the clubs the link to the page of a match, and leaves the other lines plain of a match that has a page with a link to it, and leaves the other lines plain', async () => {
    vi.mocked(getReportAddresses).mockResolvedValue(
      new Map([['Eredivisie|Speelronde 7', '/wedstrijden/2026-27/2026-09-20-oud-resultaat']]),
    )

    const html = await render()
    const links = [...html.matchAll(/<a[^>]*href="(\/wedstrijden\/2026-27\/[^"]*)"[^>]*>(.*?)<\/a>/gu)]

    expect(links.map((link) => link[1])).toEqual(['/wedstrijden/2026-27/2026-09-20-oud-resultaat'])
    expect(links[0]?.[2]).toContain(', verslag</span>')
    expect(resultCards(html).match(/class="hf-match-link"/gu)).toHaveLength(1)
  })

  it('shows the referee under the clubs in Programma, and not in the results', async () => {
    vi.mocked(getReportAddresses).mockResolvedValue(
      new Map([['Eredivisie|Speelronde 7', '/wedstrijden/2026-27/2026-09-20-oud-resultaat']]),
    )
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: matchData.matches.map((match) => ({ ...match, referee: 'Pieter Maquette' })),
    })

    const html = await render()

    expect(section(html, 'programma')).toContain('Pieter Maquette')
    expect(resultCards(html)).not.toContain('Pieter Maquette')
  })

  it('shows the results without links, and says why in the log, when the pages cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getReportAddresses).mockRejectedValue(new Error('boem'))

    const html = await render()

    expect(resultCards(html)).not.toContain('hf-match-link')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('Could not read the match reports'))
  })
})

describe('the page /wedstrijden', () => {
  it('has one h1 and four h2 headings in order: the programme, a card for each competition with results, and the table', async () => {
    const html = await render()

    expect(html.match(/<h[1-6][^>]*>.*?<\/h[1-6]>/g)).toEqual([
      '<h1 class="hf-heading-1">Wedstrijden</h1>',
      '<h2 class="hf-heading-2 hf-heading-anchored" id="programma"><span class="hf-heading-target"></span><a class="hf-heading-link" href="#programma">Programma</a></h2>',
      '<h2 class="hf-heading-2 hf-heading-anchored" id="uitslagen"><span class="hf-heading-target"></span><a class="hf-heading-link" href="#uitslagen">Eredivisie</a></h2>',
      '<h2 class="hf-heading-2 hf-heading-anchored" id="uitslagen-knvb-beker"><span class="hf-heading-target"></span><a class="hf-heading-link" href="#uitslagen-knvb-beker">KNVB Beker</a></h2>',
      '<h2 class="hf-heading-2 hf-heading-anchored" id="stand"><span class="hf-heading-target"></span><a class="hf-heading-link" href="#stand">Stand</a></h2>',
    ])
  })

  it('has no introduction under the h1: the headings of the cards say what is on the page', async () => {
    const html = await render()

    expect(html).not.toContain('hf-intro')
    expect(html).toMatch(
      /<div class="hf-page-cell" style="grid-area:head"><h1 class="hf-heading-1">Wedstrijden<\/h1><\/div>/,
    )
  })

  describe('the order of the parts of a card', () => {
    // The parts of a card stand in a fixed order: the heading, the explanation, the content,
    // the legend, the count with the sentences that go with it, the link, and the credit.
    /** Fails when a part is missing, or stands before the one in front of it. */
    function expectInOrder(card: string, parts: string[]) {
      const places = parts.map((part) => card.indexOf(part))

      expect(places.filter((place) => place === -1).length, `missing from the card: ${parts.join(' | ')}`).toBe(0)
      expect(places, parts.join(' | ')).toEqual([...places].sort((a, b) => a - b))
    }

    it('has the legend of a table under it, and the link to our place in the league last', async () => {
      vi.mocked(getLeagueResults).mockResolvedValue(fullRound)
      expectInOrder(section(await render(), 'stand'), [
        '</h2>',
        '<table',
        'hf-bar-legend',
        'href="/wedstrijden/seizoen#verloop-op-de-ranglijst"',
      ])
    })

    it('has the legend of the abbreviations of a match under the list of matches, and the link to the course of the season last', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: matchData.matches.map((match) => (match.status === 'played' ? { ...match, extraTime: true } : match)),
      })

      expectInOrder(section(await render(), 'uitslagen'), [
        '</h2>',
        '<ul',
        'n.v. na verlenging',
        '#verloop-van-het-seizoen',
      ])
    })
  })

  it('has a heading for every link of the bar under the header, with the id the link goes to, in the same order', async () => {
    const html = await render()
    const ids = [...html.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => `#${id}`)

    expect(matchShortcutsOf(true, 0, ['Eredivisie', 'KNVB Beker']).map((item) => item.href)).toEqual(ids)
  })

  it('has Programma, the results, the table and the rest in the source in that order, as on a phone', async () => {
    const html = await render()
    const main = html.match(/<main[^>]*>.*<\/main>/s)?.[0] ?? ''

    expect(html.match(/<main/g)).toHaveLength(1)
    expect(html).not.toContain('<aside')
    expect(main).toMatch(
      /^<main class="hf-page-main hf-page-main-grid" style="[^"]*--hf-page-columns:var\(--hf-page-columns-equal\)/,
    )
    expect(main.match(/class="hf-page-flow-item hf-page-flow-(start|end)"/g)).toEqual([
      'class="hf-page-flow-item hf-page-flow-start"',
      'class="hf-page-flow-item hf-page-flow-end"',
      'class="hf-page-flow-item hf-page-flow-start"',
      'class="hf-page-flow-item hf-page-flow-end"',
    ])
    const order = [
      'id="programma"',
      'id="uitslagen"',
      'id="uitslagen-knvb-beker"',
      'id="stand"',
      'hf-sources-disclosure',
    ]

    expect(order.map((id) => main.indexOf(id))).toEqual(order.map((id) => main.indexOf(id)).toSorted((a, b) => a - b))
    expect(main.indexOf('id="programma"')).toBeGreaterThan(main.indexOf('hf-page-toolbar'))
    expect(main.match(/<h1/g)).toHaveLength(1)
  })

  it('has none of the cards with figures: they are on the page Seizoen', async () => {
    const html = await render()

    for (const id of [
      'onze-plek-in-de-competitie',
      'verloop-van-het-seizoen',
      'reeksen',
      'thuis-en-uit',
      'toeschouwers',
      'doelpuntenmakers',
      'topscorers',
      'de-nul-gehouden',
      'nul-gehouden',
      'doelpunten-per-kwartier',
      'hoe-de-wedstrijden-verlopen',
      'records',
    ]) {
      expect(html).not.toContain(`id="${id}"`)
    }
  })

  it('has under the table a link to our place in the league and under the results one to the course of the season, on the page Seizoen', async () => {
    vi.mocked(getLeagueResults).mockResolvedValue(fullRound)
    const html = await render()

    expect(section(html, 'stand')).toContain(
      '<a href="/wedstrijden/seizoen#verloop-op-de-ranglijst">Naar het verloop op de ranglijst</a>',
    )
    expect(section(html, 'uitslagen')).toContain(
      '<a href="/wedstrijden/seizoen#verloop-van-het-seizoen">Het verloop van het seizoen</a>',
    )
  })

  it('has no link under the table to our place per round when Seizoen has no such card', async () => {
    expect(section(await render(), 'stand')).not.toContain('/wedstrijden/seizoen')
  })

  it('has no link to the cards with figures under a table or results that are not there yet', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: [], standings: [] })

    expect(await render()).not.toContain('/wedstrijden/seizoen')
  })

  it('has no order or style attribute but the length of a bar and the place of a label or a bar of a chart, so the order on a phone is the order in the source', async () => {
    expect(await render()).not.toMatch(
      / style="(?!grid-area:[a-z0-9-]+"|--hf-page-areas-narrow:[^"]*"|--hf-bar-share:[\d.]+"|--hf-donut-cos:|--hf-donut-scale:[\d.]+"|--hf-donut-strength:\d+%(?:;--hf-donut-deepen:\d+%)?"|--hf-bar-chart-(?:slots|at|share|across):[\d.]+")|order:/,
    )
  })

  it('names each card by its h2, so the links with a hash on the homepage have a target', async () => {
    const html = await render()

    for (const id of ['programma', 'uitslagen', 'stand']) {
      expect(html).toMatch(new RegExp(`<section class="hf-card[ a-z-]*" aria-labelledby="${id}">`))
    }
  })

  it('gives the programme and the results the white surface and the table the soft one', async () => {
    const html = await render()

    for (const [id, surface] of [
      ['programma', 'hf-card'],
      ['uitslagen', 'hf-card'],
      ['uitslagen-knvb-beker', 'hf-card'],
      ['stand', 'hf-card hf-card-soft hf-card-shareable'],
    ] as const) {
      expect(html).toContain(`<section class="${surface}" aria-labelledby="${id}">`)
    }
  })

  it('lets the visitor make an image of the table, and of no other card', async () => {
    const html = await render()
    const shareable = [...html.matchAll(/<section class="[^"]*hf-card-shareable[^"]*" aria-labelledby="([^"]+)"/g)].map(
      ([, id]) => id,
    )

    expect(shareable).toEqual(['stand'])
    expect(html.match(/data-hf-card-share/g)).toHaveLength(1)
    for (const id of ['programma', 'uitslagen']) {
      expect(html).toContain(`<section class="hf-card" aria-labelledby="${id}">`)
    }
  })

  it('has no button for an image on a card that has no facts yet', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: [], standings: [] })

    expect(await render()).not.toContain('hf-card-shareable')
  })

  it('shows every match still to come in the programme, in order, a postponed one and a weekend included', async () => {
    const programme = section(await render(), 'programma')

    expect(programme.match(/class="hf-match"/g)).toHaveLength(3)
    expect(programme.indexOf('Speelronde 5')).toBeLessThan(programme.indexOf('Speelronde 10'))
    expect(programme.indexOf('Speelronde 10')).toBeLessThan(programme.indexOf('Speelronde 22'))
    expect(programme).toContain('Uitgesteld')
    expect(programme).toContain('wo 28 okt 19:45')
    expect(programme).toContain('weekend 12–14 februari')
    expect(programme).not.toContain('Speelronde 9')
  })

  it('shows the results of a competition with the newest first, with the day', async () => {
    const results = section(await render(), 'uitslagen')

    expect(results.match(/class="hf-match"/g)).toHaveLength(3)
    expect(results.indexOf('Speelronde 9')).toBeLessThan(results.indexOf('Speelronde 8'))
    expect(results.indexOf('Speelronde 8')).toBeLessThan(results.indexOf('Speelronde 7'))
    expect(results).toContain('>11 okt 2026</time>')
    expect(results).toContain('2–0')
  })

  it('has a card for each competition with results, named after it and without the competition in each line', async () => {
    const html = await render()
    const league = section(html, 'uitslagen')
    const cup = section(html, 'uitslagen-knvb-beker')

    expect(league).toContain('>Eredivisie</a>')
    expect(cup).toContain('>KNVB Beker</a>')
    expect(league.indexOf('Speelronde 9')).toBeGreaterThan(-1)
    expect(cup).toContain('Tweede ronde')
    expect(cup).not.toContain('Speelronde')
    expect(resultCards(html)).not.toContain('Eredivisie</span>')
    expect(league).toContain('Het verloop van het seizoen')
    expect(cup).not.toContain('Het verloop van het seizoen')
  })

  it('ends a line of a result with the day, after the round, and has no stadium', async () => {
    const results = section(await render(), 'uitslagen')

    expect(results).toContain(
      '<p class="hf-meta hf-match-when"><span class="hf-match-part">Speelronde 9</span> <span aria-hidden="true">·</span> <span class="hf-match-part"><time dateTime="2026-10-11">11 okt 2026</time></span></p>',
    )
    expect(results).not.toContain('Voorbeeldpark')
    expect(results).not.toMatch(/Thuis|Uit</)
  })

  it('puts the competition and the round above the clubs in the programme, and the day and the stadium under them', async () => {
    const programme = section(await render(), 'programma')

    expect(programme).toContain(
      'Eredivisie</span> <span aria-hidden="true">·</span> <span class="hf-match-part">Speelronde 10</span></p>',
    )
    expect(programme).toMatch(
      /hf-match-where"><span class="hf-match-part"><time[^>]*>wo 28 okt 19:45<\/time><\/span> <span aria-hidden="true">·<\/span> <span class="hf-match-part">Stadion Proeflaan<\/span><\/p>/,
    )
    expect(programme.indexOf('wo 28 okt 19:45')).toBeGreaterThan(programme.indexOf('Proefstad SV'))
    expect(programme.indexOf('Speelronde 10')).toBeLessThan(programme.indexOf('Proefstad SV'))
  })

  it('has a card Uitslagen for each competition only when it has a result, in the order of the bar', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: matchData.matches.filter((match) => match.competition !== 'KNVB Beker'),
    })

    const html = await render()

    expect(html).not.toContain('uitslagen-knvb-beker')
    expect(section(html, 'uitslagen')).toContain('>Eredivisie</a>')
  })

  it('calls the card with the table Stand, and not Eindstand, which is for a season that is over', async () => {
    const html = await render()

    expect(html).toContain('href="#stand">Stand</a>')
    expect(html).not.toContain('Eindstand')
    expect(html).not.toContain('eindstand')
    // The table is a card of its own, named by its heading; the rest is named by its content.
    expect(html).toContain('aria-labelledby="stand"')
    expect(html).toContain('<section class="hf-page-flow-item hf-page-flow-end" aria-label="De bron">')
  })

  describe('a match that is drawn and has two possible opponents', () => {
    const announced = {
      competition: 'KNVB Beker',
      dateText: '12, 13 of 14 januari 2027',
      home: true,
      kickoffAt: null,
      matchDate: '2027-01-12',
      opponent: "Excelsior '31 of N.E.C.",
      round: 'Achtste finale',
      stadium: 'Stadion Aankondiging',
    } as const
    const withAnnouncement = { ...matchData, announcements: [announced] }

    it('is a line of the programme with its competition, round, days and stadium, between the matches by its date', async () => {
      vi.mocked(getMatchData).mockResolvedValue(withAnnouncement)

      const programme = section(await render(), 'programma')

      expect(programme.match(/class="hf-match"/gu)).toHaveLength(4)
      expect(programme).toContain('sc Heerenveen</span>')
      expect(programme).toContain('Excelsior &#x27;31 of N.E.C.')
      // A screen reader reads "sc Heerenveen tegen Excelsior '31 of N.E.C.".
      expect(programme.match(/<span class="hf-visually-hidden">tegen<\/span>/gu)).toHaveLength(4)
      expect(programme).toContain(
        'KNVB Beker</span> <span aria-hidden="true">·</span> <span class="hf-match-part">Achtste finale</span>',
      )
      expect(programme).toContain('<time dateTime="2027-01-12">12, 13 of 14 januari</time>')
      expect(programme).toContain('Stadion Aankondiging')
      expect(programme.indexOf('Speelronde 10')).toBeLessThan(programme.indexOf('Achtste finale'))
      expect(programme.indexOf('Achtste finale')).toBeLessThan(programme.indexOf('Speelronde 22'))
      expect(resultCards(await render())).not.toContain('Excelsior')
    })

    it('has no link, also when a page or a game has its competition and round', async () => {
      const key = 'KNVB Beker|Achtste finale'

      vi.mocked(getMatchData).mockResolvedValue({ ...withAnnouncement, matches: [] })
      vi.mocked(getReportAddresses).mockResolvedValue(new Map([[key, '/wedstrijden/2026-27/aankondiging']]))
      vi.mocked(getPreviewAddresses).mockResolvedValue(new Map([[key, '/wedstrijden/2026-27/aankondiging']]))
      vi.mocked(loadOpenGames).mockResolvedValue([
        {
          closesAt: new Date('2027-01-12T19:00:00Z'),
          game: 'prognose',
          match: {
            competition: 'KNVB Beker',
            home: true,
            opponent: announced.opponent,
            round: announced.round,
            season: '2026/27',
          } as OpenMatch,
        },
      ])

      const programme = section(await render(), 'programma')

      // It is the only line of the card, and the one link in it is that of the heading.
      expect(programme.match(/class="hf-match"/gu)).toHaveLength(1)
      expect(programme.match(/<a /gu)).toHaveLength(1)
      expect(programme).not.toContain('geen wedstrijden meer')
    })

    it('credits Wikipedia when it is all the season has', async () => {
      vi.mocked(getMatchData).mockResolvedValue({ ...withAnnouncement, matches: [], standings: [] })

      expect(await render()).toContain('Bronnen')
    })

    it.each([
      ['on the last of its days', '2027-01-14T20:00:00Z', true],
      ['the day after its days', '2027-01-15T12:00:00Z', false],
    ])('is in the programme %s: %s', async (_name, at, shown) => {
      vi.setSystemTime(new Date(at))
      vi.mocked(getMatchData).mockResolvedValue({ ...withAnnouncement, matches: [] })

      const html = await render()

      expect(section(html, 'programma').includes('Excelsior')).toBe(shown)
      expect(resultCards(html)).not.toContain('Excelsior')
    })

    it('is gone at its kick-off when it has one', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        announcements: [{ ...announced, kickoffAt: new Date('2026-10-23T13:00:00Z'), matchDate: '2026-10-23' }],
      })

      expect(section(await render(), 'programma')).not.toContain('Excelsior')
    })

    it('makes way for a match of its competition and round', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        announcements: [{ ...announced, competition: 'Eredivisie', round: 'Speelronde 10' }],
      })

      expect(section(await render(), 'programma')).not.toContain('Excelsior')
    })
  })

  describe('a match that has begun and has no result', () => {
    const cup = (kickoff: string, round: string, extra: Partial<PublicMatch> = {}): PublicMatch => ({
      ...matchData.matches[3]!,
      goals: [],
      goalsAgainst: null,
      goalsFor: null,
      kickoffAt: new Date(kickoff),
      matchDate: kickoff.slice(0, 10),
      round,
      status: 'scheduled',
      ...extra,
    })
    const withMatch = (added: PublicMatch) =>
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: [...matchData.matches, added].toSorted((a, b) => a.matchDate.localeCompare(b.matchDate)),
      })

    it('puts it at the top of the results and not in the programme, with the sentence after two hours', async () => {
      withMatch(cup('2026-10-22T18:45:00Z', 'Derde ronde'))
      const html = await render()
      const results = resultCards(html)

      expect(section(html, 'programma')).not.toContain('Derde ronde')
      expect(results.indexOf('Derde ronde')).toBeLessThan(results.indexOf('Tweede ronde'))
      expect(results.match(/Gegevens nog niet beschikbaar/g)).toHaveLength(1)
      expect(results).toContain('do 22 okt 20:45')
    })

    it('shows only the time within the two hours of the kick-off, still in the results', async () => {
      withMatch(cup('2026-10-23T12:00:00Z', 'Derde ronde'))
      const html = await render()

      expect(section(html, 'uitslagen-knvb-beker')).toContain('Derde ronde')
      expect(section(html, 'programma')).not.toContain('Derde ronde')
      expect(html).not.toContain('Gegevens nog niet beschikbaar')
    })

    it('shows the result, and no sentence, as soon as the match is played with a score', async () => {
      withMatch(cup('2026-10-22T18:45:00Z', 'Derde ronde', { goalsAgainst: 1, goalsFor: 3, status: 'played' }))
      const html = await render()

      expect(section(html, 'uitslagen-knvb-beker')).toContain('1–3')
      expect(html).not.toContain('Gegevens nog niet beschikbaar')
    })

    it('says nothing of the sort for a match still to come, and keeps a postponed match in the programme', async () => {
      const html = await render()

      expect(html).not.toContain('Gegevens nog niet beschikbaar')
      expect(section(html, 'programma')).toContain('Uitgesteld')
    })

    it('keeps the sentence about no results for a season in which no match has begun', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: [cup('2026-11-22T18:45:00Z', 'Derde ronde')],
      })

      expect(section(await render(), 'uitslagen')).toContain('We hebben nog geen uitslagen van dit seizoen.')
    })
  })

  describe('a match of the play-offs for the Conference League', () => {
    const playoffs = (extra: Partial<PublicMatch> = {}): PublicMatch => ({
      ...matchData.matches[3]!,
      competition: 'Play-offs Conference League',
      goals: [],
      goalsAgainst: 3,
      goalsFor: 2,
      kickoffAt: new Date('2026-10-22T19:00:00Z'),
      matchDate: '2026-10-22',
      opponent: 'FC Voorbeeld',
      round: 'Halve finale',
      status: 'played',
      ...extra,
    })
    const withMatch = (added: PublicMatch) =>
      vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: [...matchData.matches, added] })

    it('names the competition and the round as text in the results, with the result', async () => {
      withMatch(playoffs())

      const results = section(await render(), 'uitslagen-play-offs')

      expect(results).toContain('>Play-offs Conference League</a>')
      expect(results).toContain('Halve finale')
      expect(results).toContain('FC Voorbeeld')
      expect(results).toContain('3–2')
      expect(results).toContain('3 tegen 2')
    })

    it('puts it in the programme, with the competition and the round, while it is still to be played', async () => {
      withMatch(
        playoffs({
          goalsAgainst: null,
          goalsFor: null,
          kickoffAt: new Date('2026-10-30T19:00:00Z'),
          matchDate: '2026-10-30',
          status: 'scheduled',
        }),
      )

      const html = await render()

      expect(section(html, 'programma')).toContain('Play-offs Conference League')
      expect(section(html, 'programma')).toContain('Halve finale')
      expect(resultCards(html)).not.toContain('Halve finale')
    })

    it('says "Gegevens nog niet beschikbaar" after two hours without a result, like any other match', async () => {
      withMatch(playoffs({ goalsAgainst: null, goalsFor: null, status: 'scheduled' }))

      const results = section(await render(), 'uitslagen-play-offs')

      expect(results).toContain('Halve finale')
      expect(results.match(/Gegevens nog niet beschikbaar/g)).toHaveLength(1)
    })
  })

  describe('the line under the table when the data is behind', () => {
    const lacking = (kickoff: string): PublicMatch => ({
      ...matchData.matches[3]!,
      goals: [],
      goalsAgainst: null,
      goalsFor: null,
      kickoffAt: new Date(kickoff),
      matchDate: kickoff.slice(0, 10),
      round: 'Derde ronde',
      status: 'scheduled',
    })
    const withMatch = (added: PublicMatch) =>
      vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: [...matchData.matches, added] })

    it('says the data is not up to date, in the meta style, when a match has no result two hours after its kick-off', async () => {
      withMatch(lacking('2026-10-22T18:45:00Z'))
      const table = section(await render(), 'stand')

      expect(table.match(/Gegevens nog niet bijgewerkt/g)).toHaveLength(1)
      expect(table).toContain(
        '<p class="hf-meta hf-text-missing" data-hf-card-share-skip="">Gegevens nog niet bijgewerkt</p>',
      )
    })

    it('puts the line straight under the table and above the link to our place in the league', async () => {
      withMatch(lacking('2026-10-22T18:45:00Z'))
      vi.mocked(getLeagueResults).mockResolvedValue(fullRound)
      const table = section(await render(), 'stand')
      const places = ['</table>', 'Gegevens nog niet bijgewerkt', 'Naar het verloop op de ranglijst'].map((part) =>
        table.indexOf(part),
      )

      expect(places.every((place) => place >= 0)).toBe(true)
      expect(places).toEqual([...places].sort((a, b) => a - b))
    })

    it('says nothing within the two hours of the kick-off, or when every result is there', async () => {
      expect(await render()).not.toContain('Gegevens nog niet bijgewerkt')

      withMatch(lacking('2026-10-23T12:00:00Z'))
      expect(await render()).not.toContain('Gegevens nog niet bijgewerkt')
    })

    it('has no line in a card without a table', async () => {
      withMatch(lacking('2026-10-22T18:45:00Z'))
      vi.mocked(getMatchData).mockResolvedValue({ ...(await getMatchData()), standings: [] })

      expect(await render()).not.toContain('Gegevens nog niet bijgewerkt')
    })
  })

  describe('the table of a group stage', () => {
    const group = (club: string, position: number, points: number) => ({
      club,
      competition: 'Europa League' as const,
      drawn: 0,
      goalDifference: 0,
      goalsAgainst: 0,
      goalsFor: 0,
      groupName: 'Groep D',
      language: 'nl',
      lost: 0,
      played: 6,
      points,
      position,
      readAt: new Date('2026-11-18T10:00:00Z'),
      sourcePage: 'UEFA Europa League 2009/10',
      won: 0,
    })
    const europe = {
      ...matchData.matches[3]!,
      competition: 'Europa League',
      round: 'Groepsfase, wedstrijd 1/6',
    } as const
    const rows = [
      group('Demo Boys', 1, 11),
      group('Proefstad SV', 2, 8),
      group('sc Heerenveen', 3, 8),
      group('Testdorp FC', 4, 3),
    ]

    it('shows the table under the matches of its competition, with our club marked in words', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        groupStandings: rows,
        matches: [...matchData.matches, europe],
      })

      const card = section(await render(), 'uitslagen-europa-league')

      expect(card).toContain('Tabel van groep d')
      expect(card).toContain('Tabel van groep d in de Europa League van 2026/27')
      expect(card).toMatch(
        /<th scope="row">sc Heerenveen<span class="hf-visually-hidden"> \(onze club\)<\/span><\/th>/u,
      )
      expect(card.indexOf('Groepsfase')).toBeLessThan(card.indexOf('Tabel van groep d'))
      // The page of the table is in the one fold of the page, not under the table (#2168).
      expect(card).not.toContain('hf-sources-disclosure')
      const html = await render()

      expect(html.match(/<details class="hf-meta hf-sources-disclosure"/gu)).toHaveLength(1)
      expect(html).toContain('https://nl.wikipedia.org/wiki/UEFA_Europa_League_2009/10')
    })

    it('shows the table in none of the other cards', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        groupStandings: rows,
        matches: [...matchData.matches, europe],
      })

      const html = await render()

      expect(html.match(/Tabel van groep d<\/h3>/gu)).toHaveLength(1)
    })

    it('leaves the card as it was when there is no table', async () => {
      vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: [...matchData.matches, europe] })

      const html = await render()

      expect(html).toContain('Groepsfase')
      expect(html).not.toContain('Tabel van groep')
    })
  })

  describe('a cup tie after extra time or penalties', () => {
    const tie = {
      ...matchData.matches[3]!,
      competition: 'KNVB Beker',
      extraTime: true,
      goalsAgainst: 1,
      goalsFor: 1,
      penaltiesAgainst: 3,
      penaltiesFor: 4,
    } as const

    it('shows the shoot-out and says in words what the abbreviations are, under the results', async () => {
      vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: [...matchData.matches, tie] })

      const results = resultCards(await render())

      expect(results).toContain('(3–4 <abbr title="Na strafschoppen">n.s.</abbr>)')
      expect(results).toContain('1 tegen 1, na strafschoppen 3 tegen 4')
      expect(results).toContain('n.s. na strafschoppen')
      expect(results).not.toContain('n.v. na verlenging')
    })

    it('names only the abbreviations a line uses', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: [...matchData.matches, { ...tie, penaltiesAgainst: null, penaltiesFor: null, round: 'Derde ronde' }],
      })

      const results = resultCards(await render())

      expect(results).toContain('<abbr title="Na verlenging">n.v.</abbr>')
      expect(results).toContain('n.v. na verlenging')
      expect(results).not.toContain('n.s.')
    })

    it('shows the note of a stopped match as the last line of the match, and none for the others', async () => {
      const note = 'Gestaakt in minuut 82. Het restant is op 11 mei gespeeld in het Abe Lenstra Stadion.'

      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: matchData.matches.map((match) => (match.round === 'Speelronde 9' ? { ...match, note } : match)),
      })

      const results = resultCards(await render())

      expect(results.split(note)).toHaveLength(2)
      expect(results).toContain(`<p class="hf-meta hf-match-note">${note}</p></div>`)
      expect(results.match(/hf-match-note/gu)).toHaveLength(1)
    })

    it('shows the score after 90 minutes behind "n.v.", and names the abbreviation under the results', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: [
          ...matchData.matches,
          { ...tie, afterNinetyAgainst: 1, afterNinetyFor: 0, goalsFor: 2, penaltiesAgainst: null, penaltiesFor: null },
        ],
      })

      const results = resultCards(await render())

      expect(results).toContain('<abbr title="Na verlenging">n.v.</abbr>')
      expect(results).toContain('</abbr>\u00a0(1–0)')
      expect(results).toContain('1 tegen 2, na verlenging; na 90 minuten 1 tegen 0')
      expect(results).toContain('n.v. na verlenging')
    })

    it('names both abbreviations when a shoot-out follows the score after 90 minutes', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: [...matchData.matches, { ...tie, afterNinetyAgainst: 1, afterNinetyFor: 1 }],
      })

      const results = resultCards(await render())

      expect(results).toContain('1 tegen 1, na verlenging; na 90 minuten 1 tegen 1; na strafschoppen 3 tegen 4')
      expect(results).toContain('n.v. na verlenging')
      expect(results).toContain('n.s. na strafschoppen')
    })

    it('has no abbreviations and no explanation when no line needs them', async () => {
      const results = resultCards(await render())

      expect(results).not.toContain('<abbr')
      expect(results).not.toContain('na verlenging')
      expect(results).not.toContain('na strafschoppen')
    })
  })

  describe('the goal scorers', () => {
    const flagged: PublicMatch = {
      ...matchData.matches[3]!,
      goals: [
        {
          minute: 7,
          ours: false,
          ownGoal: true,
          penalty: false,
          personFamilyName: null,
          personFamilyNamePrefix: null,
          personGivenName: null,
          personId: null,
          personSlug: null,
          player: 'Klaverboer',
          playerId: null,
          playerPage: null,
          stoppageMinutes: null,
        },
        {
          minute: 90,
          ours: true,
          ownGoal: false,
          penalty: true,
          personFamilyName: null,
          personFamilyNamePrefix: null,
          personGivenName: null,
          personId: null,
          personSlug: null,
          player: 'Vente',
          playerId: null,
          playerPage: null,
          stoppageMinutes: 5,
        },
      ],
      goalsAgainst: 1,
      goalsFor: 1,
      round: 'Derde ronde',
    }

    it('shows the scorers of a played match on one line, with the club for a screen reader', async () => {
      const results = resultCards(await render())

      expect(results.match(/class="hf-match-goals"/g)).toHaveLength(2)
      expect(results).toContain('12’')
      expect(results).toContain('Teststraat')
      expect(results).toContain('minuut 90 plus 3, ')
      expect(results).toContain(', Voorbeeld United')
      expect(results).toContain(', sc Heerenveen')
    })

    it('shows no line for a match without scorers, and none for a match still to come', async () => {
      const html = await render()

      expect(html.match(/class="hf-match-goals"/g)).toHaveLength(2)
      expect(section(html, 'programma')).not.toContain('hf-match-goals')
    })

    it('names the abbreviations of an own goal and a penalty under the results, and only those', async () => {
      vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: [...matchData.matches, flagged] })

      const results = resultCards(await render())

      expect(results).toContain('<abbr title="Eigen doelpunt">e.d.</abbr>')
      expect(results).toContain('<abbr title="Strafschop">str.</abbr>')
      expect(results).toContain('e.d. eigen doelpunt, str. strafschop')
      expect(results).not.toMatch(/pen\.|penalty/i)

      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: [...matchData.matches, { ...flagged, goals: flagged.goals.slice(0, 1) }],
      })

      const own = resultCards(await render())

      expect(own).toContain('e.d. eigen doelpunt')
      expect(own).not.toContain('str. strafschop')
    })

    it('has no explanation of abbreviations when no line uses them', async () => {
      const results = resultCards(await render())

      expect(results).not.toContain('eigen doelpunt')
      expect(results).not.toContain('strafschop')
    })

    it('shows names as text', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: [
          ...matchData.matches,
          {
            ...flagged,
            goals: [
              {
                minute: 9,
                ours: true,
                ownGoal: false,
                penalty: false,
                personFamilyName: null,
                personFamilyNamePrefix: null,
                personGivenName: null,
                personId: null,
                personSlug: null,
                player: '<img src=x onerror=alert(1)>',
                playerId: null,
                playerPage: null,
                stoppageMinutes: null,
              },
            ],
          },
        ],
      })

      const results = resultCards(await render())

      expect(results).toContain('&lt;img src=x onerror=alert(1)&gt;')
      expect(results).not.toContain('<img')
    })
  })

  it('shows the full table with a caption for a screen reader that says the day, and the row of sc Heerenveen marked', async () => {
    const stand = section(await render(), 'stand')

    expect(stand).toContain('<caption class="hf-visually-hidden">Stand op 18 oktober 2026</caption>')
    expect(stand).not.toContain('role="region"')
    expect(stand).toContain('class="hf-highlight hf-standings-table-own"')
    expect(legendsOf(stand)).toEqual(['gespeeld, punten'])
    expect(stand.match(/<th scope="col"/g)?.length).toBeGreaterThan(0)
    expect(stand.match(/<tr[ >]/g)).toHaveLength(4)
  })

  it('says under the table which club lost points to a deduction, and has no such line without one', async () => {
    expect(section(await render(), 'stand')).not.toContain('aftrek')

    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      standings: matchData.standings.map((row) => (row.club === 'Testdorp FC' ? { ...row, pointsDeducted: 6 } : row)),
    })

    const stand = section(await render(), 'stand')

    expect(stand).toContain('Testdorp FC: 6 punten aftrek.')
    expect(stand.indexOf('Testdorp FC: 6 punten aftrek.')).toBeGreaterThan(stand.indexOf('</table>'))
  })

  it('has the columns position, played and points in the full table, in the headers and in the row of sc Heerenveen', async () => {
    const stand = section(await render(), 'stand')
    const head = stand.slice(stand.indexOf('<thead>'), stand.indexOf('</thead>'))
    const ours = stand.slice(
      stand.indexOf('hf-standings-table-own'),
      stand.indexOf('</tr>', stand.indexOf('hf-standings-table-own')),
    )

    expect([...head.matchAll(/<span class="hf-visually-hidden">([^<]*)<\/span>/g)].map((match) => match[1])).toEqual([
      'positie',
      'gespeeld',
      'punten',
    ])
    // The bar is inside a cell, so the text of a cell is what is left without the tags.
    expect([...ours.matchAll(/<td[^>]*>(.*?)<\/td>/g)].map((match) => match[1]?.replaceAll(/<[^>]*>/g, ''))).toEqual([
      '2',
      '2',
      '6',
    ])
  })

  it('shows a bar next to the points of every club in the full table, hidden from a screen reader', async () => {
    const stand = section(await render(), 'stand')

    // The leader (sc Heerenveen, with 6 points) has the full bar, a club with 1 point a sixth.
    expect(stand.match(/class="hf-bar hf-chart-tone-plain" style="--hf-bar-share:[\d.]+"/g)).toHaveLength(3)
    expect(stand).toContain('style="--hf-bar-share:100"')
    expect(stand).toContain('style="--hf-bar-share:16.67"')
  })

  it('says in the fold of the credit that the editors entered some of the data, only while that is so', async () => {
    const sentence = 'Enkele gegevens heeft onze redactie zelf ingevuld of aangepast.'

    expect(await render()).not.toContain(sentence)

    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, edited: true })

    const html = await render()

    expect(html).toContain(sentence)
    expect(html.indexOf(sentence)).toBeGreaterThan(html.indexOf('<summary>Bronnen'))
    expect(html.indexOf(sentence)).toBeLessThan(html.indexOf('</details>', html.indexOf(sentence)))
    expect(html.lastIndexOf('<details', html.indexOf(sentence))).toBeGreaterThan(
      html.lastIndexOf('</details>', html.indexOf(sentence)),
    )
  })

  it('has one credit under the page, for the three pages, with the time of the last reading', async () => {
    const html = await render()

    expect(html.match(/class="hf-meta hf-sources-disclosure"/g)).toHaveLength(1)
    expect(html).toContain('<summary>Bronnen</summary>')
    expect(html).toContain('<details class="hf-meta hf-sources-disclosure"><summary>')
    expect(html).toContain('href="https://nl.wikipedia.org/wiki/Eredivisie_2026/27_(mannenvoetbal)"')
    expect(html).toContain('href="https://nl.wikipedia.org/wiki/KNVB_Beker_2026/27_(mannen)"')
    expect(html).toContain('<time dateTime="2026-10-23T12:05:00.000Z">23 oktober 2026 om 14:05</time>')
    expect(html.lastIndexOf('hf-sources-disclosure')).toBeGreaterThan(html.lastIndexOf('</table>'))
    // In the part after the table, which comes last in the source.
    expect(html.indexOf('id="stand"')).toBeLessThan(html.lastIndexOf('hf-sources-disclosure'))
  })

  it('puts the credit in a card without a border or background to see, and links to no history', async () => {
    const html = await render()

    expect(html).toMatch(/<div class="hf-card hf-card-transparent"><details class="hf-meta hf-sources-disclosure"/)
    expect(html).not.toContain('action=history')
    expect(html).not.toContain('geschiedenis')
  })

  it('has no link to another site except in the credit, and loads nothing from another domain', async () => {
    const html = await render()
    const outside = html.replace(/<details class="hf-meta hf-sources-disclosure".*?<\/details>/s, '')

    expect(outside).not.toMatch(/https?:\/\//u)
    expect(html).not.toMatch(/<(?:img|script|iframe|link)\b/u)
  })

  it('says in a sentence for visitors that there is nothing yet when the importer has not run', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      announcements: [],
      coaches: [],
      edited: false,
      groupStandings: [],
      matches: [],
      pages: [],
      season: '2026/27',
      standings: [],
    })

    const html = await render()

    expect(html).toContain('We hebben het programma nog niet gevonden. Kijk straks nog eens.')
    expect(html).toContain('We hebben nog geen uitslagen van dit seizoen.')
    expect(html).toContain('We hebben de stand nog niet gevonden. Kijk straks nog eens.')
    expect(html).not.toContain('Bronnen')
    expect(html.match(/<h1/g)).toHaveLength(1)
  })

  it('says the programme is empty when the season is over', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: matchData.matches.filter((match) => match.status === 'played'),
    })

    expect(await render()).toContain('Er staan dit seizoen geen wedstrijden meer op het programma.')
  })

  it('shows the error page in the HTML, and logs the reason, when the database can not be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getMatchData).mockRejectedValue(
      new Error('Failed query: select 1\nparams: geheim', { cause: new Error('connect ECONNREFUSED 127.0.0.1:3306') }),
    )

    const html = await render()

    expect(html.match(/<h1[^>]*>.*?<\/h1>/g)).toEqual(['<h1 class="hf-heading-1">Er ging iets mis</h1>'])
    expect(html).toContain('<a href="/wedstrijden">Probeer het opnieuw</a>')
    expect(error).toHaveBeenCalledWith(
      'Could not read the matches and the table for /wedstrijden: Failed query: select 1 (connect ECONNREFUSED 127.0.0.1:3306)',
    )
    expect(await generateMetadata()).toEqual({ robots: { index: false }, title: 'Er ging iets mis' })
  })

  it('has a title of its own, a description and the canonical link', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Wedstrijden')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/wedstrijden')
    expect(metadata.description).toMatch(/programma.*uitslagen.*stand/u)
  })
})

describe('the season picker on /wedstrijden', () => {
  beforeEach(() => {
    vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26'])
  })

  it('asks for the current season', async () => {
    await render()

    expect(getMatchData).toHaveBeenCalledExactlyOnceWith('2026/27')
  })

  it('has the picker in the toolbar under the heading, with the current season chosen and the earlier seasons after it', async () => {
    const html = await render()

    expect(html).toMatch(
      /<h1 class="hf-heading-1">Wedstrijden<\/h1><\/div><div class="hf-page-toolbar"[^>]*><form [^>]*aria-label="Seizoen kiezen"/,
    )
    expect(html).toContain(
      '<option value="2026-27" selected="">2026/27</option><option value="2025-26">2025/26</option>',
    )
    expect(html).toContain('action="/wedstrijden/kies"')
  })

  it('keeps the card for the programme and the images as they were', async () => {
    const html = await render()

    expect(html).toContain('id="programma"')
    expect(html).not.toContain('Seizoen 2026/27 ·')
  })

  it('has no picker when the current season is the only one, and keeps the heading', async () => {
    vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27'])

    const html = await render()

    expect(html).not.toContain('<select')
    expect(html).not.toContain('Seizoen kiezen')
    expect(html).toContain('<h1 class="hf-heading-1">Wedstrijden</h1>')
  })

  it('has the bar of the page and the picker agree: a link for every card the page has', async () => {
    const html = await render()
    const ids = [...html.matchAll(/<h2[^>]*\sid="([^"]+)"/g)].map(([, id]) => `#${id}`)

    expect(matchShortcutsOf(true, 0, ['Eredivisie', 'KNVB Beker']).map(({ href }) => href)).toEqual(ids)
  })
})

describe('the head coaches of the season', () => {
  const veldman = {
    endDate: null,
    endPrecision: null,
    interim: false,
    name: 'Robin Veldman',
    startDate: '2025-03-21',
    startPrecision: 'day',
    wikipediaPage: 'Robin Veldman',
  } as const
  const brugge = {
    endDate: '2026-12-20',
    endPrecision: 'day',
    interim: true,
    name: 'Henk Brugge',
    startDate: '2026-09-01',
    startPrecision: 'day',
    wikipediaPage: 'Henk Brugge',
  } as const
  const persie = {
    endDate: '2026-08-31',
    endPrecision: 'day',
    interim: false,
    name: 'Robin van Persie',
    startDate: '2024-01-01',
    startPrecision: 'year',
    wikipediaPage: null,
  } as const

  const withCoaches = (coaches: PublicStaff[]) => vi.mocked(getMatchData).mockResolvedValue({ ...matchData, coaches })

  /** The card of the coaches: from its heading to the end of the card. */
  async function coachesCard() {
    const html = await render()
    const card = section(html, 'hoofdtrainer')

    return { card: card.slice(0, card.indexOf('</section>')), html }
  }

  const textOf = (html: string) => html.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|')

  it('has no card for a season without a coach in the table', async () => {
    const { html } = await coachesCard()

    expect(html).not.toContain('Hoofdtrainer')
  })

  it('is a card named "Hoofdtrainer" for one coach, with one line that has the name and nothing else', async () => {
    withCoaches([veldman])

    const { card } = await coachesCard()

    expect(card).toContain('href="#hoofdtrainer">Hoofdtrainer')
    expect(card).toContain('<ul role="list">')
    expect(card.match(/<li>/g)).toHaveLength(1)
    expect(card).not.toContain('hele seizoen')
    expect(card).not.toContain('hf-short-line-when')
    expect(textOf(card)).toBe('|Hoofdtrainer|Robin| |Veldman|')
  })

  it('is named "Hoofdtrainers" for more, with "tot" and the day for each but the last, and "vanaf" for the last', async () => {
    withCoaches([persie, brugge, veldman])

    const { card } = await coachesCard()

    expect(card).toContain('href="#hoofdtrainer">Hoofdtrainers')
    expect(textOf(card)).toContain(
      '|Hoofdtrainers|tot 31 aug 2026|Robin| |van Persie|tot 20 dec 2026|Henk| |Brugge| |(interim)|vanaf 21 mrt 2025|Robin| |Veldman|',
    )
  })

  it('has the given name in the normal weight and the surname in the stronger one, like a player', async () => {
    withCoaches([persie, veldman])

    const { card } = await coachesCard()

    expect(card).toContain(
      '<span class="hf-player-name"><span class="hf-player-name-given">Robin</span> <span class="hf-player-name-surname">van Persie</span></span>',
    )
  })

  it('says "(interim)" in the quiet style behind the name, and has no link to Wikipedia', async () => {
    withCoaches([persie, brugge])

    const { card } = await coachesCard()

    expect(card).toContain('<span class="hf-short-line-aside">(interim)</span>')
    expect(card).not.toContain('<a href="https://nl.wikipedia.org')
    expect(card).not.toContain('wikipedia')
  })

  it('is a card with the strong blue surface in the part after the table, named by its heading, without a source of its own', async () => {
    withCoaches([veldman])

    const { card, html } = await coachesCard()

    expect(html).toContain('<section class="hf-card hf-card-strong" aria-labelledby="hoofdtrainer">')
    expect(html.indexOf('id="hoofdtrainer"')).toBeGreaterThan(html.indexOf('id="stand"'))
    expect(html).toContain('aria-label="De hoofdtrainer"')
    expect(html).not.toContain('uitslagen-geteld')
    expect(html.indexOf('id="hoofdtrainer"')).toBeLessThan(html.indexOf('hf-sources-disclosure'))
    expect(card).not.toContain('hf-sources-disclosure')
    expect(html.match(/<h[1-6][^>]*>.*?<\/h[1-6]>/g)).toHaveLength(6)
  })
})

describe('the switch of the card Stand, between the whole season and the latest five matches', () => {
  const stand = async (searchParams: Record<string, string | string[] | undefined> = {}) =>
    section(await render(searchParams), 'stand')

  beforeEach(() => {
    vi.mocked(getLeagueResults).mockResolvedValue(leagueResultsData)
  })

  it('asks for the results of the season of the page, and of no other', async () => {
    await render()

    expect(getLeagueResults).toHaveBeenCalledExactlyOnceWith('2026/27')
  })

  it('puts the switch straight under the heading, as links that end on the card, with the whole season as the current one', async () => {
    const card = await stand()

    expect(card).toContain('aria-label="Welke stand"')
    expect(card).toContain('<a aria-current="page" href="/wedstrijden#stand"><span')
    expect(card).toContain('<a href="/wedstrijden?stand=laatste-5#stand"><span')
    expect(card).toContain('Hele seizoen')
    expect(card).toContain('Laatste 5')
    expect(card.indexOf('Welke stand')).toBeLessThan(card.indexOf('<table'))
    expect(card).toContain('<caption class="hf-visually-hidden">Stand op 18 oktober 2026</caption>')
  })

  it('shows the table over the latest five matches for ?stand=laatste-5, with its own caption and the current choice', async () => {
    const card = await stand({ stand: 'laatste-5' })

    // The day of the last result in our data, not the 18th of October the table holds for.
    expect(card).toContain(
      '<caption class="hf-visually-hidden">Stand over de laatste vijf wedstrijden op 11 oktober 2026</caption>',
    )
    expect(card).toContain('<a aria-current="page" href="/wedstrijden?stand=laatste-5#stand"><span')
    // Heerenveen has 3 + 3 + 1 points in three matches, the other two one point in two matches.
    const rows = [...card.matchAll(/<tr[^>]*><td class="hf-numeric hf-rank">(\d+)<\/td><th scope="row">([^<]+)/g)]

    expect(rows.map(([, place, club]) => [place, club])).toEqual([
      ['1', 'sc Heerenveen'],
      ['2', 'Demo Boys'],
      ['3', 'Testdorp FC'],
    ])
    expect(card).toContain('class="hf-highlight hf-standings-table-own"')
    expect(card).not.toContain('<a href="/wedstrijden/seizoen')
  })

  it('shows the whole season for a value that is not known, an empty one and one given twice', async () => {
    for (const value of ['laatste-vijf', 'Laatste-5', '', ['laatste-5', 'laatste-5']]) {
      const card = await stand({ stand: value })

      expect(card).toContain('<caption class="hf-visually-hidden">Stand op 18 oktober 2026</caption>')
      expect(card).toContain('<a aria-current="page" href="/wedstrijden#stand"><span')
    }
  })

  it('has no switch when the results of the clubs are not there, and ignores the choice then', async () => {
    vi.mocked(getLeagueResults).mockResolvedValue([])

    for (const searchParams of [{}, { stand: 'laatste-5' }]) {
      const card = await stand(searchParams)

      expect(card).not.toContain('Welke stand')
      expect(card).toContain('<caption class="hf-visually-hidden">Stand op 18 oktober 2026</caption>')
    }
  })

  it('has the switch when a club has one result fewer than the table says it played', async () => {
    // Testdorp FC and Demo Boys played 2 and have 1 result: the results are a round behind.
    vi.mocked(getLeagueResults).mockResolvedValue(leagueResultsData.slice(0, 2))
    const card = await stand({ stand: 'laatste-5' })

    expect(card).toContain('Welke stand')
    expect(card).toContain('Stand over de laatste vijf wedstrijden op')
  })

  it('has no switch when a club has two results fewer than the table says it played', async () => {
    vi.mocked(getLeagueResults).mockResolvedValue(leagueResultsData.slice(0, 1))

    expect(await stand({ stand: 'laatste-5' })).not.toContain('Welke stand')
  })

  it('has no switch when a club has more results than the table says it played', async () => {
    vi.mocked(getLeagueResults).mockResolvedValue([
      ...leagueResultsData,
      { awayClub: 'Demo Boys', awayGoals: 0, homeClub: 'Testdorp FC', homeGoals: 0, playedOn: '2026-10-18', round: 10 },
    ])

    expect(await stand({ stand: 'laatste-5' })).not.toContain('Welke stand')
  })

  it('has no switch, and no error, when the results can not be read', async () => {
    vi.mocked(getLeagueResults).mockRejectedValue(new Error('no database'))
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const card = await stand({ stand: 'laatste-5' })

    expect(card).not.toContain('Welke stand')
    expect(card).toContain('<table')
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('no database'))
  })

  it('has no table and no switch when the season has no table yet', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, standings: [] })
    const card = await stand({ stand: 'laatste-5' })

    expect(card).not.toContain('Welke stand')
    expect(card).not.toContain('<table')
  })

  it('keeps the line that the data is behind under the table of the latest five matches', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: [
        ...matchData.matches,
        {
          ...matchData.matches[0]!,
          goalsAgainst: null,
          goalsFor: null,
          kickoffAt: new Date('2026-10-22T18:45:00Z'),
          matchDate: '2026-10-22',
          round: 'Speelronde 6',
          status: 'scheduled',
        },
      ],
    })
    const card = await stand({ stand: 'laatste-5' })

    expect(card).toContain('Gegevens nog niet bijgewerkt')
  })

  it('does not put the choice in the season picker, which sends visitors to another season', async () => {
    vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26'])
    const html = await render({ stand: 'laatste-5' })

    expect(html).toContain('action="/wedstrijden/kies"')
    expect(html).not.toContain('name="stand"')
  })
})

describe('the card Opvallende uitslagen of the current season', () => {
  // The table of now: Demo Boys first, us second, Testdorp FC third. We beat both at home, and
  // the matches away are still to play.
  beforeEach(() => {
    vi.mocked(getAllMatches).mockResolvedValue(
      allMatchesOf('2026/27', [
        ['Demo Boys', true, [3, 1]],
        ['Testdorp FC', true, [2, 0]],
        ['Demo Boys', false, null],
        ['Testdorp FC', false, null],
      ]),
    )
    vi.mocked(getLeagueResults).mockResolvedValue(leagueResultsData)
  })

  const clubsOf = (card: string) =>
    [...card.matchAll(/<th class="hf-standout-results-club" role="rowheader" scope="row">([^<]+)/g)].map(
      ([, club]) => club,
    )

  it('stands right after Stand, with the matches still to play as a dash', async () => {
    const html = await render()
    const card = section(html, 'opvallende-uitslagen')

    expect(html.indexOf('id="opvallende-uitslagen"')).toBeGreaterThan(html.indexOf('id="stand"'))
    expect(html).toContain('aria-label="De opvallende uitslagen"')
    expect(card).toContain('op volgorde van de stand van nu</caption>')
    expect(card.replaceAll(/<[^>]+>/g, '')).toContain(
      '! opvallend: winst 5+ plekken hoger, verlies 5+ lager, gelijk bij 8+ verschil',
    )
    expect(card).toContain('<span class="hf-visually-hidden">nog te spelen</span>')
    expect(clubsOf(card)).toEqual(['Demo Boys', 'sc Heerenveen', 'Testdorp FC'])
  })

  it('keeps the order of the whole season when the table shows the latest five matches', async () => {
    const html = await render({ stand: 'laatste-5' })

    // The table puts us first over the latest five matches; the card keeps the standing of now.
    expect(clubsOf(section(html, 'opvallende-uitslagen'))).toEqual(['Demo Boys', 'sc Heerenveen', 'Testdorp FC'])
  })
})

describe('/wedstrijden without the card Verloop op de ranglijst', () => {
  // The card is on the theme page Seizoen (#1816), also when the results are of all clubs.
  beforeEach(() => {
    vi.mocked(getLeagueResults).mockResolvedValue([...leagueRoundOf(1, 2), ...leagueRoundOf(2, 0)])
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      coaches: [
        {
          endDate: null,
          endPrecision: null,
          interim: false,
          name: 'Robin Veldman',
          startDate: '2025-03-21',
          startPrecision: 'day',
          wikipediaPage: null,
        },
      ],
    })
  })

  it('has no card of our place per round, and not the old card of every season', async () => {
    const html = await render()

    expect(html).not.toContain('id="verloop-op-de-ranglijst"')
    expect(html).not.toContain('onze-plek-door-de-jaren')
  })

  it('keeps the card Hoofdtrainer in a season whose results are of all clubs', async () => {
    const html = await render()

    expect(html.indexOf('id="hoofdtrainer"')).toBeGreaterThan(html.indexOf('id="stand"'))
    expect(html).toContain('aria-label="De hoofdtrainer"')
  })

  it('logs and keeps the table, without the switch, when the results can not be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})

    vi.mocked(getLeagueResults).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).toContain('id="stand"')
    expect(html).not.toContain('Welke stand')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('Could not read the league results'))
  })
})

describe('the cards of the current season', () => {
  // The newest match of matchData that has begun is SV Proefdorp (20 October 2026).
  const card = (html: string) => section(html, 'uitslagen-knvb-beker').split('</section>')[0] ?? ''
  const key = 'KNVB Beker|Tweede ronde'

  it('has no card Laatste wedstrijd: the newest match is in Uitslagen only', async () => {
    const html = await render()

    expect(html).not.toContain('laatste-wedstrijd')
    expect(html).not.toContain('Laatste wedstrijd')
    expect(card(html)).toContain('SV Proefdorp')
    expect(html.match(/SV Proefdorp/g)).toHaveLength(1)
  })

  it('has Programma and the table in the first column, and the results and the rest in the second', async () => {
    const html = await render()
    const columns = html.split('class="hf-page-flow-item ').slice(1)

    expect(columns.map((column) => column.slice(0, column.indexOf('"')))).toEqual([
      'hf-page-flow-start',
      'hf-page-flow-end',
      'hf-page-flow-start',
      'hf-page-flow-end',
    ])
    expect(columns[0]).toContain('id="programma"')
    expect(columns[1]).toContain('id="uitslagen"')
    expect(columns[1]).toContain('id="uitslagen-knvb-beker"')
    expect(columns[2]).toContain('id="stand"')
    expect(columns[3]).toContain('hf-sources-disclosure')
  })

  it('has a match with a result as a line that a screen reader hears as "tegen"', async () => {
    expect(card(await render())).toMatch(/\d+ tegen \d+/)
  })

  it('makes the line of the match the link to its page, named verslag', async () => {
    vi.mocked(getReportAddresses).mockResolvedValue(new Map([[key, '/wedstrijden/2026-27/2026-10-20-sv-proefdorp']]))

    expect(card(await render())).toContain(', verslag</span></a>')
  })

  it('links a match that has not begun to its Voorbeschouwing, in the programme', async () => {
    const programmeKey = 'Eredivisie|Speelronde 10'
    const address = '/wedstrijden/2026-27/2026-10-28-proefstad-sv'

    vi.mocked(getPreviewAddresses).mockResolvedValue(new Map([[programmeKey, address]]))

    const programme = section(await render(), 'programma')

    expect(programme).toContain(`href="${address}"`)
    expect(programme).toContain(
      '<span>Proefstad SV</span><span class="hf-visually-hidden">, voorbeschouwing</span></a>',
    )
    expect(programme).not.toContain('Het verslag')
  })

  it('leaves the link to a report as it is when a match has both a report and a Voorbeschouwing', async () => {
    const programmeKey = 'Eredivisie|Speelronde 10'

    vi.mocked(getPreviewAddresses).mockResolvedValue(new Map([[programmeKey, '/voorbeschouwing']]))
    vi.mocked(getReportAddresses).mockResolvedValue(new Map([[programmeKey, '/verslag']]))

    const programme = section(await render(), 'programma')

    expect(programme).toContain('href="/verslag"')
    expect(programme).not.toContain('voorbeschouwing')
  })

  it('names the link of a match that is live "live verslag", without a result', async () => {
    vi.mocked(getReportAddresses).mockResolvedValue(new Map([[key, '/wedstrijden/2026-27/2026-10-20-sv-proefdorp']]))
    vi.mocked(getLiveReports).mockResolvedValue(new Set([key]))
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: matchData.matches.map((match) =>
        match.opponent === 'SV Proefdorp'
          ? {
              ...match,
              goalsAgainst: null,
              goalsFor: null,
              kickoffAt: new Date('2026-10-23T12:30:00Z'),
              status: 'scheduled',
            }
          : match,
      ),
    })

    const last = card(await render())

    expect(last).toContain(', live verslag</span></a>')
    expect(last).not.toMatch(/\d+ tegen \d+/)
  })

  it('has the one card Uitslagen above the table when no match has begun', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: [] })

    const html = await render()

    expect(html.indexOf('id="programma"')).toBeLessThan(html.indexOf('id="uitslagen"'))
    expect(html.indexOf('id="uitslagen"')).toBeLessThan(html.indexOf('id="stand"'))
    expect(html).toContain('We hebben nog geen uitslagen van dit seizoen.')
  })
})

describe('the links to the open games', () => {
  const match = (opponent: string, round: string) =>
    ({
      competition: 'Eredivisie' as const,
      home: true,
      opponent,
      round,
      season: '2026/27',
    }) as OpenMatch
  const closesAt = new Date('2026-10-31T19:00:00Z')

  beforeEach(() => {
    vi.mocked(loadOpenGames).mockResolvedValue([
      { closesAt, game: 'prognose', match: match('Proefstad SV', 'Speelronde 10') },
      { closesAt, game: 'uitblinker', match: match('Voorbeeld United', 'Speelronde 9') },
      { closesAt, game: 'fjouwer', match: match('Proefstad SV', 'Speelronde 10') },
    ])
  })

  it('puts the links under the next match in Programma, the Foarsizzing first, and under the last result', async () => {
    const html = await render()

    expect(section(html, 'programma')).toContain('href="/fans/foarsizzing"')
    expect(section(html, 'programma')).not.toContain('href="/fans/utblinker"')
    expect(resultCards(html)).toContain('href="/fans/utblinker"')
    expect(resultCards(html)).not.toContain('href="/fans/foarsizzing"')
    // Under the line of the next match, and above the one after it.
    expect(html.slice(html.indexOf('Proefstad SV'), html.indexOf('Nepstad Rangers'))).toContain(
      'Wat denk je dat het wordt?',
    )
    expect(html.indexOf('Wat denk je dat het wordt?')).toBeLessThan(html.indexOf('Welke fjouwer stel jij'))
    expect(html).not.toContain('hf-open-game-card')
  })

  it('keeps the links outside the link to the page of the match', async () => {
    vi.mocked(getPreviewAddresses).mockResolvedValue(
      new Map([['Eredivisie|Speelronde 10', '/wedstrijden/2026-27/voorbeschouwing']]),
    )

    const html = await render()

    expect(html).toMatch(
      /<a class="hf-match-link" href="\/wedstrijden\/2026-27\/voorbeschouwing">(?:(?!<\/a>).)*<\/a>/u,
    )
    expect(html).toContain('</p></div><ul class="hf-game-links" role="list"><li><a href="/fans/foarsizzing">')
  })

  it('asks for the games that are about a match, and shows nothing without one', async () => {
    vi.mocked(loadOpenGames).mockResolvedValue([])

    expect(await render()).not.toContain('hf-game-links')
    expect(loadOpenGames).toHaveBeenCalledWith(now, ['prognose', 'uitblinker', 'fjouwer'])
  })

  it('has no links and reads no game for another season', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, season: '2025/26' })
    vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26'])

    const html = renderToStaticMarkup(await MatchesView({ searchParams: Promise.resolve({}), season: '2025/26' }))

    expect(html).not.toContain('hf-game-links')
    expect(loadOpenGames).not.toHaveBeenCalled()
  })
})
