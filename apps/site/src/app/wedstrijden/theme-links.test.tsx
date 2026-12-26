import type { ReactElement } from 'react'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllMatch } from '#src/matches'

import { getSearchWorld } from '#src/match-search-data'
import {
  getAllMatches,
  getAwayStadiumMatches,
  getCoachResultData,
  getEditedMatches,
  getFinalPlaces,
  getMatchData,
  getMatchSeasons,
  getPersonTraits,
  getPlacePerRound,
  getSeasonFormations,
} from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { matchData } from '#src/test-matches'
import { bareMatches, themeMatches } from '#src/test-theme-matches'
import { withoutIcons } from '#src/without-icons'

import SeasonGoalsRoute from './doelpunten/[seizoen]/page'
import AllGoalsRoute from './doelpunten/alle/page'
import CurrentGoalsRoute from './doelpunten/page'
import HistoryRoute from './historie/page'
import SeasonResultsRoute from './resultaten/[seizoen]/page'
import AllResultsRoute from './resultaten/alle/page'
import CurrentResultsRoute from './resultaten/page'
import SeasonAroundRoute from './rondom/[seizoen]/page'
import AllAroundRoute from './rondom/alle/page'
import SeasonThemeRoute from './seizoen/[seizoen]/page'
import CurrentSeasonThemeRoute from './seizoen/page'

/**
 * How the theme pages link to each other: the line "Sinds …" under the key figures of
 * Resultaten, Doelpunten and Rondom, and the cards with a link "Tegen wie?", "Wie scoorden?",
 * "Records" and "Meer van …".
 */

// The pages of the matches come from the database; a test that needs one gives it.
vi.mock('#src/report-data', () => ({
  getMatchPages: vi.fn().mockResolvedValue(new Map()),
  getReportAddresses: vi.fn(),
}))

// Only the queries are replaced: the pages and their counting are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getAwayStadiumMatches: vi.fn(),
  getCoachResultData: vi.fn(),
  getEditedMatches: vi.fn(),
  getFinalPlaces: vi.fn(),
  getMatchData: vi.fn(),
  getMatchSeasons: vi.fn(),
  getPersonTraits: vi.fn(),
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

// The afternoon of Friday 23 October 2026 in the Netherlands, in the season 2026/27.
const now = new Date('2026-10-23T13:40:00Z')

// The three matches of 2025/26 (see themeMatches) and a home win of the oldest season.
const allMatches: AllMatch[] = [
  {
    ...themeMatches[0]!,
    attendance: 10000,
    goals: [],
    goalsAgainst: 1,
    goalsFor: 5,
    matchDate: '2001-09-01',
    season: '2001/02',
  },
  ...themeMatches,
]

type Search = Record<string, string>

const html = async (page: Promise<ReactElement>) => withoutIcons(renderToStaticMarkup(await page))
const query = (searchParams: Search = {}) => ({ searchParams: Promise.resolve(searchParams) })
const earlier = (searchParams?: Search) => ({
  params: Promise.resolve({ seizoen: '2025-26' }),
  ...query(searchParams),
})

const results = (searchParams?: Search) => html(SeasonResultsRoute(earlier(searchParams)))
const goals = (searchParams?: Search) => html(SeasonGoalsRoute(earlier(searchParams)))
const around = (searchParams?: Search) => html(SeasonAroundRoute(earlier(searchParams)))
const seasonTheme = () => html(SeasonThemeRoute({ params: Promise.resolve({ seizoen: '2025-26' }) }))

const textOf = (markup: string) => markup.replaceAll(/<[^>]*>/g, '')

/** The address of each link with exactly this text. */
const hrefsOf = (markup: string, text: string) =>
  [...markup.matchAll(/<a [^>]*?href="([^"]*)"[^>]*>(.*?)<\/a>/gs)]
    .filter(([, , inner]) => textOf(inner!) === text)
    .map(([, href]) => href!.replaceAll('&amp;', '&'))

