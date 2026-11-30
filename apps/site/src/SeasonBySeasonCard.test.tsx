import type { StandingsCompetition } from '@fansite/db/schema'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { FinalPlace } from './matches'
import type { SeasonTally } from './seasonTally'

import { lineOf, SeasonBySeasonCard } from './SeasonBySeasonCard'
import { legendsOf } from './test-legend'
import { withoutIcons } from './without-icons'

const row = (
  position: number,
  pointsDeducted = 0,
  goalDifference = 5,
  competition: StandingsCompetition = 'Eredivisie',
) => ({
  competition,
  goalDifference,
  played: 34,
  points: 60,
  pointsDeducted,
  position,
})

const places: FinalPlace[] = [
  { now: false, row: row(4, 0, -2), season: '2023/24' },
  { now: false, row: undefined, season: '2024/25' },
  { now: false, row: row(9, 2), season: '2025/26' },
  { now: true, row: row(1), season: '2026/27' },
]

const seasons = ['2026/27', '2025/26', '2024/25', '2023/24', '2022/23', '2021/22', '2009/10']
const tally = (won: number, goalsFor: number, goalsAgainst: number): SeasonTally => ({
  drawn: 1,
  goalsAgainst,
  goalsFor,
  lost: 2,
  won,
})
const tallies = new Map([
  ['2009/10', tally(9, 40, 41)],
  ['2025/26', tally(12, 54, 55)],
  ['2026/27', tally(5, 20, 9)],
])

/** Every league match of every season, so we miss nothing. */
const complete = new Map(seasons.map((season) => [season, tally(31, 60, 30)]))

const render = (props: Partial<Parameters<typeof SeasonBySeasonCard>[0]> = {}) =>
  withoutIcons(
    renderToStaticMarkup(
      <SeasonBySeasonCard
        choice="all"
        competitions={['Eredivisie', 'KNVB Beker']}
        current="2026/27"
        leagueTallies={complete}
        places={places}
        seasons={seasons}
        tallies={tallies}
        {...props}
      />,
    ),
  )

describe('lineOf', () => {
  it('puts place 1 highest and a lower place lower, with a gap for a season without a row', () => {
    const { max, values } = lineOf(places)

    expect(max).toBe(18)
    expect(values).toEqual([15, null, 10, 18])
    expect(values[3]!).toBeGreaterThan(values[0]!)
    expect(values[0]!).toBeGreaterThan(values[2]!)
  })

  it('numbers the axis with the places, 1 at the top', () => {
    const { max, ticks } = lineOf(places)

    expect(ticks.map((height) => max + 1 - height)).toEqual([1, 5, 10, 15, 18])
    expect(ticks[0]).toBe(max)
  })

  const dipped: FinalPlace[] = [
    { now: false, row: row(7), season: '1990/91' },
    { now: false, row: row(3, 0, 5, 'Eerste divisie'), season: '1991/92' },
    { now: false, row: row(2, 0, 5, 'Eerste divisie'), season: '1992/93' },
    { now: false, row: row(5), season: '1993/94' },
  ]

  it('ends the chart at the 18 and takes a season in the Eerste divisie under the ground, as deep as its place', () => {
    const { apart, max, ticks, values } = lineOf(dipped)

    expect(max).toBe(18)
    expect(values).toEqual([12, null, null, 14])
    expect(apart).toEqual([null, -3, -2, null])
    // No guide and no number at the side under the ground.
    expect(ticks.map((height) => max + 1 - height)).toEqual([1, 5, 10, 15, 18])
    expect(Math.min(...ticks)).toBeGreaterThan(0)
  })

  it('goes no deeper than three places, with the others in proportion', () => {
    const { apart } = lineOf([
      { now: false, row: row(12, 0, 5, 'Eerste divisie'), season: '1991/92' },
      { now: false, row: row(4, 0, 5, 'Eerste divisie'), season: '1992/93' },
    ])

    expect(apart).toEqual([-3, -1])
  })

  it('numbers the axis from the first season after a dip at the start', () => {
    expect(lineOf(dipped).from).toBe(3)
  })

  it('numbers the axis from the first season without a dip at the start', () => {
    const late = [...places, ...dipped.map((place) => ({ ...place, season: `later ${place.season}` }))]

    expect(lineOf(places).from).toBe(0)
    expect(lineOf(late).from).toBe(0)
    expect(lineOf(dipped.slice(0, 3)).from).toBe(0)
  })

  it('has nothing under the ground without a season in another league', () => {
    const { apart, max, ticks } = lineOf(places)

    expect(max).toBe(18)
    expect(apart.every((height) => height === null)).toBe(true)
    expect(ticks).toHaveLength(5)
  })

  it('stretches the scale for a table of more than 18 clubs', () => {
    expect(lineOf([{ now: false, row: row(20), season: '2000/01' }]).max).toBe(20)
  })
})

/** What the card says it counts with every competition. */
const counted = 'Winst, gelijk, verlies en doelpunten zijn van alle competities. De plek is die in de competitie.'

