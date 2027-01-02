import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { GoalsInAMatchCard } from './GoalsInAMatchCard'
import { matchData } from './test-matches'
import { withoutIcons } from './without-icons'

const [first] = matchData.matches
const played = (goalsFor: number, goalsAgainst: number, values: Partial<PublicMatch> = {}) =>
  ({
    ...first!,
    competition: 'Eredivisie',
    goalsAgainst,
    goalsFor,
    status: 'played',
    ...values,
  }) as PublicMatch

const html = (element: Parameters<typeof renderToStaticMarkup>[0]) => withoutIcons(renderToStaticMarkup(element))
const plain = (markup: string) => markup.replaceAll(/<[^>]*>/g, ' ').replaceAll(/\s+/g, ' ')

const matches = [played(0, 0), played(0, 2), played(1, 0), played(2, 1), played(5, 0)]

describe('the card Doelpunten in een wedstrijd', () => {
  it('has the heading and the anchor, and the order chart, legend, sentence, table', () => {
    const card = html(<GoalsInAMatchCard competition="all" matches={matches} />)

    expect(card).toContain('id="doelpunten-in-een-wedstrijd"')
    expect(card).toContain('>Doelpunten in een wedstrijd</a>')
    expect(card).toContain('<div class="hf-bar-chart-with-table">')

    const order = ['hf-bar-chart ', 'hf-bar-chart-keys', 'scoorden we niet', '<table'].map((part) => card.indexOf(part))

    expect(order.every((at) => at > 0)).toBe(true)
    expect(order).toEqual([...order].sort((a, b) => a - b))
  })

  it('has a chart of five places with two bars each, hidden from a screen reader, and its table as text', () => {
    const card = html(<GoalsInAMatchCard competition="all" matches={matches} />)
    const chart = card.slice(
      card.indexOf('<div aria-hidden="true" class="hf-bar-chart'),
      card.indexOf('<div class="hf-table-container'),
    )

    expect(chart.match(/hf-bar-chart-slot-pair/g)).toHaveLength(5)
    expect(chart.match(/class="hf-bar-chart-bar [^"]*hf-chart-tone-plain/g)).toHaveLength(5)
    expect(chart.match(/class="hf-bar-chart-bar [^"]*hf-chart-tone-negative/g)).toHaveLength(5)
    expect(chart).toContain('Aantal doelpunten')
    expect(chart).toContain('<span class="hf-bar-chart-text-short">4+</span>')
    expect(chart).toContain('<span class="hf-bar-chart-text-long">4 of meer</span>')
    expect(chart).not.toMatch(/tabindex|<button|<input/)
    expect(chart).not.toContain('<a ')
  })

  it('puts Voor left of Tegen on every place, with the value above each bar', () => {
    const card = html(<GoalsInAMatchCard competition="all" matches={matches} />)
    const pairs = [...card.matchAll(/<div class="hf-bar-chart-slot hf-bar-chart-slot-pair">(.*?)<\/div>/g)].map(
      ([, pair]) => [
        ...(pair ?? '').matchAll(/hf-chart-tone-(\w+)[^>]*><span class="hf-bar-chart-bar-label[^"]*">(\d+)</g),
      ],
    )

    // The matches scored 0, 0, 1, 2 and 5 goals, and conceded 0, 2, 0, 1 and 0.
    expect(pairs.map((pair) => pair.map(([, tone, value]) => `${tone} ${value}`))).toEqual([
      ['plain 2', 'negative 3'],
      ['plain 1', 'negative 1'],
      ['plain 1', 'negative 1'],
      ['plain 0', 'negative 0'],
      ['plain 1', 'negative 0'],
    ])
  })

  it('has a table with the caption, the places as row headers, and the squares of the legend in the headers', () => {
    const card = html(<GoalsInAMatchCard competition="all" matches={matches} />)
    const table = card.slice(card.indexOf('<table'), card.indexOf('</table>'))

    expect(table).toContain(
      '<caption class="hf-visually-hidden">Aantal wedstrijden met 0, 1, 2, 3 of 4 en meer doelpunten voor en tegen</caption>',
    )
    expect(
      [...table.matchAll(/<th[^>]*scope="col"[^>]*>(.*?)<\/th>/g)].map(([, header]) => plain(header ?? '').trim()),
    ).toEqual(['Doel\u00adpunten', 'V Voor', 'T Tegen'])
    expect([...table.matchAll(/<th scope="row">([^<]+)<\/th>/g)].map(([, header]) => header)).toEqual([
      '0',
      '1',
      '2',
      '3',
      '4 of meer',
    ])
    // The legend under the chart and the headers have the same two squares.
    expect(card.match(/class="hf-bar-chart-swatch hf-bar-chart-swatch-lettered hf-chart-tone-plain"/g)).toHaveLength(2)
    expect(card.match(/class="hf-bar-chart-swatch hf-bar-chart-swatch-lettered hf-chart-tone-negative"/g)).toHaveLength(
      2,
    )
    expect(table.match(/class="hf-bar-chart-swatch /g)).toHaveLength(2)
    // The table is always open and does not sort.
    expect(table).not.toContain('<button')
    expect(card).not.toContain('Toon tabel')
  })

  it('has the numbers of the table of the matches that are counted', () => {
    const card = html(<GoalsInAMatchCard competition="all" matches={matches} />)
    const rows = [...card.matchAll(/<tr>(<th scope="row">.*?)<\/tr>/g)].map(([, row]) => plain(row ?? '').trim())

    expect(rows).toEqual(['0 2 3', '1 1 1', '2 1 1', '3 0 0', '4 of meer 1 0'])
  })

  it('says in how many matches we did not score and in how many we kept a clean sheet', () => {
    const card = html(<GoalsInAMatchCard competition="all" matches={matches} />)

    expect(plain(card)).toContain('In 2 wedstrijden scoorden we niet. In 3 wedstrijden hielden we de nul.')
    expect(card).toContain('<strong')
  })

  it('writes one match in the singular', () => {
    const card = html(<GoalsInAMatchCard competition="all" matches={[played(0, 0), played(2, 1)]} />)

    expect(plain(card)).toContain('In 1 wedstrijd scoorden we niet. In 1 wedstrijd hielden we de nul.')
  })

  it('says that it never happened when there is no such match', () => {
    const card = html(<GoalsInAMatchCard competition="all" matches={[played(2, 1), played(1, 3)]} />)

    expect(plain(card)).toContain('We scoorden in elke wedstrijd. We hielden niet één keer de nul.')
    expect(plain(card)).not.toContain('In 0 wedstrijden')
  })

  it('writes numbers of a thousand and more with a point', () => {
    const many = Array.from({ length: 1234 }, () => played(0, 0))

    expect(plain(html(<GoalsInAMatchCard competition="all" matches={many} />))).toContain(
      'In 1.234 wedstrijden scoorden we niet. In 1.234 wedstrijden hielden we de nul.',
    )
  })

  it('follows the choice of the competition', () => {
    const mixed = [played(0, 0), played(3, 0, { competition: 'KNVB Beker' })]

    expect(plain(html(<GoalsInAMatchCard competition="league" matches={mixed} />))).toContain(
      'In 1 wedstrijd scoorden we niet.',
    )
    expect(plain(html(<GoalsInAMatchCard competition="cup" matches={mixed} />))).toContain(
      'We scoorden in elke wedstrijd.',
    )
  })

  it('has the scale follow the data: the lines of a season of 12 are at 4, 8 and 12', () => {
    const season = [...Array.from({ length: 12 }, () => played(1, 0)), ...Array.from({ length: 3 }, () => played(2, 2))]
    const card = html(<GoalsInAMatchCard competition="all" matches={season} />)

    expect(card.match(/hf-bar-chart-scale-number/g)).toHaveLength(4)
    expect([...card.matchAll(/class="hf-bar-chart-scale-number"[^>]*>([^<]+)</g)].map(([, text]) => text)).toEqual([
      '0',
      '4',
      '8',
      '12',
    ])
  })

  it('is a card with a button for an image, with the season on it for a season that is over', () => {
    expect(html(<GoalsInAMatchCard competition="all" matches={matches} season="2025/26" />)).toContain(
      'hf-card-shareable',
    )
  })

  it('has no card without a played match with a result', () => {
    const none = [played(0, 0, { goalsAgainst: null, goalsFor: null }), played(1, 0, { status: 'scheduled' })]

    expect(html(<GoalsInAMatchCard competition="all" matches={none} />)).toBe('')
    expect(html(<GoalsInAMatchCard competition="all" matches={[]} />)).toBe('')
  })
})