/** The whole card that is named by the heading with this id. */
const cardOf = (markup: string, id: string) =>
  new RegExp(`<section [^>]*aria-labelledby="${id}">.*?</section>`, 's').exec(markup)?.[0] ?? ''

/** The line under the key figures, as text, or undefined without one. */
const lineOf = (markup: string) => {
  const line = /<p>(Sinds .*?)<\/p>/s.exec(markup)?.[1]

  return line === undefined ? undefined : textOf(line)
}

/** The themes of "Meer van …" with their fact and the address of their link. */
const factsOf = (markup: string) =>
  [
    ...cardOf(markup, 'meer-van-het-seizoen').matchAll(
      /<dt class="hf-meta"><a [^>]*?href="([^"]*)"[^>]*>(.*?)<\/a><\/dt><dd>(.*?)<\/dd>/gs,
    ),
  ].map(([, href, theme, fact]) => [textOf(theme!), href, textOf(fact!)])

/** The headings of the cards of the side column, the last section of the page. */
const sideHeadingsOf = (markup: string) =>
  [...markup.slice(markup.lastIndexOf('<section class="hf-page-section"')).matchAll(/<h2[^>]*>(.*?)<\/h2>/gs)].map(
    ([, heading]) => textOf(heading!),
  )

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllMatches).mockResolvedValue(allMatches)
  vi.mocked(getAwayStadiumMatches).mockResolvedValue([])
  vi.mocked(getCoachResultData).mockResolvedValue({ coaches: [], matchDays: [] })
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getFinalPlaces).mockResolvedValue([])
  vi.mocked(getMatchData).mockImplementation(async (season) => ({
    ...matchData,
    matches: themeMatches,
    season: season!,
  }))
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2001/02'])
  vi.mocked(getPlacePerRound).mockResolvedValue([])
  vi.mocked(getPersonTraits).mockResolvedValue(new Map())
  vi.mocked(getSeasonFormations).mockResolvedValue([])
  vi.mocked(getSearchWorld).mockResolvedValue({ clubs: [], matches: allMatches, seasons: [] } as never)
  vi.mocked(getSourcePages).mockResolvedValue([])
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the line "Sinds …" under the key figures', () => {
  it.each([
    ['Resultaten', results, 'resultaten', '2–1–1 in 4 wedstrijden', '2–1–0 in 3 wedstrijden'],
    ['Doelpunten', goals, 'doelpunten', '10–7 in 4 wedstrijden', '10–3 in 3 wedstrijden'],
    ['Rondom', around, 'rondom', 'gemiddeld 18.333 toeschouwers thuis', 'gemiddeld 15.000 toeschouwers thuis'],
  ])(
    'puts %s of a season next to all seasons, with the link to them, and follows the choice',
    async (_, page, theme, every, league) => {
      const all = await page()
      const chosen = await page({ competitie: 'eredivisie' })

      expect(lineOf(all)).toBe(`Sinds 2001/02: ${every}. Toon alle seizoenen`)
      expect(hrefsOf(all, 'Toon alle seizoenen')).toEqual([`/wedstrijden/${theme}/alle`])
      expect(lineOf(chosen)).toBe(`Sinds 2001/02: ${league}. Toon alle seizoenen`)
      expect(hrefsOf(chosen, 'Toon alle seizoenen')).toEqual([`/wedstrijden/${theme}/alle?competitie=eredivisie`])
      // Under the key figures, before the cards.
      expect(all.indexOf('Sinds 2001/02: ')).toBeGreaterThan(all.indexOf('aria-label="Kerngetallen"'))
      expect(all.indexOf('Sinds 2001/02: ')).toBeLessThan(all.indexOf('<section class="hf-page-section"'))
    },
  )

  it('counts every match when the season has none of the choice, as the page does', async () => {
    const page = await results({ competitie: 'europa' })

    expect(lineOf(page)).toBe('Sinds 2001/02: 2–1–1 in 4 wedstrijden. Toon alle seizoenen')
    expect(hrefsOf(page, 'Toon alle seizoenen')).toEqual(['/wedstrijden/resultaten/alle'])
  })

  it.each([
    ['Resultaten', () => html(AllResultsRoute(query()))],
    ['Doelpunten', () => html(AllGoalsRoute(query()))],
    ['Rondom', () => html(AllAroundRoute(query()))],
  ])('is not on %s of all seasons', async (_, page) => {
    const markup = await page()

    expect(markup).toContain('aria-label="Kerngetallen"')
    expect(lineOf(markup)).toBeUndefined()
    expect(markup).not.toContain('Toon alle seizoenen')
  })

  it.each([
    ['Resultaten', results],
    ['Doelpunten', goals],
    ['Rondom', around],
  ])('is left out of %s when the matches of all seasons can not be read', async (_, page) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getAllMatches).mockRejectedValue(new Error('down'))

    const markup = await page()

    expect(markup).toContain('aria-label="Kerngetallen"')
    expect(lineOf(markup)).toBeUndefined()
    expect(error).toHaveBeenCalledOnce()
  })

  it('is left out of Rondom without a number of visitors at home in any season', async () => {
    vi.mocked(getAllMatches).mockResolvedValue(bareMatches)
    vi.mocked(getSeasonFormations).mockResolvedValue([])
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: themeMatches.map((match) => ({ ...match, attendance: null })),
      season: '2025/26',
    })

    const markup = await around()

    expect(markup).toContain('Scheidsrechters')
    expect(lineOf(markup)).toBeUndefined()
  })
})