describe('SeasonBySeasonCard with a season in the Eerste divisie', () => {
  const mixed: FinalPlace[] = [
    { now: false, row: row(3, 0, 5, 'Eerste divisie'), season: '2023/24' },
    { now: false, row: row(2, 0, 5, 'Eerste divisie'), season: '2024/25' },
    { now: false, row: row(9, 2), season: '2025/26' },
    { now: true, row: row(1), season: '2026/27' },
  ]

  it('gives a place outside the Eredivisie a footnote that names the league, and no other', () => {
    const html = render({ places: mixed })
    const mark = '<span aria-hidden="true">*</span><span class="hf-visually-hidden">, Eerste divisie</span></td>'

    expect(html).toContain(`<td class="hf-numeric">3${mark}`)
    expect(html).toContain(`<td class="hf-numeric">2${mark}`)
    expect(html.split(mark)).toHaveLength(3)
    // One footnote under the legend, for both places.
    expect(html.match(/class="hf-table-footnote"/g)).toHaveLength(1)
    expect(html).toContain(
      '<span class="hf-table-footnote"><span aria-hidden="true">*</span> Eerste divisie</span></p>',
    )
    expect(html).not.toContain('(Eerste')
  })

  it('has no footnote when every season was in the Eredivisie', () => {
    expect(render()).not.toContain('hf-table-footnote')
  })

  it('names those seasons under the card and says what the dotted line is', () => {
    const html = render({ places: mixed })

    expect(html).toContain(
      'In 2023/24 en 2024/25 speelden we in de Eerste divisie. In de grafiek zakt de lijn dan gestippeld onder de as.',
    )
  })

  it('has every sentence in one paragraph, in this order: the figures, the points, the league and what we miss', () => {
    const html = render({
      leagueTallies: new Map([['2023/24', tally(1, 4, 8)]]),
      places: [{ now: false, row: row(3, 2, 5, 'Eerste divisie'), season: '2023/24' }],
    })

    expect(html).toContain(
      `<p class="hf-meta">${counted} 2023/24: 2 punten afgetrokken. In 2023/24 speelden we in de Eerste divisie. In de grafiek zakt de lijn dan gestippeld onder de as. Van 30 van de 34 competitiewedstrijden van 2023/24 kennen we de uitslag niet.</p>`,
    )
  })

  it('draws the chart at one height, with or without such a season, and puts no number under the dip', () => {
    const html = render({ places: mixed })
    const numbers = [...html.matchAll(/<span[^>]*class="hf-bar-chart-number[^"]*"[^>]*>([^<]*)<\/span>/g)].map(
      ([, text]) => text,
    )

    expect(html).toContain('--hf-bar-chart-height:7.5rem')
    expect(render()).toContain('--hf-bar-chart-height:7.5rem')
    expect(numbers).toEqual(['25/26'])
  })

  it('has no such line when every season is in the Eredivisie', () => {
    expect(render()).not.toContain('gestippeld')
  })
})

