import type { PublicStandingsRow } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllMatch } from '#src/matches'

import { getSearchWorld } from '#src/match-search-data'
import {
  getAllMatches,
  getCoachResultData,
  getEditedMatches,
  getFinalPlaces,
  getMatchData,
  getMatchSeasons,
  getPlacePerRound,
  getSeasonFormations,
} from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { coachResultData, matchData } from '#src/test-matches'
import { themeMatches } from '#src/test-theme-matches'
import { withoutIcons } from '#src/without-icons'

import HistoryRoute from './historie/page'
import SeasonResultsRoute from './resultaten/[seizoen]/page'
import AllResultsRoute from './resultaten/alle/page'
import SeasonAroundRoute from './rondom/[seizoen]/page'
import AllAroundRoute from './rondom/alle/page'
import SeasonThemeRoute from './seizoen/[seizoen]/page'

/**
 * How the cards of Wedstrijden count the points (#1833): a card about one season until 1994/95
 * gives two for a win, as the table of that season does, and a card about a later season three.
 * A card over more seasons gives three for a win everywhere, and says so when it counts a
 * season that gave two.
 */

// Only the queries are replaced: the pages and their counting are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getCoachResultData: vi.fn(),
  getEditedMatches: vi.fn(),
  getFinalPlaces: vi.fn(),
  getMatchData: vi.fn(),
  getMatchSeasons: vi.fn(),
  getPlacePerRound: vi.fn(),
  getSeasonFormations: vi.fn(),
}))
vi.mock('#src/alltime-eredivisie-data', () => ({
  getAllTimeEredivisie: vi.fn().mockResolvedValue({ clubs: [], pages: [], seasons: [] }),
}))
vi.mock('#src/match-search-data', () => ({ getSearchWorld: vi.fn() }))
vi.mock('#src/opponents', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getSourcePages: vi.fn(),
}))

// A home win and an away draw in the Eredivisie and a defeat in the cup, with a referee. Jan
// Voorbeeld whistled the win and the defeat, Karin Proefstad the draw.
const matchesOf = (season: string): AllMatch[] => themeMatches.map((match) => ({ ...match, season }))

// Our row of the table of a season of which we know every league match.
const rowOf = (points: number): PublicStandingsRow => ({
  ...matchData.standings[0]!,
  club: 'sc Heerenveen',
  competition: 'Eredivisie',
  drawn: 1,
  lost: 0,
  played: 2,
  points,
  pointsDeducted: 0,
  position: 13,
  won: 1,
})

const seasonData = (season: string, points: number) => ({
  ...matchData,
  matches: matchesOf(season),
  season,
  standings: [rowOf(points)],
})

/** Serves a season of these pages; the season before has no match to hold it against. */
const serve = (data: ReturnType<typeof seasonData>) =>
  vi
    .mocked(getMatchData)
    .mockImplementation(async (season) =>
      season === data.season ? data : { ...matchData, matches: [], season: season ?? '', standings: [] },
    )

const slugOf = (season: string) => season.replace('/', '-')

const markup = async (page: ReturnType<typeof AllResultsRoute>) => withoutIcons(renderToStaticMarkup(await page))

const searchParams = (competitie?: string) => ({
  searchParams: Promise.resolve(competitie === undefined ? {} : { competitie }),
})

const seasonPage = {
  around: (season: string) =>
    markup(SeasonAroundRoute({ params: Promise.resolve({ seizoen: slugOf(season) }), ...searchParams() })),
  results: (season: string, competitie?: string) =>
    markup(SeasonResultsRoute({ params: Promise.resolve({ seizoen: slugOf(season) }), ...searchParams(competitie) })),
  season: (season: string) => markup(SeasonThemeRoute({ params: Promise.resolve({ seizoen: slugOf(season) }) })),
}

/** The text of the card of a heading, without tags: from its id to the end of its section. */
const cardOf = (html: string, id: string) => {
  const from = html.indexOf(`id="${id}"`)

  expect(from, id).toBeGreaterThan(-1)

  return html.slice(from, html.indexOf('</section>', from))
}

const textOf = (html: string) =>
  html
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .replaceAll(/ ([,.)])/g, '$1')

/** The cells of the rows of a card as text, the row header first. */
const rowsOf = (card: string) =>
  [...card.matchAll(/<th scope="row"[^>]*>(.*?)<\/th>(.*?)<\/tr>/g)].map(([, header, cells]) => [
    header!.replaceAll(/<[^>]*>/g, ''),
    ...[...cells!.matchAll(/<td[^>]*>(.*?)<\/td>/g)].map(([, cell]) => cell!.replaceAll(/<[^>]*>/g, '')),
  ])

