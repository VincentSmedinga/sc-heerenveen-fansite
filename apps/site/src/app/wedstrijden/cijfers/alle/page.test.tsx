import type { SearchableMatch } from '@fansite/db/match-search'
import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllMatch, FinalPlace } from '#src/matches'

import { getSearchWorld } from '#src/match-search-data'
import { getAllMatches, getCoachResultData, getEditedMatches, getFinalPlaces, getMatchSeasons } from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { allSeasonsStatisticsShortcuts } from '#src/statisticsShortcuts'
import { coachResultData, matchData } from '#src/test-matches'
import { withoutIcons } from '#src/without-icons'

import AllSeasonsStatisticsPage, { generateMetadata } from './page'

// Only the queries are replaced: the counting is the real one.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getCoachResultData: vi.fn(),
  getEditedMatches: vi.fn(),
  getFinalPlaces: vi.fn(),
  getMatchSeasons: vi.fn(),
}))
vi.mock('#src/match-search-data', () => ({ getSearchWorld: vi.fn() }))
vi.mock('#src/opponents', () => ({ getSourcePages: vi.fn() }))

const finalPlaces: FinalPlace[] = [
  {
    now: false,
    row: { competition: 'Eredivisie', goalDifference: 3, played: 34, points: 50, pointsDeducted: 0, position: 6 },
    season: '2025/26',
  },
  {
    now: true,
    row: { competition: 'Eredivisie', goalDifference: 9, played: 34, points: 20, pointsDeducted: 0, position: 2 },
    season: '2026/27',
  },
]

// The made-up matches of the current season, and one of an older season with a number of
// visitors that no match of this season reaches.
const older: AllMatch = {
  ...(matchData.matches[0] as PublicMatch),
  attendance: 30_000,
  goalsAgainst: 0,
  goalsFor: 5,
  home: false,
  matchDate: '2001-09-01',
  opponent: 'Ouwe Bekende',
  opponentCountry: null,
  season: '2001/02',
}
const matches: AllMatch[] = [
  older,
  ...matchData.matches.map((match) => ({ ...match, opponentCountry: null, season: '2026/27' })),
]

const now = new Date('2026-10-23T13:40:00Z')