describe('SeasonBySeasonCard', () => {
  it('has no card without a season', () => {
    expect(render({ seasons: [] })).toBe('')
  })

  it('hides the chart from a screen reader and has the seasons in a table, the newest first', () => {
    const html = render()
    const table = html.slice(html.indexOf('<table'), html.indexOf('</table>'))

    expect(html).toMatch(/<div[^>]*aria-hidden="true"[^>]*class="hf-bar-chart/)
    expect([...table.matchAll(/<th[^>]*scope="row"[^>]*>.*?(\d{4}\/\d{2})/g)].map(([, season]) => season)).toEqual([
      '2026/27',
      '2025/26',
      '2024/25',
      '2023/24',
      '2022/23',
      '2021/22',
      '2009/10',
    ])
  })

  it('has every season in one table, with a button that says how many there are', () => {
    const html = render()

    expect(html.match(/<table/g)).toHaveLength(1)
    expect(html).toMatch(/2021\/22[\s\S]*2009\/10/)
    expect(html).toContain('nth-child(n + 6)')
    expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*>Toon alle 7 seizoenen<\/button>/)
    expect(html).not.toContain('<details')
    expect(html).not.toContain('<script')
  })

  it('has no button when the table shows every season', () => {
    expect(render({ seasons: seasons.slice(0, 5) })).not.toContain('<button')
  })

  it('counts won, drawn and lost and the goals for and against, with short headers and a legend', () => {
    const html = render()

    expect(html).toContain('>12<')
    expect(html).toContain('54–55')
    expect(legendsOf(html)).toEqual(['winst, gelijk, verlies, doelpunten (voor–tegen)'])
    expect(html).toContain('<span title="Winst">')
  })

  it('marks the going season as nu and says in the caption which competitions are counted', () => {
    expect(render()).toContain('<span class="hf-data-table-whole">2026/27</span> (nu)')
    expect(render({ choice: 'cup' })).toContain('in de KNVB Beker')
    expect(render()).not.toContain('in de KNVB Beker')
  })

  it('gives a season without a table a dash and "geen stand", before the first table and in between', () => {
    const html = render()

    expect(html).toContain('2024/25</span></a><span class="hf-visually-hidden">, geen stand')
    expect(html).toContain('2009/10</span></a><span class="hf-visually-hidden">, geen stand')
    expect(html).not.toContain('2025/26</span></a><span class="hf-visually-hidden">, geen stand')
  })

  it('says with all competitions what the figures count and that the place is that in the league', () => {
    expect(render()).toContain(`<p class="hf-meta">${counted} 2025/26: 2 punten afgetrokken.</p></section>`)
  })

  it.each([
    ['cup', 'de KNVB Beker en de Johan Cruijff Schaal'],
    ['europe', 'Europa'],
    ['playoffs', 'de play-offs'],
  ] as const)('names the choice %s in the sentence about the figures', (choice, words) => {
    expect(render({ choice })).toContain(
      `<p class="hf-meta">Winst, gelijk, verlies en doelpunten zijn van ${words}. De plek is die in de competitie. 2025/26: 2 punten afgetrokken.</p>`,
    )
  })

  it('says nothing about the figures with the league, which counts what the place counts', () => {
    const html = render({ choice: 'league' })

    expect(html).toContain('<p class="hf-meta">2025/26: 2 punten afgetrokken.</p></section>')
    expect(html).not.toContain('doelpunten zijn van')
    expect(html).not.toContain('De plek is die in de competitie')
  })

  it('names the league of the matches in the caption: de competitie for both leagues', () => {
    expect(render({ choice: 'league' })).toContain('doelpunten voor en tegen, in de Eredivisie</caption>')
    expect(render({ choice: 'league', competitions: ['Eredivisie', 'Eerste divisie'] })).toContain(
      'doelpunten voor en tegen, in de competitie</caption>',
    )
  })

  it('is a card with seasons but no place at all: no chart, and a line that says so', () => {
    const html = render({ places: [] })

    expect(html).not.toContain('hf-bar-chart')
    expect(html).toContain(
      '<p class="hf-meta">Winst, gelijk, verlies en doelpunten zijn van alle competities. De plek kennen we nog niet.</p>',
    )
  })

  it('says nothing about the place when no season has our row', () => {
    const html = render({ places: places.map((place) => ({ ...place, row: undefined })) })

    expect(html).toContain('zijn van alle competities.</p>')
    expect(html).not.toContain('De plek is die in de competitie')
  })

  it('links a season to its page and the current season to the base address', () => {
    const html = render()

    expect(html).toContain('href="/wedstrijden/2025-26"')
    expect(html).toContain('href="/wedstrijden/2009-10"')
    expect(html).toContain('href="/wedstrijden"')
  })

  it('is named by its heading and has the anchor the bar links to', () => {
    const html = render()

    expect(html).toContain('aria-labelledby="seizoen-voor-seizoen"')
    expect(html).toContain('id="seizoen-voor-seizoen"')
  })
})

describe('SeasonBySeasonCard with league results we miss', () => {
  // 2023/24 has 4 of its 34 league matches, 2025/26 has 33, and the season going on has none.
  const gaps = new Map([
    ['2023/24', tally(1, 4, 8)],
    ['2025/26', tally(30, 54, 55)],
  ])
  const first = 'Van 30 van de 34 competitiewedstrijden van 2023/24 kennen we de uitslag niet.'
  const second = 'Van 1 van de 34 competitiewedstrijden van 2025/26 kennen we de uitslag niet.'

  it.each(['all', 'league'] as const)('says per season that is over how many it misses, with %s', (choice) => {
    const html = render({ choice, leagueTallies: gaps })

    expect(html).toContain(`2025/26: 2 punten afgetrokken. ${first} ${second}</p>`)
    expect(html.match(/kennen we de uitslag niet/g)).toHaveLength(2)
  })

  it.each(['cup', 'europe', 'playoffs'] as const)('says nothing of it with %s', (choice) => {
    expect(render({ choice, leagueTallies: gaps })).not.toContain('kennen we de uitslag niet')
  })

  it('says nothing of a complete season, the season going on and a season without a table', () => {
    // The season going on has no results here, and 2024/25 has no table.
    const leagueTallies = new Map([...complete].filter(([season]) => !['2024/25', '2026/27'].includes(season)))

    expect(render({ leagueTallies })).not.toContain('kennen we de uitslag niet')
  })

  it('says every match of a season that is in the table is missing when there is no league result', () => {
    expect(render({ leagueTallies: new Map() })).toContain(
      'Van 34 van de 34 competitiewedstrijden van 2023/24 kennen we de uitslag niet.',
    )
  })

  it('says nothing of a season that is not in the table', () => {
    expect(render({ leagueTallies: new Map(), seasons: ['2026/27', '2025/26'] })).not.toContain(
      'competitiewedstrijden van 2023/24',
    )
  })
})
