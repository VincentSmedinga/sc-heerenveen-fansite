import type { PublicMatch, PublicStandingsRow } from '@fansite/db/queries'
import type { FormResult } from '@fansite/design-system'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { SeasonCard } from './MatchViews'
import { pointsOfSeason } from './points'
import { comparisonSentence, seasonBefore, seasonComparisonOf } from './season-comparison'
import { matchData } from './test-matches'
import { withoutIcons } from './without-icons'

/**
 * The season before as a dotted line in Verloop van het seizoen (#1826): when we hold a season
 * against the one before it, and what the card says about it.
 */

type League = PublicStandingsRow['competition']

const [first] = matchData.matches
const goals = { G: [0, 0], V: [0, 1], W: [1, 0] } as const

/** The matches of a league: one for each letter, a day apart, the oldest first. */
const leagueOf = (results: string, competition: League = 'Eredivisie'): PublicMatch[] =>
  [...results].map((result, index) => ({
    ...first!,
    competition,
    goals: [],
    goalsAgainst: goals[result as FormResult][1],
    goalsFor: goals[result as FormResult][0],
    home: true,
    matchDate: `2026-09-${String(index + 1).padStart(2, '0')}`,
    round: `Speelronde ${index + 1}`,
    status: 'played',
  }))

/** Our row of the table of a league, with the number of matches it says we played. */
const rowOf = (played: number, competition: League = 'Eredivisie'): PublicStandingsRow => ({
  ...matchData.standings[0]!,
  club: 'sc Heerenveen',
  competition,
  played,
})

/** A season of a league whose table has every match. */
const complete = (results: string, competition: League = 'Eredivisie') => ({
  matches: leagueOf(results, competition),
  standings: [rowOf(results.length, competition)],
})

const html = (element: Parameters<typeof renderToStaticMarkup>[0]) => withoutIcons(renderToStaticMarkup(element))
const plain = (markup: string) => markup.replaceAll(/<[^>]*>/g, '')

describe('seasonBefore', () => {
  it('writes the season before the way a season is written', () => {
    expect(seasonBefore('2026/27')).toBe('2025/26')
    expect(seasonBefore('2000/01')).toBe('1999/00')
    expect(seasonBefore('1990/91')).toBe('1989/90')
  })
})

describe('seasonComparisonOf', () => {
  const previous = { ...complete('WWGVWGWWGV'), season: '2025/26' }

  it('holds the season going on against the season before, with the matches played so far', () => {
    expect(
      seasonComparisonOf({
        current: true,
        data: { matches: leagueOf('WGV'), standings: [] },
        previous,
        season: '2026/27',
      }),
    ).toEqual({
      includesTwoPointSeasons: false,
      league: undefined,
      previous: '2025/26',
      previousResults: [...'WWGVWGWWGV'],
      season: '2026/27',
    })
  })

  it('names the league of the season before when it is another', () => {
    const before = { ...complete('WWGVWG', 'Eerste divisie'), season: '1992/93' }
    const comparison = seasonComparisonOf({
      current: false,
      data: complete('WGVWG'),
      previous: before,
      season: '1993/94',
    })

    expect(comparison?.league).toBe('Eerste divisie')
  })

  it('holds a season against one with another number of matches', () => {
    const comparison = seasonComparisonOf({
      current: false,
      data: complete('WGVWGWGVWG'),
      previous: { ...complete('WGVWG'), season: '2019/20' },
      season: '2020/21',
    })

    expect(comparison?.previousResults).toHaveLength(5)
  })

  it('has no comparison without a season before or without a result of the league in either season', () => {
    const data = complete('WG')

    expect(seasonComparisonOf({ current: false, data, previous: undefined, season: '2026/27' })).toBeUndefined()
    expect(
      seasonComparisonOf({ current: false, data: { matches: [], standings: [] }, previous, season: '2026/27' }),
    ).toBeUndefined()
    expect(
      seasonComparisonOf({
        current: false,
        data,
        previous: { matches: [], season: '2025/26', standings: [] },
        season: '2026/27',
      }),
    ).toBeUndefined()
  })

  it('has no comparison when we miss results of the season before, as in a season we know four matches of', () => {
    const missing = {
      matches: leagueOf('WGVW', 'Eerste divisie'),
      season: '1991/92',
      standings: [rowOf(38, 'Eerste divisie')],
    }

    expect(
      seasonComparisonOf({ current: false, data: complete('WGV'), previous: missing, season: '1992/93' }),
    ).toBeUndefined()
  })

  it('has no comparison when the table has no row of ours, as in a season we have no results of', () => {
    const unknown = { matches: leagueOf('WGV'), season: '2007/08', standings: [] }

    expect(
      seasonComparisonOf({ current: false, data: complete('WGV'), previous: unknown, season: '2008/09' }),
    ).toBeUndefined()
  })

  it('has no comparison for a season that is over and misses results, but does for the season going on', () => {
    const missing = { matches: leagueOf('WGVW'), standings: [rowOf(38)] }

    expect(seasonComparisonOf({ current: false, data: missing, previous, season: '2026/27' })).toBeUndefined()
    expect(seasonComparisonOf({ current: true, data: missing, previous, season: '2026/27' })).toBeDefined()
  })

  it('says when it counts a season of two points for a win with three, and only then', () => {
    const run = (season: string, before: string) =>
      seasonComparisonOf({
        current: false,
        data: complete('WG'),
        previous: { ...complete('WG'), season: before },
        season,
      })?.includesTwoPointSeasons

    expect(run('1995/96', '1994/95')).toBe(true)
    expect(run('1994/95', '1993/94')).toBe(false)
    expect(run('1996/97', '1995/96')).toBe(false)
  })
})