async function render(searchParams: Record<string, string | string[] | undefined> = {}) {
  return withoutIcons(
    renderToStaticMarkup(await AllSeasonsStatisticsPage({ searchParams: Promise.resolve(searchParams) })),
  )
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllMatches).mockResolvedValue(matches)
  vi.mocked(getCoachResultData).mockResolvedValue(coachResultData)
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getFinalPlaces).mockResolvedValue(finalPlaces)
  vi.mocked(getSearchWorld).mockResolvedValue({ clubs: [], matches: [], seasons: [] } as never)
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2001/02'])
  vi.mocked(getSourcePages).mockResolvedValue([
    { kind: 'results', language: 'nl', readAt: new Date('2026-10-23T10:00:00Z'), season: '2026/27', title: 'x' },
  ] as never)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /wedstrijden/cijfers/alle', () => {
  it('has one h1, four h2 headings for the groups and the h3 headings of the cards, in the order of the source', async () => {
    const html = await render()
    const headings = [...html.matchAll(/<h([1-6])[^>]*?(?: id="([^"]+)")?>/g)].map(
      ([, level, id]) => `${level} ${id ?? ''}`,
    )

    expect(headings).toEqual([
      '1 ',
      '2 seizoenen',
      '3 seizoen-voor-seizoen',
      '3 per-competitie',
      '3 resultaten-per-hoofdtrainer',
      '2 uitslagen',
      '3 thuis-en-uit',
      '3 uitslagen-geteld',
      '3 records',
      '2 doelpunten',
      '3 doelpunten-per-kwartier',
      '3 de-nul-gehouden',
      '3 strafschoppen',
      '2 rondom-de-wedstrijd',
      '3 toeschouwers',
    ])
  })

  it('has a heading for every link of the bar, with the id the link goes to, in the same order', async () => {
    const html = await render()
    const ids = [...html.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => `#${id}`)

    expect(allSeasonsStatisticsShortcuts.map((item) => item.href)).toEqual(ids)
  })

  it('has "Alle seizoenen" first in the season picker, marked as the choice', async () => {
    const html = await render()
    const options = [...html.matchAll(/<option[^>]*value="([^"]*)"[^>]*>([^<]*)<\/option>/g)].map(
      ([, value, label]) => [value, label],
    )

    expect(options.slice(0, 2)).toEqual([
      ['alle', 'Alle seizoenen'],
      ['2026-27', '2026/27'],
    ])
    expect(html).toMatch(/<option[^>]*selected[^>]*value="alle"|<option[^>]*value="alle"[^>]*selected/)
  })

  it('counts every match of every season in the key figures, since the first season', async () => {
    const html = await render()
    const row = html.match(/<ul aria-label="Kerngetallen".*?<\/ul>/s)?.[0] ?? ''
    const items = [...row.matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(([, item]) => item?.replaceAll(/<[^>]*>/g, ''))

    expect(items).toEqual([
      '5 wedstrijden, gespeeld in alle competities sinds 2001/02',
      '4–1–0 gewonnen, gelijk, verloren, in alle competities sinds 2001/02',
      '13–3 doelpunten, voor en tegen in alle competities sinds 2001/02',
    ])
  })

  it('has the cards of all seasons and none of the cards of one season', async () => {
    const html = await render()

    for (const id of ['verloop-van-het-seizoen', 'hoe-de-wedstrijden-verlopen', 'reeksen', 'uitersten']) {
      expect(html).not.toContain(`id="${id}"`)
    }
  })

  it('puts the records of all seasons in the card Records, with the biggest win of an older season and its year', async () => {
    const html = await render()
    const records = html.slice(html.indexOf('id="records"'), html.indexOf('id="doelpunten"'))

    expect(records).toContain('Grootste overwinning')
    expect(records).toContain('Ouwe Bekende')
    expect(records).toContain('1 sep 2001')
    expect(records).toContain('Langste reeks zonder nederlaag')
    expect(records).toContain('Langste reeks zonder zege')
    expect(records).not.toContain(' kennen we ')
    // One description list, also for the lines with text, and no list of items.
    expect(records.match(/<dl /g)).toHaveLength(1)
    expect(records).toContain('<dt class="hf-meta">Langste reeks zonder nederlaag</dt><dd><p>')
    expect(records).toContain('<dt class="hf-meta">Grootste overwinning</dt><dd><div class="hf-match"')
  })

  it('has no link to the search under Thuis en uit and Records, and one under De nul gehouden', async () => {
    vi.mocked(getSearchWorld).mockResolvedValue({ clubs: [], matches, seasons: [] } as never)

    const html = await render()
    const cardOf = (id: string) => {
      const from = html.indexOf(`id="${id}"`)

      return html.slice(from, html.indexOf('</section>', from))
    }

    expect(cardOf('thuis-en-uit')).not.toContain('/wedstrijden/zoeken')
    expect(cardOf('records')).not.toContain('/wedstrijden/zoeken')
    expect(cardOf('de-nul-gehouden')).toMatch(/href="\/wedstrijden\/zoeken\?zij=0"[^>]*>(<[^>]+>)*Alle \d+ wedstrijden/)
  })

  it('says of how many matches it misses the visitors, and counts a match without an audience as known', async () => {
    const played = matches.filter((match) => match.status === 'played')
    const withCrowds = (crowds: (null | number)[]) =>
      vi
        .mocked(getAllMatches)
        .mockResolvedValue(
          played.map((match, index) => ({ ...match, attendance: crowds[index] === undefined ? 100 : crowds[index] })),
        )
    const card = async () => {
      const html = await render()
      const from = html.indexOf('id="toeschouwers"')

      return html.slice(from, html.indexOf('</section>', from))
    }

    withCrowds([30_000, 0, null])

    expect(await card()).toContain(`Van 1 van de ${played.length} wedstrijden kennen we het aantal toeschouwers niet.`)

    withCrowds([30_000, 0])

    expect(await card()).not.toContain('kennen we')
  })

  it('has the most visitors of any season in the card Toeschouwers, and no chart', async () => {
    const html = await render()
    const card = html.slice(html.indexOf('id="toeschouwers"'))

    // One paragraph, in which each sentence ends with a full stop and each number is bold.
    expect(card).toContain(
      '<p>Het meest ooit: <strong>30.000</strong>, bij Ouwe Bekende op 1 september 2001. Het meest thuis: <strong>24.500</strong>, tegen Oud Resultaat op 20 september 2026. Gemiddeld <strong>24.500</strong> toeschouwers per thuiswedstrijd, over 1 wedstrijd.</p>',
    )
    expect(card).not.toContain('hf-bar-chart')
    expect(card.slice(0, card.indexOf('</section>'))).not.toContain('schatting')
  })

  it('says "Sinds 2001/02" under the image of each card', async () => {
    const html = await render()

    expect(html.match(/data-hf-card-share/g)?.length).toBeGreaterThan(0)
    expect(html).not.toContain('Seizoen 2001/02')
  })

  it('follows the choice of competition, and keeps it in the address of the switch', async () => {
    vi.mocked(getAllMatches).mockResolvedValue(matches.map((match) => ({ ...match, competition: 'Eredivisie' })))

    const html = await render({ competitie: 'eredivisie' })

    expect(html).toContain('in de Eredivisie sinds 2001/02')
  })

  it('credits Wikipedia', async () => {
    expect(await render()).toContain('Wikipedia')
  })

  it('has a row with a link for every season in the card Seizoen voor seizoen, with the place of the seasons we know', async () => {
    const html = await render()
    const card = html.slice(html.indexOf('id="seizoen-voor-seizoen"'), html.indexOf('id="per-competitie"'))

    expect([...card.matchAll(/<th scope="row"><a href="([^"]+)"/g)].map(([, href]) => href)).toEqual([
      '/wedstrijden',
      '/wedstrijden/2025-26',
      '/wedstrijden/2001-02',
    ])
    expect(card).toContain('<span class="hf-data-table-whole">2026/27</span> (nu)')
    expect(card).not.toContain('We kennen de plek')
  })

  it('has the card Per competitie with a row for each competition that has a match, linked to the search', async () => {
    const html = await render()
    const card = html.slice(html.indexOf('id="per-competitie"'), html.indexOf('id="resultaten-per-hoofdtrainer"'))

    expect([...card.matchAll(/<th scope="row"><a href="([^"]+)"/g)].map(([, href]) => href)).toEqual([
      '/wedstrijden/zoeken?competitie=eredivisie',
      '/wedstrijden/zoeken?competitie=knvb-beker',
    ])
  })

  it('has the card Europa per land after Per competitie, only with a European match, and follows the choice', async () => {
    expect(await render()).not.toContain('id="europa-per-land"')

    const european: AllMatch[] = [
      ...matches,
      { ...older, competition: 'UEFA Cup', goalsAgainst: 0, goalsFor: 2, opponentCountry: 'DE' },
      { ...older, competition: 'UEFA Cup', goalsAgainst: 1, goalsFor: 1, opponentCountry: null },
    ]

    vi.mocked(getAllMatches).mockResolvedValue(european)

    const html = await render()
    const card = html.slice(html.indexOf('id="europa-per-land"'), html.indexOf('id="resultaten-per-hoofdtrainer"'))

    expect(html.indexOf('id="per-competitie"')).toBeLessThan(html.indexOf('id="europa-per-land"'))
    expect(card).toContain('Duitsland')
    expect(card).toContain('Land onbekend')
    expect(await render({ competitie: 'beker' })).not.toContain('id="europa-per-land"')
  })

  it('counts the league alone for what we miss of a season, also next to the figures of every competition', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([
      ...matches,
      { ...older, competition: 'Eredivisie', season: '2025/26' },
      { ...older, competition: 'KNVB Beker', season: '2025/26' },
    ])

    expect(await render()).toContain('Van 33 van de 34 competitiewedstrijden van 2025/26 kennen we de uitslag niet.')
  })

  it('shows the card Seizoen voor seizoen without a place when the places can not be read', async () => {
    vi.mocked(getFinalPlaces).mockRejectedValue(new Error('no database'))
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const html = await render()

    expect(html).toContain('id="seizoen-voor-seizoen"')
    expect(html).toContain('De plek kennen we nog niet.')
    expect(html).not.toContain('id="onze-plek-door-de-jaren"')
    expect(html).toContain('id="resultaten-per-hoofdtrainer"')
  })

  it('shows the error page when the matches can not be read, and logs why', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})

    vi.mocked(getAllMatches).mockRejectedValue(new Error('no database'))

    const html = await render()

    expect(html).not.toContain('id="uitslagen"')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('/wedstrijden/cijfers/alle'))
  })

  it('is the page "niet gevonden" for a choice of competition it does not know, and for two', async () => {
    await expect(render({ competitie: 'onzin' })).rejects.toThrow()
    await expect(render({ competitie: ['eredivisie', 'beker'] })).rejects.toThrow()
  })
})

