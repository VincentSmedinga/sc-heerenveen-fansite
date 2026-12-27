// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'

import type { FinalPlace } from './matches'
import type { SeasonTally } from './seasonTally'

import { SeasonsList } from './SeasonBySeasonCard'
import { legendsOf } from './test-legend'
import { withoutIcons } from './without-icons'

const row = (position: number, competition: 'Eerste divisie' | 'Eredivisie' = 'Eredivisie') => ({
  competition,
  goalDifference: 0,
  played: 34,
  points: 40,
  pointsDeducted: 0,
  position,
})

const places: FinalPlace[] = [
  { now: false, row: row(1, 'Eerste divisie'), season: '1992/93' },
  { now: false, row: row(12), season: '2023/24' },
  { now: false, row: row(9), season: '2025/26' },
  { now: true, row: row(6), season: '2026/27' },
]
// Newest first, as the database gives them; 2024/25 has no table and no match of the choice.
const seasons = ['2026/27', '2025/26', '2024/25', '2023/24', '2022/23', '2021/22', '1992/93']

const tally = (won: number, goalsFor: number, goalsAgainst: number): SeasonTally => ({
  drawn: 1,
  goalsAgainst,
  goalsFor,
  lost: 2,
  won,
})
const tallies = new Map([
  ['1992/93', tally(20, 80, 20)],
  ['2023/24', tally(3, 20, 40)],
  ['2025/26', tally(12, 54, 55)],
  ['2026/27', tally(5, 20, 9)],
])
const complete = new Map(seasons.map((season) => [season, tally(31, 60, 30)]))

const list = (extra: Partial<Parameters<typeof SeasonsList>[0]> = {}) => (
  <SeasonsList
    choice="all"
    competitions={['Eredivisie', 'KNVB Beker']}
    current="2026/27"
    leagueTallies={complete}
    places={places}
    seasons={seasons}
    tallies={tallies}
    unknownResults={new Map()}
    {...extra}
  />
)

const names = () => screen.getAllByRole('rowheader').map((header) => /\d{4}\/\d{2}/.exec(header.textContent ?? '')?.[0])
const sortOn = (name: RegExp | string) => fireEvent.click(screen.getByRole('button', { name }))
const announced = () => screen.getByRole('status').textContent

afterEach(cleanup)

describe('the dashes of SeasonsList', () => {
  const cellsOf = (html: string, season: string) => {
    const row = html.slice(html.indexOf(season, html.indexOf('<tbody')))

    return row.slice(0, row.indexOf('</tr>'))
  }

  it('say for a season without a figure whether we did not play or do not know it', () => {
    const html = withoutIcons(renderToStaticMarkup(list({ unknownResults: new Map([['2022/23', 2]]) })))

    expect(cellsOf(html, '2022/23')).toContain('niet bekend')
    expect(cellsOf(html, '2022/23')).not.toContain('niet gespeeld')
    expect(cellsOf(html, '2021/22')).toContain('niet gespeeld')
    expect(html).toContain('Van 2 wedstrijden van 2022/23 kennen we de uitslag niet.')
    expect(html).toContain(
      'Een streepje: dat cijfer kennen we niet, of we speelden dat seizoen niet in deze competitie.',
    )
  })
})

describe('SeasonsList', () => {
  it('has every season in the order given, with all columns, the season kept in view', () => {
    const html = withoutIcons(renderToStaticMarkup(list()))

    expect([...html.matchAll(/<th scope="row">.*?(\d{4}\/\d{2})/g)].map(([, season]) => season)).toEqual(seasons)
    expect(html).toContain('hf-data-table-sticky')
    expect(html).not.toContain('hf-more-')
    expect(html).not.toContain('<button')
    expect(legendsOf(html)).toEqual(['winst, gelijk, verlies, doelpunten (voor–tegen)'])
    expect(html).toContain('<caption class="hf-visually-hidden">De seizoenen van sc Heerenveen:')
    expect(html).toContain('2026/27</span> (nu)')
  })

  it('has a sort button on every column, named after it', () => {
    render(list())

    for (const name of ['Seizoen', 'Plek', 'winst', 'gelijk', 'verlies', 'doelpunten']) {
      expect(screen.getByRole('button', { name })).toBeTruthy()
    }
  })

  it('sorts Plek with the Eerste divisie after the Eredivisie and a season without a table last', () => {
    render(list())

    // The second click: from the best place down.
    sortOn('Plek')
    sortOn('Plek')

    expect(names()).toEqual(['2026/27', '2025/26', '2023/24', '1992/93', '2024/25', '2022/23', '2021/22'])
    expect(announced()).toBe('Gesorteerd op Plek, van laag naar hoog')
  })

  it('sorts Plek the other way round, a season without a table still last', () => {
    render(list())

    sortOn('Plek')

    expect(names()).toEqual(['1992/93', '2023/24', '2025/26', '2026/27', '2024/25', '2022/23', '2021/22'])
    expect(announced()).toBe('Gesorteerd op Plek, van hoog naar laag')
  })

  it('sorts the goals on the goal difference, and a season without a match of the choice last', () => {
    render(list())

    sortOn('doelpunten')

    // +60, +11, -1, -20, then the three without a match.
    expect(names()).toEqual(['1992/93', '2026/27', '2025/26', '2023/24', '2024/25', '2022/23', '2021/22'])
  })

  it('sorts a column of figures as numbers, with the seasons without one last', () => {
    render(list())

    sortOn('winst')

    expect(names()?.slice(0, 4)).toEqual(['1992/93', '2025/26', '2026/27', '2023/24'])
  })

  it('sorts Seizoen from the oldest to the newest, and says so', () => {
    render(list())

    sortOn('Seizoen')

    expect(names()?.[0]).toBe('1992/93')
    expect(announced()).toBe('Gesorteerd op Seizoen, van oud naar nieuw')
  })

  it('says what it counts and which results of every season we miss', () => {
    const html = renderToStaticMarkup(list({ leagueTallies: new Map() }))

    expect(html).toContain('Winst, gelijk, verlies en doelpunten zijn van alle competities.')
    expect(html).toContain('De plek is die in de competitie, ook bij een andere keuze.')
    expect(html).toContain('Van 34 van de 34 competitiewedstrijden van 1992/93 kennen we de uitslag niet.')
    expect(html).not.toContain('Een seizoen linkt')
  })
})
