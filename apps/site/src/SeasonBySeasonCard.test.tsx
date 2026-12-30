import type { PublicStaff } from '@fansite/db/queries'
import type { StandingsCompetition } from '@fansite/db/schema'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { FinalPlace } from './matches'
import type { SeasonTally } from './seasonTally'

import { coachSlicesOf } from './coachSlices'
import { nameRowsOf } from './nameRows'
import { lineOf, PlaceBySeasonCard, SeasonsCard } from './SeasonBySeasonCard'
import { realCoaches } from './test-coaches'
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

/** The afternoon of Wednesday 2 December 2026, in the season 2026/27. */
const now = new Date('2026-12-02T14:00:00Z')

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

type Props = Parameters<typeof SeasonsCard>[0]

/** The two cards of Historie: the chart across the page, and under it the table. */
const renderCards = (props: Partial<Props> = {}, coaches: PublicStaff[] = []) => {
  const all: Props = {
    choice: 'all',
    competitions: ['Eredivisie', 'KNVB Beker'],
    current: '2026/27',
    leagueTallies: complete,
    places,
    seasons,
    tallies,
    unknownResults: new Map<string, number>(),
    ...props,
  }

  return {
    chart: withoutIcons(
      renderToStaticMarkup(<PlaceBySeasonCard choice={all.choice} coaches={coaches} now={now} places={all.places} />),
    ),
    table: withoutIcons(renderToStaticMarkup(<SeasonsCard {...all} />)),
  }
}

const chart = (props: Partial<Props> = {}) => renderCards(props).chart
const table = (props: Partial<Props> = {}) => renderCards(props).table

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

/**
 * What the card Seizoenen in cijfers starts its last lines with, and what it says it counts.
 */
const links = 'Een seizoen linkt naar zijn pagina Verloop.'
const counted =
  'Winst, gelijk, verlies en doelpunten zijn van alle competities. De plek is die in de competitie, ook bij een andere keuze.'
/** What the table says of its dashes, with both kinds in it. */
const dashes = 'Een streepje: dat cijfer kennen we niet, of we speelden dat seizoen niet in deze competitie.'
/** The dashes as a line of their own under the legend of the table. */
const dashLine = `<span class="hf-table-footnote">${dashes}</span></p>`
/** What the line at the foot of the chart starts with. */
const shown = 'Alleen de competitie, ook bij een andere keuze.'
/** The link at the foot of the chart, to the table of all seasons. */
const toSeasons = /<a [^>]*href="\/wedstrijden\/historie\/seizoenen"[^>]*>Naar Seizoenen in cijfers/