describe('the metadata of /wedstrijden/cijfers/alle', () => {
  it('has a title and a description of its own, and the address as its canonical one', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Cijfers sinds 1990/91')
    expect(metadata.description).toContain('sinds 1990/91')
    expect(metadata.alternates?.canonical).toMatch(/\/wedstrijden\/cijfers\/alle$/)
  })

  it('is kept out of search engines when the data can not be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(getAllMatches).mockRejectedValue(new Error('no database'))

    expect((await generateMetadata()).robots).toEqual({ index: false })
  })
})

describe('the card Scheidsrechters', () => {
  const referee = (name: null | string, count: number): AllMatch[] =>
    Array.from({ length: count }, () => ({ ...older, referee: name }))

  it('is not on the page when we know no referee', async () => {
    expect(await render()).not.toContain('Scheidsrechters')
  })

  it('is the last card of Rondom de wedstrijd, with the top 5 and the total', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([
      ...matches,
      ...[10, 9, 8, 7, 6, 5, 4].flatMap((count, index) => referee(`Scheids Naam${index}`, count)),
    ])

    const html = await render()
    const headings = [...html.matchAll(/<h([1-6])[^>]*?(?: id="([^"]+)")?>/g)].map(([, level, id]) => `${level} ${id}`)

    expect(headings.slice(-2)).toEqual(['3 toeschouwers', '3 scheidsrechters'])
    expect(html).toContain('>Scheids Naam4<')
    expect(html).not.toContain('>Scheids Naam5<')
    // The last one has 4 matches, one short of the minimum.
    expect(html).not.toContain('>Scheids Naam6<')
    expect(html).toContain('De top 5 op punten per wedstrijd van de 6 scheidsrechters met minstens 5 wedstrijden.')
  })
})