describe('the card "Tegen wie?"', () => {
  it('ends the side column of Resultaten, with the link to Tegenstanders', async () => {
    const markup = await results()
    const card = cardOf(markup, 'tegen-wie')

    expect(sideHeadingsOf(markup)).toEqual(['Thuis en uit', 'Records', 'Tegen wie?'])
    expect(textOf(card)).toBe('Tegen wie?Het makkelijkst, het moeilijkst en elke club apart.Naar Tegenstanders')
    expect(hrefsOf(card, 'Naar Tegenstanders')).toEqual(['/tegenstanders'])
    // It shows the way: no anchor and no image to share.
    expect(card).not.toMatch(/hf-heading-link|hf-card-shareable/)
  })

  it.each([
    ['a season', () => results({ competitie: 'beker' })],
    ['all seasons', () => html(AllResultsRoute(query({ competitie: 'beker' })))],
  ])('keeps the choice of competition on Resultaten of %s', async (_, page) => {
    expect(hrefsOf(await page(), 'Naar Tegenstanders')).toEqual(['/tegenstanders?competitie=beker'])
  })
})

describe('the card "Wie scoorden?"', () => {
  const name = 'Naar de doelpuntenmakers'

  it('ends the side column of Doelpunten, with the scorers of the season', async () => {
    const markup = await goals()
    const card = cardOf(markup, 'wie-scoorden')

    expect(sideHeadingsOf(markup)).toEqual(['De nul gehouden', 'Strafschoppen', 'Wie scoorden?'])
    expect(textOf(card)).toBe(
      `Wie scoorden?De doelpuntenmakers van 2025/26, met de hattricks en de strafschoppen.${name}`,
    )
    expect(hrefsOf(card, name)).toEqual(['/spelers/doelpunten/2025-26#doelpuntenmakers'])
    expect(card).not.toMatch(/hf-heading-link|hf-card-shareable/)
  })

  it('keeps the season and the choice of competition', async () => {
    expect(hrefsOf(await goals({ competitie: 'beker' }), name)).toEqual([
      '/spelers/doelpunten/2025-26?competitie=beker#doelpuntenmakers',
    ])
    expect(hrefsOf(await html(CurrentGoalsRoute(query({ competitie: 'beker' }))), name)).toEqual([
      '/spelers/doelpunten?competitie=beker#doelpuntenmakers',
    ])
  })

  it('goes to the top scorers of all seasons from Doelpunten of all seasons, with the choice', async () => {
    const markup = await html(AllGoalsRoute(query()))

    expect(textOf(cardOf(markup, 'wie-scoorden'))).toBe(`Wie scoorden?De doelpuntenmakers sinds 2001/02.${name}`)
    expect(hrefsOf(markup, name)).toEqual(['/spelers/doelpunten/alle#doelpuntenmakers'])
    expect(hrefsOf(await html(AllGoalsRoute(query({ competitie: 'beker' }))), name)).toEqual([
      '/spelers/doelpunten/alle?competitie=beker#doelpuntenmakers',
    ])
  })
})