describe('the cards of Historie with a season in the Eerste divisie', () => {
  const mixed: FinalPlace[] = [
    { now: false, row: row(3, 0, 5, 'Eerste divisie'), season: '2023/24' },
    { now: false, row: row(2, 0, 5, 'Eerste divisie'), season: '2024/25' },
    { now: false, row: row(9, 2), season: '2025/26' },
    { now: true, row: row(1), season: '2026/27' },
  ]

  it('gives a place outside the Eredivisie a footnote that names the league, and no other', () => {
    const html = table({ places: mixed })
    const mark = '<span aria-hidden="true">*</span><span class="hf-visually-hidden">, Eerste divisie</span></td>'

    expect(html).toContain(`<td class="hf-numeric">3${mark}`)
    expect(html).toContain(`<td class="hf-numeric">2${mark}`)
    expect(html.split(mark)).toHaveLength(3)
    // One footnote under the legend, for both places, after what the dashes mean.
    expect(html.match(/class="hf-table-footnote"><span aria-hidden="true">\*/g)).toHaveLength(1)
    expect(html).toContain(
      '<span class="hf-table-footnote"><span aria-hidden="true">*</span> Eerste divisie</span></p>',
    )
    expect(html).not.toContain('(Eerste')
  })

  it('has no footnote when every season was in the Eredivisie', () => {
    expect(table()).not.toContain('<span aria-hidden="true">*</span>')
  })

  it('names those seasons under the chart and says what the dotted line is', () => {
    expect(chart({ places: mixed })).toContain(
      'In 2023/24 en 2024/25 speelden we in de Eerste divisie. In de grafiek zakt de lijn dan gestippeld onder de as.',
    )
  })

  it('has the sentences of each card in one paragraph, in their order', () => {
    const cards = renderCards({
      leagueTallies: new Map([['2023/24', tally(1, 4, 8)]]),
      places: [{ now: false, row: row(3, 2, 5, 'Eerste divisie'), season: '2023/24' }],
    })

    expect(cards.chart).toContain(
      `<p class="hf-meta hf-text-remark">${shown} 2023/24: 2 punten afgetrokken. In 2023/24 speelden we in de Eerste divisie. In de grafiek zakt de lijn dan gestippeld onder de as.</p>`,
    )
    expect(cards.chart).toMatch(toSeasons)
    expect(cards.table).toContain(
      `<p class="hf-meta hf-text-remark">${links} ${counted} Van 30 van de 34 competitiewedstrijden van 2023/24 kennen we de uitslag niet.</p>`,
    )
    // The footnote of the league follows the line about the dashes.
    expect(cards.table).toContain(`<span class="hf-table-footnote">${dashes}</span><span class="hf-table-footnote">`)
  })

  it('draws the chart at one height, with or without such a season, and puts no number under the dip', () => {
    const html = chart({ places: mixed })
    const numbers = [...html.matchAll(/<span[^>]*class="hf-bar-chart-number[^"]*"[^>]*>([^<]*)<\/span>/g)].map(
      ([, text]) => text,
    )

    expect(html).toContain('--hf-bar-chart-height:7.5rem')
    expect(chart()).toContain('--hf-bar-chart-height:7.5rem')
    expect(numbers).toEqual(['25/26'])
  })

  it('has no such line when every season is in the Eredivisie', () => {
    expect(chart()).not.toContain('gestippeld')
  })
})