describe('the card Op deze dag', () => {
  // A match of 23 October in an earlier year, the date of `now` in Amsterdam.
  const played = {
    clubName: 'Testdorp FC',
    clubSlug: 'testdorp-fc',
    competition: 'Eredivisie',
    goalsAgainst: 1,
    goalsFor: 3,
    home: true,
    id: 1,
    matchDate: '2009-10-23',
    opponent: 'Testdorp FC',
    season: '2009/10',
    status: 'played',
  } as SearchableMatch

  it('is not on the page on a day without matches', async () => {
    expect(await render()).not.toContain('Op deze dag')
  })

  it('is the last card of Rondom de wedstrijd, the same card as on the search page', async () => {
    vi.mocked(getSearchWorld).mockResolvedValue({ clubs: [], matches: [played], seasons: [] } as never)

    const html = await render()
    const headings = [...html.matchAll(/<h([1-6])[^>]*?(?: id="([^"]+)")?>/g)].map(([, level, id]) => `${level} ${id}`)

    expect(headings.at(-1)).toMatch(/^3 /)
    expect(html).toContain('Op deze dag: 23 oktober')
    expect(html).toContain('sc Heerenveen – Testdorp FC')
    expect(html).toMatch(/href="\/wedstrijden\/zoeken\?maand=10"[^>]*>(<[^>]+>)*De wedstrijd in oktober/)
    expect(html.indexOf('Op deze dag')).toBeGreaterThan(html.indexOf('Toeschouwers'))
  })

  it('ignores the choice of competition', async () => {
    vi.mocked(getSearchWorld).mockResolvedValue({ clubs: [], matches: [played], seasons: [] } as never)

    expect(await render({ competitie: 'beker' })).toContain('Op deze dag: 23 oktober')
  })

  it('leaves the card out, and logs why, when the matches can not be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getSearchWorld).mockRejectedValue(new Error('down'))

    expect(await render()).not.toContain('Op deze dag')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('this day'))
  })
})