describe('the card "Records" of Historie', () => {
  const name = 'Naar de records van alle seizoenen'
  const history = (searchParams?: Search) => html(HistoryRoute(query(searchParams)))

  it('ends the side column, white, with the link to the card Records of all seasons', async () => {
    const markup = await history()
    const card = cardOf(markup, 'records')

    expect(sideHeadingsOf(markup)).toEqual(['Records'])
    expect(textOf(card)).toBe(`RecordsDe grootste zege, de langste reeks, de meeste doelpunten.${name}`)
    expect(hrefsOf(card, name)).toEqual(['/wedstrijden/resultaten/alle#records'])
    expect(card).toContain('<section class="hf-card" aria-labelledby="records">')
    expect(card).not.toContain('hf-heading-link')
    expect(await html(AllResultsRoute(query()))).toContain('id="records"')
  })

  it('keeps the choice of competition', async () => {
    expect(hrefsOf(await history({ competitie: 'beker' }), name)).toEqual([
      '/wedstrijden/resultaten/alle?competitie=beker#records',
    ])
  })
})

describe('the card "Meer van …" of Seizoen', () => {
  it('ends the side column, under Reeksen, with a link and a fact of the season per theme', async () => {
    const markup = await seasonTheme()

    expect(sideHeadingsOf(markup)).toEqual(['Reeksen', 'Meer van 2025/26'])
    expect(factsOf(markup)).toEqual([
      ['Resultaten', '/wedstrijden/resultaten/2025-26', 'Thuis 1–0–1, uit 0–1–0. Grootste zege: 3–0'],
      ['Doelpunten', '/wedstrijden/doelpunten/2025-26', '5 voor, 6 tegen. 1 keer de nul gehouden'],
      ['Rondom', '/wedstrijden/rondom/2025-26', 'Gemiddeld 22.500 toeschouwers thuis'],
      ['Beker', '/wedstrijden/beker', 'KNVB Beker: uitgeschakeld in de tweede ronde'],
    ])
    expect(cardOf(markup, 'meer-van-het-seizoen')).not.toMatch(/hf-heading-link|hf-card-shareable/)
  })

  it.each([
    ['uit 0–3', false],
    ['0–3', true],
  ])('writes the biggest win of an away match as %s (neutral: %s), the home club first', async (score, neutral) => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: [{ ...themeMatches[0]!, goalsAgainst: 0, goalsFor: 3, home: false, neutral }],
      season: '2025/26',
    })

    expect(factsOf(await seasonTheme())[0]![2]).toMatch(new RegExp(`\\. Grootste zege: ${score}$`))
  })

  it('has the facts that the cards of those pages count', async () => {
    const resultsPage = await results()
    const homeAway = cardOf(resultsPage, 'thuis-en-uit')
    const row = (name: string) =>
      [...(new RegExp(`<th scope="row">${name}</th>(.*?)</tr>`, 's').exec(homeAway)?.[1] ?? '').matchAll(/\d+/g)].map(
        ([figure]) => figure,
      )
    const [home, away] = [0, 1].map((column) =>
      ['Gewonnen', 'Gelijk', 'Verloren'].map((name) => row(name)[column]).join('–'),
    )

    expect(`Thuis ${home}, uit ${away}`).toBe('Thuis 1–0–1, uit 0–1–0')
    // The biggest win of the card Records, the first of its list: 3–0.
    expect(textOf(cardOf(resultsPage, 'records'))).toMatch(/Grootste zege.*?3–0.*?Grootste nederlaag/s)

    const goalsPage = textOf(await goals())

    expect(goalsPage).toContain('5–6 doelpunten, voor en tegen')
    expect(goalsPage).toContain('1 keer de nul gehouden, ')
    expect(textOf(await around())).toContain('22.500 toeschouwers, gemiddeld thuis')
  })

  it('says on its last line that it counts every match of the season, as Reeksen does', async () => {
    expect(cardOf(await seasonTheme(), 'meer-van-het-seizoen')).toMatch(
      /<\/dl><p class="hf-meta">Alle wedstrijden van het seizoen<\/p><\/section>$/,
    )
  })

  it('leaves out a theme without data of the season', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: bareMatches, season: '2025/26' })

    expect(factsOf(await seasonTheme()).map(([theme]) => theme)).toEqual(['Resultaten', 'Doelpunten', 'Beker'])
  })

  it('has a line Beker and a line Europa, with the play-offs, each for a season that has them', async () => {
    const [league, , cup] = themeMatches as [AllMatch, AllMatch, AllMatch]
    const europe = { ...league, competition: 'Europa League' as const, round: 'Groepsfase, wedstrijd 4/6' }
    const playOff = { ...league, competition: 'Play-offs Conference League' as const, round: 'Halve finale' }
    const linesOf = async (matches: AllMatch[]) => {
      vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches, season: '2025/26' })

      return factsOf(await seasonTheme()).filter(([theme]) => theme === 'Beker' || theme === 'Europa')
    }

    expect(await linesOf([league, cup, europe, playOff])).toEqual([
      ['Beker', '/wedstrijden/beker', 'KNVB Beker: uitgeschakeld in de tweede ronde'],
      [
        'Europa',
        '/wedstrijden/europa',
        'Europa League: groepsfase. Play-offs Conference League: halve finale gewonnen',
      ],
    ])
    expect(await linesOf([league, playOff])).toEqual([
      ['Europa', '/wedstrijden/europa', 'Play-offs Conference League: halve finale gewonnen'],
    ])
    expect(await linesOf([league, cup])).toEqual([
      ['Beker', '/wedstrijden/beker', 'KNVB Beker: uitgeschakeld in de tweede ronde'],
    ])
    expect(await linesOf([league])).toEqual([])
  })

  it('names no biggest win in a season without a win', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: themeMatches.slice(1), season: '2025/26' })

    expect(factsOf(await seasonTheme())[0]![2]).toBe('Thuis 0–0–1, uit 0–1–0')
  })

  it('links the current season to the addresses of the current season', async () => {
    const markup = await html(CurrentSeasonThemeRoute())

    expect(textOf(cardOf(markup, 'meer-van-het-seizoen'))).toContain('Meer van 2026/27')
    expect(factsOf(markup).map(([, href]) => href)).toEqual([
      '/wedstrijden/resultaten',
      '/wedstrijden/doelpunten',
      '/wedstrijden/rondom',
      '/wedstrijden/beker',
    ])
  })
})

describe('a theme page without a played match', () => {
  it.each([
    ['Resultaten', () => html(CurrentResultsRoute(query()))],
    ['Seizoen', () => html(CurrentSeasonThemeRoute())],
  ])('has no line and no card with a link on %s', async (_, page) => {
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: [], season: '2026/27' })

    const markup = await page()

    expect(markup).toContain('nog geen wedstrijd gespeeld')
    expect(markup).not.toMatch(/Sinds 2001\/02: |id="(tegen-wie|wie-scoorden|meer-van-het-seizoen)"/)
  })
})
