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
import { matchData } from '#src/test-matches'
import { themeMatches } from '#src/test-theme-matches'
import { withoutIcons } from '#src/without-icons'

import SeasonMatchesRoute from './[seizoen]/page'
import SeasonGoalsRoute from './doelpunten/[seizoen]/page'
import SeasonResultsRoute from './resultaten/[seizoen]/page'
import AllResultsRoute from './resultaten/alle/page'
import SeasonAroundRoute from './rondom/[seizoen]/page'
import SeasonThemeRoute from './verloop/[seizoen]/page'

/**
 * What the theme pages of a season that is over say (#1835): nothing that can still change, so
 * no "dit seizoen" and no "nog", in what a visitor sees and in what a screen reader reads (the
 * captions of the tables are text here too). The texts of each card, with a season that is
 * over and the current one, are in `src/finished-season-texts.test.tsx`; this test reads the
 * pages, so a card that is given no season would show here.
 */

// The pages of the matches come from the database; a test that needs one gives it.
vi.mock('#src/report-data', () => ({
  getMatchPages: vi.fn().mockResolvedValue(new Map()),
  getReportAddresses: vi.fn(),
}))

// Only the queries are replaced: the pages and their cards are the real ones.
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
vi.mock('#src/match-search-data', () => ({ getSearchWorld: vi.fn() }))
vi.mock('#src/opponents', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getSourcePages: vi.fn(),
}))

const season = '2007/08'
const slug = '2007-08'

// The matches of the theme pages: a home win and an away draw in the Eredivisie and a defeat in
// the cup, with a referee and goals, or without the goals.
const withGoals: AllMatch[] = themeMatches.map((match) => ({ ...match, season }))
const withoutGoals = withGoals.map((match) => ({ ...match, goals: [] }))

const params = { params: Promise.resolve({ seizoen: slug }) }
const query = { searchParams: Promise.resolve({}) }

const pages = {
  Doelpunten: () => SeasonGoalsRoute({ ...params, ...query }),
  Resultaten: () => SeasonResultsRoute({ ...params, ...query }),
  Rondom: () => SeasonAroundRoute({ ...params, ...query }),
  Verloop: () => SeasonThemeRoute(params),
} as const

const textOf = (html: string) =>
  html
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .replaceAll(/ ([,.)])/g, '$1')

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-23T13:40:00Z'))
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllMatches).mockResolvedValue([])
  vi.mocked(getCoachResultData).mockResolvedValue({ coaches: [], matchDays: [] })
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getFinalPlaces).mockResolvedValue([])
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', season])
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

describe.each([
  ['with the goals', withGoals],
  ['without a goal with a minute', withoutGoals],
])('the theme pages of a season that is over, %s', (_name, matches) => {
  it.each(Object.entries(pages))('says nothing on %s that could still change', async (_page, route) => {
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches, season, standings: [] })

    const text = textOf(withoutIcons(renderToStaticMarkup(await route())))

    expect(text).toContain(season)
    expect(text).not.toMatch(/dit seizoen|\bnog\b|straks/i)
  })
})

// The table counts a whole season, and we have the results of one league match of it.
describe('a season of which the table counts more matches than we have', () => {
  const sentence = /van de 34 competitiewedstrijden van 2007\/08 kennen we de uitslag niet\./
  const routes = {
    Resultaten: pages.Resultaten,
    'Resultaten of all seasons': () => AllResultsRoute(query),
    'the season page': () => SeasonMatchesRoute({ ...params, ...query }),
    Verloop: pages.Verloop,
  }
  const table = (played: number) => [
    {
      now: false,
      row: {
        competition: 'Eredivisie' as const,
        goalDifference: 0,
        played,
        points: 0,
        pointsDeducted: 0,
        position: 5,
      },
      season,
    },
  ]

  beforeEach(() => {
    vi.mocked(getAllMatches).mockResolvedValue(withGoals)
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: withGoals, season, standings: [] })
  })

  it.each(Object.entries(routes))('says so on %s, and not when the results are all there', async (_name, route) => {
    const read = async () => textOf(renderToStaticMarkup(await route()))

    vi.mocked(getFinalPlaces).mockResolvedValue(table(34))
    expect(await read()).toMatch(sentence)

    vi.mocked(getFinalPlaces).mockResolvedValue(table(1))
    expect(await read()).not.toMatch(sentence)
  })
})