const keyFiguresOf = (html: string) =>
  [...(html.match(/<ul aria-label="Kerngetallen".*?<\/ul>/s)?.[0] ?? '').matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(
    ([, item]) => item?.replaceAll(/<[^>]*>/g, ''),
  )

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-23T13:40:00Z'))
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllMatches).mockResolvedValue([])
  vi.mocked(getCoachResultData).mockResolvedValue({ coaches: [], matchDays: [] })
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getFinalPlaces).mockResolvedValue([])
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '1995/96', '1994/95', '1993/94'])
  vi.mocked(getPlacePerRound).mockResolvedValue(undefined)
  vi.mocked(getSearchWorld).mockResolvedValue({ clubs: [], matches: [], seasons: [] } as never)
  vi.mocked(getSeasonFormations).mockResolvedValue([])
  vi.mocked(getSourcePages).mockResolvedValue([])
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the pages of a season until 1994/95', () => {
  beforeEach(() => {
    serve(seasonData('1994/95', 3))
  })

  it('draws Verloop van het seizoen with two points for a win, in the chart and in both tables', async () => {
    const card = cardOf(await seasonPage.season('1994/95'), 'verloop-van-het-seizoen')
    const scale = [...card.matchAll(/class="hf-bar-chart-scale-number"[^>]*>(\d+)</g)].map(([, tick]) => tick)
    const bars = [...card.matchAll(/--hf-bar-chart-share:([\d.]+)/g)].map(([, share]) => Number(share))

    expect(scale).toEqual(['0', '1', '2'])
    expect(bars).toEqual([100, 50])
    expect(textOf(card)).toContain('W winst (2 punten), G gelijk (1), V verlies (0).')
    expect(textOf(card)).toContain('nu 1,5.')
    expect(rowsOf(card)).toEqual([
      ['Winst', '1', '2'],
      ['Gelijk', '1', '1'],
      ['Verlies', '0', '0'],
      ['Totaal', '2', '3'],
      ['1', 'Winst', '2', '2,0'],
      ['2', 'Gelijk', '1', '1,5'],
    ])
    // The chart stays hidden from a screen reader, which gets the tables.
    expect(card).toMatch(/class="hf-bar-chart[^"]*"[^>]*aria-hidden="true"|aria-hidden="true"[^>]*class="hf-bar-chart/)
  })

  it('has the same total in Verloop van het seizoen as the points of the table in the key figures', async () => {
    const html = await seasonPage.season('1994/95')

    expect(keyFiguresOf(html).at(-1)).toBe('3 punten, Met 3 voor winst: 4, in de Eredivisie')
    expect(
      rowsOf(cardOf(html, 'verloop-van-het-seizoen'))
        .find(([name]) => name === 'Totaal')
        ?.at(-1),
    ).toBe('3')
  })

  it('counts the same points in the key figure when the table has no row of ours', async () => {
    serve({ ...seasonData('1994/95', 3), standings: [] })

    expect(keyFiguresOf(await seasonPage.season('1994/95')).at(-1)).toBe(
      '3 punten, Met 3 voor winst: 4, in de Eredivisie',
    )
  })

  it('counts two for a win in Hoe de wedstrijden verlopen, and says so under the tables', async () => {
    const card = cardOf(await seasonPage.season('1994/95'), 'hoe-de-wedstrijden-verlopen')

    expect(rowsOf(card)[0]).toEqual(['Wij', '2', '1', '1', '0', '3'])
    expect(textOf(card)).toContain('Punten: 2 voor winst en 1 voor gelijk.')
  })

  it('counts two for a win in the points per match of Resultaten', async () => {
    expect(keyFiguresOf(await seasonPage.results('1994/95'))).toContain(
      '1,00 punten per wedstrijd, 2 voor winst en 1 voor gelijk, in alle competities',
    )
  })

  it('counts two for a win in Thuis en uit, and says so under the table', async () => {
    const card = cardOf(await seasonPage.results('1994/95', 'eredivisie'), 'thuis-en-uit')

    expect(rowsOf(card)).toContainEqual(['Punten', '2', '1'])
    expect(rowsOf(card)).toContainEqual(['Puntengemiddelde', '2,00', '1,00'])
    expect(textOf(card)).toContain('Punten: 2 voor winst en 1 voor gelijk.')
  })

  it('has no line about points on Thuis en uit when the cup is counted, which gives none', async () => {
    expect(cardOf(await seasonPage.results('1994/95'), 'thuis-en-uit')).not.toContain('Punten')
  })

  it('counts two for a win in the points per match of Scheidsrechters, and says so', async () => {
    const card = cardOf(await seasonPage.around('1994/95'), 'scheidsrechters')

    expect(rowsOf(card).map((row) => [row[0], row.at(-1)])).toEqual([
      ['Jan Voorbeeld', '1,00'],
      ['Karin Proefstad', '1,00'],
    ])
    expect(textOf(card)).toContain('Punten: 2 voor winst en 1 voor gelijk.')
  })
})