describe('comparisonSentence', () => {
  const sentence = (now: string, before: string, perWin: 2 | 3 = 3) =>
    comparisonSentence(
      [...now] as FormResult[],
      { previous: '2025/26', previousResults: [...before] as FormResult[] },
      perWin,
    )

  it('gives the points after the same number of matches in both seasons', () => {
    // After 4 matches: W W G V is 7 points, and W G G V is 5.
    expect(sentence('WWGV', 'WGGVWWWW')).toBe('Na 4 wedstrijden: 7 punten. In 2025/26 waren dat er 5.')
  })

  it('counts up to the shorter of the two seasons', () => {
    expect(sentence('WWWWWW', 'GGG')).toBe('Na 3 wedstrijden: 9 punten. In 2025/26 waren dat er 3.')
    expect(sentence('GGG', 'WWWWWW')).toBe('Na 3 wedstrijden: 3 punten. In 2025/26 waren dat er 9.')
  })

  it('says one match and one point in the singular, and nought as a number', () => {
    expect(sentence('G', 'GW')).toBe('Na 1 wedstrijd: 1 punt. In 2025/26 was dat er 1.')
    expect(sentence('V', 'VV')).toBe('Na 1 wedstrijd: 0 punten. In 2025/26 waren dat er 0.')
  })

  it('counts the points as the season counts them', () => {
    expect(sentence('WW', 'WG', 2)).toBe('Na 2 wedstrijden: 4 punten. In 2025/26 waren dat er 3.')
  })
})

