import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { DataTable } from './DataTable'
import { stackWidth, stackWidths } from './stackedRows'

const columns = [{ name: 'Speler' }, { key: true, name: 'Gem' }, { name: 'Cijfers' }]
const row = (header: string, average: string, count: number) => ({
  cells: [average, count],
  header,
  words: [`gemiddeld ${average}`, `${count} cijfers`],
})

const render = (props: object) =>
  renderToStaticMarkup(
    <DataTable
      caption="Cijfers per speler"
      columns={columns}
      rows={[row('Jelle de Boer', '6,4', 29)]}
      sortable={false}
      stack
      {...props}
    />,
  )

describe('the width a table with stack needs', () => {
  it('grows with the longest word of the names', () => {
    const short = stackWidth(columns, [row('Jan de Boer', '6,4', 29)])
    const long = stackWidth(columns, [row('Jan Vandenbroucke', '6,4', 29)])

    expect(long).toBeGreaterThan(short ?? 0)
  })

  it('counts the words of a text one by one, and a part before a hyphen', () => {
    const whole = stackWidth(columns, [row('Hooghiemstravandenbroucke', '6,4', 29)])
    const parts = stackWidth(columns, [row('Hooghiemstra-Vandenbroucke', 'nog te weinig cijfers', 3)])

    expect(parts).toBeLessThan(whole ?? stackWidths.to + 1)
  })

  it('counts the mark beside the second line with its first word', () => {
    const names = (marked: boolean) => [
      { ...row('Jan de Boer', '6,4', 29), secondary: 'Uitblinker', ...(marked && { secondaryMark: <svg /> }) },
    ]

    expect(stackWidth(columns, names(true))).toBeGreaterThan(stackWidth(columns, names(false)) ?? 0)
  })

  it('has no width for a table that is wider than the widest place we ask about', () => {
    expect(stackWidth(columns, [row('W'.repeat(40), '6,4', 29)])).toBeUndefined()
  })
})

describe('a table with stack', () => {
  it('has the mark before the second line, in the table and in the list', () => {
    const html = render({
      rows: [{ ...row('Jelle', '6,4', 29), secondary: 'Uitblinker', secondaryMark: <svg className="mark" /> }],
    })

    expect(html.match(/<span class="hf-data-table-marked"><svg class="mark"><\/svg>Uitblinker<\/span>/g)).toHaveLength(
      2,
    )
  })

  it('has the table and a list with the words of each row, with the class of its width', () => {
    const html = render({})

    expect(html).toMatch(/class="hf-data-table-stack hf-data-table-stack-\d+"/)
    expect(html).toContain('<table')
    expect(html).toContain('<ul aria-label="Cijfers per speler"')
    expect(html).toContain('<span>gemiddeld 6,4</span><span>29 cijfers</span>')
  })

  it.each([
    ['sorts', { sortable: true }],
    ['has row numbers', { rowNumbers: true }],
    ['has others', { others: 'en 2 andere' }],
    ['has a row without words', { rows: [{ cells: ['6,4', 29], header: 'Jelle' }] }],
    ['has a link', { rows: [{ ...row('Jelle', '6,4', 29), href: '/spelers/jelle' }] }],
    ['has a highlight', { rows: [{ ...row('Jelle', '6,4', 29), highlight: true }] }],
    ['has a note', { rows: [{ ...row('Jelle', '6,4', 29), note: 'deze speler' }] }],
    ['has words after a name', { rows: [{ ...row('Jelle', '6,4', 29), aside: 'nr. 8' }] }],
    [
      'has a footnote on a cell',
      { rows: [{ ...row('Jelle', '6,4', 29), cells: [{ footnote: 'geschat', text: '6,4' }, 29] }] },
    ],
  ])('throws when it %s', (_, props) => {
    expect(() => render(props)).toThrow('A table with stack')
  })
})