describe('the pages of a season from 1995/96 on', () => {
  beforeEach(() => {
    serve(seasonData('1995/96', 4))
  })

  it('counts three for a win on every card, as before, and adds no rule', async () => {
    const season = await seasonPage.season('1995/96')
    const results = await seasonPage.results('1995/96', 'eredivisie')
    const around = await seasonPage.around('1995/96')
    const chart = cardOf(season, 'verloop-van-het-seizoen')

    expect([...chart.matchAll(/class="hf-bar-chart-scale-number"[^>]*>(\d+)</g)].map(([, tick]) => tick)).toEqual([
      '0',
      '1',
      '3',
    ])
    expect(textOf(chart)).toContain('W winst (3 punten)')
    expect(rowsOf(chart)).toContainEqual(['Totaal', '2', '4'])
    expect(keyFiguresOf(season).at(-1)).toBe('4 punten, in de Eredivisie')
    expect(rowsOf(cardOf(season, 'hoe-de-wedstrijden-verlopen'))[0]).toEqual(['Wij', '2', '1', '1', '0', '4'])
    expect(keyFiguresOf(results)).toContain(
      '2,00 punten per wedstrijd, 3 voor winst en 1 voor gelijk, in de Eredivisie',
    )
    expect(rowsOf(cardOf(results, 'thuis-en-uit'))).toContainEqual(['Punten', '3', '1'])
    expect(rowsOf(cardOf(around, 'scheidsrechters'))[0]?.at(-1)).toBe('1,50')

    for (const html of [season, results, around]) {
      expect(html).not.toContain('2 voor winst')
      expect(html).not.toContain('1994/95</p>')
      expect(textOf(html)).not.toContain('ook tot en met')
    }
    expect(textOf(cardOf(results, 'thuis-en-uit'))).not.toContain('Punten: ')
  })
})

describe('the pages of all seasons', () => {
  // Five times each of the three matches, so that Jan Voorbeeld has enough for the top.
  const fiveOf = (season: string) => Array.from({ length: 5 }, () => matchesOf(season)).flat()
  const rule = '3 voor winst en 1 voor gelijk, ook tot en met 1994/95'
  const daysOf = (season: string) => coachResultData.matchDays.map((day) => ({ ...day, season }))

  const pages = async () => ({
    around: await markup(AllAroundRoute(searchParams())),
    history: await markup(HistoryRoute(searchParams())),
    results: await markup(AllResultsRoute(searchParams('eredivisie'))),
  })

  it('counts three for a win in a season until 1994/95 too, and says so on each card', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([...fiveOf('1993/94'), ...fiveOf('1995/96')])
    vi.mocked(getCoachResultData).mockResolvedValue({ ...coachResultData, matchDays: daysOf('1993/94') })

    const { around, history, results } = await pages()

    expect(keyFiguresOf(results)).toContain(`2,00 punten per wedstrijd, ${rule}, in de Eredivisie sinds 1993/94`)
    expect(rowsOf(cardOf(results, 'thuis-en-uit'))).toContainEqual(['Punten', '30', '10'])
    expect(textOf(cardOf(results, 'thuis-en-uit'))).toContain(`Punten: ${rule}.`)
    expect(rowsOf(cardOf(around, 'scheidsrechters'))[0]?.at(-1)).toBe('1,50')
    expect(textOf(cardOf(around, 'scheidsrechters'))).toContain(`Punten: ${rule}.`)
    expect(textOf(cardOf(history, 'resultaten-per-hoofdtrainer'))).toContain(`Punten: ${rule}.`)
  })

  it('says nothing about it when no counted match is of such a season', async () => {
    vi.mocked(getAllMatches).mockResolvedValue(fiveOf('1995/96'))
    vi.mocked(getCoachResultData).mockResolvedValue({ ...coachResultData, matchDays: daysOf('1995/96') })

    for (const html of Object.values(await pages())) {
      expect(textOf(html)).not.toContain('ook tot en met')
    }
  })

  it('leaves a referee with too few matches for the top of Scheidsrechters out of it', async () => {
    // One match of such a season, under a referee who has no other.
    const once = { ...matchesOf('1993/94')[0]!, referee: 'Piet Eenmaal' }

    vi.mocked(getAllMatches).mockResolvedValue([once, ...fiveOf('1995/96')])

    const card = textOf(cardOf(await markup(AllAroundRoute(searchParams())), 'scheidsrechters'))

    expect(card).toContain('Jan Voorbeeld')
    expect(card).not.toContain('ook tot en met')
  })

  it('looks at the matches of the choice only: a cup tie of such a season says nothing for the league', async () => {
    const oldCup = matchesOf('1993/94').filter((match) => match.competition === 'KNVB Beker')

    vi.mocked(getAllMatches).mockResolvedValue([...oldCup, ...fiveOf('1995/96')])

    expect(textOf(await markup(AllResultsRoute(searchParams('eredivisie'))))).not.toContain('ook tot en met')
    expect(textOf(await markup(AllResultsRoute(searchParams())))).toContain('ook tot en met')
  })
})