describe('the cards Onze plek per seizoen and Seizoenen in cijfers', () => {
  it('has no table card without a season', () => {
    expect(table({ seasons: [] })).toBe('')
  })

  it('hides the chart from a screen reader and has the seasons in a table, the newest first', () => {
    const cards = renderCards()
    const rows = cards.table.slice(cards.table.indexOf('<table'), cards.table.indexOf('</table>'))

    expect(cards.chart).toMatch(/<div[^>]*aria-hidden="true"[^>]*class="hf-bar-chart/)
    expect([...rows.matchAll(/<th[^>]*scope="row"[^>]*>.*?(\d{4}\/\d{2})/g)].map(([, season]) => season)).toEqual([
      '2026/27',
      '2025/26',
      '2024/25',
      '2023/24',
      '2022/23',
    ])
  })

  it('shows the latest five seasons and ends with a link to the list of all of them', () => {
    const html = table()

    expect(html.match(/<table/g)).toHaveLength(1)
    expect(html.match(/<th scope="row">/g)).toHaveLength(5)
    expect(html).not.toContain('2021/22')
    expect(html).not.toContain('Toon alle')
    expect(html).toContain('<a href="/wedstrijden/historie/seizoenen">Alle 7 seizoenen</a>')
    // The last line of the card, left out of its image.
    expect(html).toMatch(
      /<\/p><div data-hf-card-share-skip="" class="hf-contents"><p><a [^>]*>[^<]*<\/a><\/p><\/div><\/section>$/,
    )
  })

  it('keeps the choice of competition in the link to the list, under the table and under the chart', () => {
    const cards = renderCards({ choice: 'cup' })

    expect(cards.table).toContain('href="/wedstrijden/historie/seizoenen?competitie=beker"')
    expect(cards.chart).toContain('href="/wedstrijden/historie/seizoenen?competitie=beker"')
  })

  it('has no link to the list when the table shows every season', () => {
    expect(table({ seasons: seasons.slice(0, 5) })).not.toContain('/wedstrijden/historie/seizoenen')
    expect(table({ seasons: seasons.slice(0, 6) })).toContain('Alle 6 seizoenen')
  })

  it('counts won, drawn and lost and the goals for and against, with short headers and a legend', () => {
    const html = table()

    expect(html).toContain('>12<')
    expect(html).toContain('54–55')
    expect(legendsOf(html)).toEqual(['winst, gelijk, verlies, doelpunten (voor–tegen)'])
    expect(html).toContain('<span title="Winst">')
  })

  it('marks the going season as nu and says in the caption which competitions are counted', () => {
    expect(table()).toContain('<span class="hf-data-table-whole">2026/27</span> (nu)')
    expect(table({ choice: 'cup' })).toContain('in de KNVB Beker')
    expect(table()).not.toContain('in de KNVB Beker')
  })

  it('gives a season without a table a dash and "geen stand", before the first table and in between', () => {
    const html = table()

    expect(html).toContain('2024/25</span></a><span class="hf-visually-hidden">, geen stand')
    expect(html).toContain('2022/23</span></a><span class="hf-visually-hidden">, geen stand')
    expect(html).not.toContain('2025/26</span></a><span class="hf-visually-hidden">, geen stand')
  })

  it('says with all competitions what the figures count and that the place is that in the league', () => {
    const cards = renderCards()

    expect(cards.table).toContain(`<p class="hf-meta hf-text-remark">${links} ${counted}</p>`)
    expect(cards.table).toContain(dashLine)
    expect(cards.chart).toContain(`<p class="hf-meta hf-text-remark">${shown} 2025/26: 2 punten afgetrokken.</p>`)
    expect(cards.chart).toMatch(toSeasons)
  })

  it.each([
    ['cup', 'de KNVB Beker en de Johan Cruijff Schaal'],
    ['europe', 'Europa'],
    ['playoffs', 'de play-offs'],
  ] as const)('names the choice %s in the sentence about the figures', (choice, words) => {
    expect(table({ choice })).toContain(
      `<p class="hf-meta hf-text-remark">${links} Winst, gelijk, verlies en doelpunten zijn van ${words}. De plek is die in de competitie, ook bij een andere keuze.</p>`,
    )
    expect(table({ choice })).toContain(dashLine)
  })

  it('says nothing about the figures with the league, which counts what the place counts', () => {
    const html = table({ choice: 'league' })

    expect(html).toContain(`<p class="hf-meta hf-text-remark">${links}</p>`)
    expect(html).toContain(dashLine)
    expect(html).not.toContain('doelpunten zijn van')
    expect(html).not.toContain('De plek is die in de competitie')
  })

  it('names the league of the matches in the caption: de competitie for both leagues', () => {
    expect(table({ choice: 'league' })).toContain('doelpunten voor en tegen, in de Eredivisie</caption>')
    expect(table({ choice: 'league', competitions: ['Eredivisie', 'Eerste divisie'] })).toContain(
      'doelpunten voor en tegen, in de competitie</caption>',
    )
  })

  it('is a card with seasons but no place at all: no chart, and a line that says so', () => {
    const cards = renderCards({ places: [] })

    expect(cards.chart).not.toContain('hf-bar-chart')
    expect(cards.chart).toContain('<p>De plek kennen we nog niet.</p>')
    expect(cards.table).toContain(
      `<p class="hf-meta hf-text-remark">${links} Winst, gelijk, verlies en doelpunten zijn van alle competities.</p>`,
    )
    expect(cards.table).toContain(dashLine)
  })

  it('says nothing about the place when no season has our row', () => {
    const html = table({ places: places.map((place) => ({ ...place, row: undefined })) })

    expect(html).toContain('zijn van alle competities.</p>')
    expect(html).toContain(dashLine)
    expect(html).not.toContain('De plek is die in de competitie')
  })

  it('links a season to its page Verloop and the current season to the base address', () => {
    const html = table()

    expect(html).toContain('href="/wedstrijden/verloop/2025-26"')
    expect(html).toContain('href="/wedstrijden/verloop/2022-23"')
    expect(html).toContain('href="/wedstrijden/verloop"')
  })

  it('names each card by its heading, with the anchor the page publishes', () => {
    const cards = renderCards()

    expect(cards.chart).toContain('aria-labelledby="onze-plek-per-seizoen"')
    expect(cards.chart).toContain('id="onze-plek-per-seizoen"')
    expect(cards.table).toContain('aria-labelledby="seizoenen-in-cijfers"')
    expect(cards.table).toContain('id="seizoenen-in-cijfers"')
  })
})

describe('the card Seizoenen in cijfers with league results we miss', () => {
  // 2023/24 has 4 of its 34 league matches, 2025/26 has 33, and the season going on has none.
  const gaps = new Map([
    ['2023/24', tally(1, 4, 8)],
    ['2025/26', tally(30, 54, 55)],
  ])
  const first = 'Van 30 van de 34 competitiewedstrijden van 2023/24 kennen we de uitslag niet.'
  const second = 'Van 1 van de 34 competitiewedstrijden van 2025/26 kennen we de uitslag niet.'

  it.each(['all', 'league'] as const)('says per season that is over how many it misses, with %s', (choice) => {
    const html = table({ choice, leagueTallies: gaps })

    expect(html).toContain(`${first} ${second}</p>`)
    expect(html).toContain(dashLine)
    expect(html.match(/kennen we de uitslag niet/g)).toHaveLength(2)
  })

  it('has a dash, not a 0, in a season with league results we miss', () => {
    const none = new Map([...tallies, ['2023/24', { drawn: 0, goalsAgainst: 1, goalsFor: 0, lost: 1, won: 0 }]])
    const rowOf = (html: string) => html.match(/<tr[^>]*>(?:(?!<\/tr>).)*?2023\/24(?:(?!<\/tr>).)*<\/tr>/s)![0]

    expect(rowOf(table({ leagueTallies: gaps, tallies: none }))).toContain('niet bekend')
    expect(rowOf(table({ tallies: none }))).not.toContain('niet bekend')
  })

  it.each(['cup', 'europe', 'playoffs'] as const)('says nothing of it with %s', (choice) => {
    expect(table({ choice, leagueTallies: gaps })).not.toContain('kennen we de uitslag niet')
  })

  it('says nothing of a complete season, the season going on and a season without a table', () => {
    // The season going on has no results here, and 2024/25 has no table.
    const leagueTallies = new Map([...complete].filter(([season]) => !['2024/25', '2026/27'].includes(season)))

    expect(table({ leagueTallies })).not.toContain('kennen we de uitslag niet')
  })

  it('says every match of a season that is in the table is missing when there is no league result', () => {
    expect(table({ leagueTallies: new Map() })).toContain(
      'Van 34 van de 34 competitiewedstrijden van 2023/24 kennen we de uitslag niet.',
    )
  })

  it('says nothing of a season that is not in the table', () => {
    expect(table({ leagueTallies: new Map(), seasons: ['2026/27', '2025/26'] })).not.toContain(
      'competitiewedstrijden van 2023/24',
    )
  })

  it('says nothing of a season that only the list page shows', () => {
    // 2023/24 has a table and no result, but stands sixth here.
    const sixth = ['2026/27', '2025/26', '2024/25', '2022/23', '2021/22', '2023/24']

    expect(table({ leagueTallies: new Map(), seasons: sixth })).not.toContain('competitiewedstrijden van 2023/24')
  })
})

describe('the chart of the card Onze plek per seizoen with the head coaches', () => {
  /** A place for every season from 1990/91 to 2026/27, as the card has them on Historie. */
  const allPlaces: FinalPlace[] = Array.from({ length: 37 }, (_, index) => ({
    now: index === 36,
    row: row(1 + (index % 12)),
    season: `${1990 + index}/${String(91 + index).slice(-2)}`,
  }))
  const html = (coaches: PublicStaff[] = realCoaches) => renderCards({ places: allPlaces }, coaches).chart

  it('slices the chart into the 18 periods, with a name for each on the wide chart', () => {
    const chart = html()

    expect(chart.match(/class="hf-bar-chart-slice[ "]/g)).toHaveLength(18)
    expect(chart.match(/class="hf-bar-chart-name[ "]/g)).toHaveLength(18)
    expect(chart.match(/hf-bar-chart-name-apart/g)).toHaveLength(5)
  })

  it('leaves the names out of the chart that do not fit, on the steps where they do not', () => {
    // Eight names go on a phone of 320 pixels and two on a tablet, as the classes of their step
    // say. The current head coach, the last, has a name on every step.
    expect(html().match(/hf-bar-chart-name-off-from12/g)).toHaveLength(8)
    expect(html().match(/hf-bar-chart-name-off-from32/g)).toHaveLength(2)
    expect(html()).not.toContain('hf-bar-chart-name-off-from56')
    expect(html().match(/class="hf-bar-chart-name[^"]*"[^>]*>Veldman</g)).toHaveLength(1)
    expect(html().match(/class="(hf-bar-chart-name[^"]*)"[^>]*>Veldman</)![0]).not.toMatch(/-off-/)
  })

  it('says what the slices are, then has the fold, then the sentences that were there', () => {
    const chart = html()
    const sentence = '<p class="hf-meta">De vlakken zijn de hoofdtrainers. <em>Cursief</em> is interim.</p>'
    const fold = chart.indexOf('<details')

    expect(chart).toContain(sentence)
    expect(chart.indexOf(sentence)).toBeGreaterThan(chart.indexOf('hf-bar-chart-title'))
    expect(chart.indexOf(sentence)).toBeLessThan(fold)
    expect(fold).toBeLessThan(chart.indexOf('Naar Seizoenen in cijfers'))
  })

  it('has the fold closed, with the number of head coaches from the data', () => {
    const chart = html()

    expect(chart).toMatch(/<details class="hf-disclosure"><summary>De 18 hoofdtrainers met hun periode/)
    expect(html(realCoaches.slice(0, 3))).toContain('De 3 hoofdtrainers met hun periode')
    expect(html(realCoaches.slice(0, 7))).toContain('Toon alle 7 hoofdtrainers')
    // Five or fewer need no button.
    expect(html(realCoaches.slice(0, 3))).not.toContain('Toon alle')
  })

  it('lists every head coach with the period, the newest first, interim in front where it is one', () => {
    const items = [...html().matchAll(/<li class="hf-player-list-row">(.*?)<\/li>/g)].map(([, item]) =>
      item!.replaceAll(/<[^>]*>/g, '|').replaceAll(/\|+/g, '|'),
    )

    expect(items).toHaveLength(18)
    expect(items[0]).toBe('|Robin| |Veldman|mrt 2025 – nu|')
    expect(items[1]).toBe('|Henk| |Brugge|interim |·| feb 2025 – mrt 2025|')
    expect(items.at(-1)).toBe('|Fritz| |Korbach|jul 1990 – okt 1992|')
    // A name that the chart leaves out on a phone is in the list.
    expect(items.some((item) => item.includes('Olde Riekerink|2018 – apr 2019'))).toBe(true)
    expect(items.some((item) => item.includes('Tobiassen|interim |·| feb 2022 – jun 2022'))).toBe(true)
  })

  it('has every name that the chart leaves out on some width in the list', () => {
    const left = nameRowsOf(coachSlicesOf(realCoaches, '1990/91', now), 37).flatMap(({ name, places }) =>
      Object.values(places).includes(null) ? [name.toLowerCase()] : [],
    )
    const listed = [...html().matchAll(/hf-player-name-surname">([^<]+)</g)].map(([, name]) => name!.toLowerCase())

    expect(left.length).toBeGreaterThan(0)

    for (const name of left) {
      expect(listed).toContain(name)
    }
  })

  it('shows five head coaches on a phone with a button under them, and every one without script', () => {
    const chart = html()

    expect(chart).toContain('nth-child(n + 6)')
    expect(chart).toContain('@container hf-show-all (inline-size < 32rem)')
    expect(chart).toContain('Toon alle 18 hoofdtrainers')
    expect(chart).toContain('class="hf-player-list hf-player-list-three"')
  })

  it('is the chart as it was, without slices, names or fold, when there is no head coach', () => {
    const chart = html([])

    expect(chart).toContain('hf-bar-chart')
    expect(chart).not.toContain('hf-bar-chart-slice')
    expect(chart).not.toContain('hf-bar-chart-name')
    expect(chart).not.toContain('<details')
    expect(chart).not.toContain('De vlakken')
    expect(chart).toContain('Alleen de competitie, ook bij een andere keuze')
  })

  it('has no chart, no sentence and no fold when we do not know the place yet', () => {
    const chart = renderCards({ places: [] }, realCoaches).chart

    expect(chart).toContain('De plek kennen we nog niet.')
    expect(chart).not.toContain('<details')
    expect(chart).not.toContain('De vlakken')
  })
})