describe('the card with a season before', () => {
  const comparison = (previous = '2025/26', league?: string, results = 'WWGVWGWWGVWGWWV') => ({
    includesTwoPointSeasons: false,
    league,
    previous,
    previousResults: [...results] as FormResult[],
    season: '2026/27',
  })
  const card = (props: Partial<Parameters<typeof SeasonCard>[0]> = {}) =>
    html(<SeasonCard matches={leagueOf('WGVWW')} surface="default" {...props} />)

  it('draws the dotted line, names it in the key and says the points after the same number of matches', () => {
    const markup = card({ comparison: comparison() })

    // The chart is an svg, which `withoutIcons` takes out of the markup.
    expect(
      renderToStaticMarkup(<SeasonCard comparison={comparison()} matches={leagueOf('WGVWW')} surface="default" />),
    ).toContain('hf-bar-chart-trend-apart')
    expect(markup).toContain('<b>Stippellijn</b> 2025/26.')
    // W G V W W is 10 points after 5 matches, and W W G V W is 10 too.
    expect(plain(markup)).toContain('Na 5 wedstrijden: 10 punten. In 2025/26 waren dat er 10.')
  })

  it('names the league of the season before in the key, and says only "de competitie" under the card', () => {
    const markup = card({ comparison: comparison('1992/93', 'Eerste divisie') })

    expect(plain(markup)).toContain('Stippellijn 1992/93 (Eerste divisie).')
    expect(plain(markup)).toMatch(/Alleen de competitie$/)
    expect(plain(markup)).not.toContain('Alleen de Eredivisie')
  })

  it('adds a column with the average of the season before to the table per round, to its last round', () => {
    const markup = card({ comparison: comparison() })
    const table = markup.slice(markup.indexOf('Per speelronde'))
    const rows = [...table.matchAll(/<th scope="row"[^>]*>(.*?)<\/th>(.*?)<\/tr>/g)].map(([, header, cells]) => [
      plain(header!),
      ...[...cells!.matchAll(/<td[^>]*>(.*?)<\/td>/g)].map(([, cell]) => plain(cell!)),
    ])

    expect(plain(table)).toContain('25/26')
    expect(table).toContain('Gemiddelde in 2025/26')
    // The season before has 15 rounds and this season 5: a dash for each round not played.
    expect(rows).toHaveLength(15)
    expect(rows[0]).toEqual(['1', 'Winst', '3', '3,0', '3,0'])
    expect(rows[14]).toEqual([
      '15',
      '–nog niet gespeeld',
      '–nog niet gespeeld',
      '–nog niet gespeeld',
      expect.stringMatching(/^\d,\d$/),
    ])
    expect(plain(table)).toContain('Een streepje betekent dat die ronde nog niet gespeeld is, of geen wedstrijd had.')
  })

  it('fills the rounds of a longer season, and puts a dash where the season before has ended', () => {
    const markup = card({ comparison: comparison('2019/20', undefined, 'WWG'), matches: leagueOf('WGVWWGVWG') })
    const table = markup.slice(markup.indexOf('Per speelronde'))
    const cells = [...table.matchAll(/<th scope="row"[^>]*>9<\/th>(.*?)<\/tr>/g)][0]![1]!

    expect([...cells.matchAll(/<td[^>]*>(.*?)<\/td>/g)].map(([, cell]) => plain(cell!))).toEqual([
      'Gelijk',
      '1',
      expect.stringMatching(/^\d,\d$/),
      '–geen wedstrijd',
    ])
  })

  it('says "geen wedstrijd" for a round of a season that is over, and not "nog niet gespeeld"', () => {
    const markup = card({ comparison: comparison(), season: '2026/27' })
    const table = markup.slice(markup.indexOf('Per speelronde'))

    expect(plain(table)).toContain('Een streepje betekent dat er in die ronde geen wedstrijd was.')
    expect(plain(table)).not.toContain('nog niet')
    expect(table).toContain('<span class="hf-visually-hidden">geen wedstrijd</span>')
  })

  it('says that a season of two points is counted with three, when it is held against a later one', () => {
    const markup = card({
      comparison: { ...comparison('1994/95'), includesTwoPointSeasons: true },
      points: pointsOfSeason('1995/96'),
    })

    expect(plain(markup)).toContain('Punten: 3 voor winst en 1 voor gelijk, ook tot en met 1994/95.')
  })

  it('is as it was without a comparison', () => {
    const markup = card()

    expect(renderToStaticMarkup(<SeasonCard matches={leagueOf('WGVWW')} surface="default" />)).not.toContain(
      'hf-bar-chart-trend-apart',
    )
    expect(plain(markup)).not.toContain('Stippellijn')
    expect(plain(markup)).not.toContain('Na 5 wedstrijden')
    expect(plain(markup)).toMatch(/Alleen de Eredivisie$/)
    expect(markup).not.toContain('Gemiddelde in')
    expect(plain(markup)).not.toContain('Punten: 3 voor winst')
  })
})
