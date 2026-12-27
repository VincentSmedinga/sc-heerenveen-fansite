import { render, screen, within } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { Disclosure } from '../disclosure/Disclosure'
import { Tag } from '../tag/Tag'
import { StreakTable, type StreakTableRow } from './StreakTable'

const rows: StreakTableRow[] = [
  {
    content: (
      <Disclosure appearance="plain" summary="De 9 wedstrijden">
        Een lijst
      </Disclosure>
    ),
    figure: 9,
    header: '19 sep 2026 tot 7 nov 2026',
    label: <Tag tone="open">Loopt nog</Tag>,
    meta: 'Seizoen 2026/27.',
  },
  { figure: 7, header: '12 jul 1997 tot 30 aug 1997', meta: 'Seizoen 1997/98.' },
  { figure: 7, header: '2 okt 1999 tot 6 nov 1999' },
]

const renderTable = () =>
  render(<StreakTable caption="De langste reeksen zeges" columns={['Op rij', 'Wanneer']} rows={rows} />)

describe('StreakTable', () => {
  it('is a table with a caption for a screen reader only', () => {
    renderTable()
    const caption = screen.getByRole('table', { name: 'De langste reeksen zeges' }).querySelector('caption')

    expect(caption?.className).toBe('hf-visually-hidden')
  })

  it('has the column headers, for a screen reader only', () => {
    const { container } = renderTable()

    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual(['Op rij', 'Wanneer'])
    expect(container.querySelector('thead')?.className).toBe('hf-visually-hidden')
  })

  it('has the number in the first column and the header with scope row in the second', () => {
    const { container } = renderTable()
    const first = container.querySelector('tbody tr')

    expect(first?.children[0]?.tagName).toBe('TD')
    expect(first?.children[0]?.textContent).toBe('9')
    expect(first?.children[1]?.tagName).toBe('TH')
    expect(first?.children[1]?.getAttribute('scope')).toBe('row')
  })

  it('names the row by the header and the label alone', () => {
    renderTable()

    expect(screen.getAllByRole('rowheader').map((header) => header.textContent)).toEqual([
      '19 sep 2026 tot 7 nov 2026, Loopt nog',
      '12 jul 1997 tot 30 aug 1997',
      '2 okt 1999 tot 6 nov 1999',
    ])
  })

  it('keeps the grey line and the content out of the row header, in a second row that the number spans', () => {
    const { container } = renderTable()
    const series = container.querySelectorAll('tbody')[0]!
    const [head, more] = series.querySelectorAll('tr')
    const header = within(head!).getByRole('rowheader')

    expect(header.textContent).not.toContain('Seizoen')
    expect(within(header).queryByRole('group')).toBeNull()
    expect(header.querySelector('summary')).toBeNull()
    expect(head?.querySelector('td')?.getAttribute('rowspan')).toBe('2')
    expect(more?.querySelector('th')).toBeNull()
    expect(more?.textContent).toContain('Seizoen 2026/27.')
    expect(more?.querySelector('summary')?.textContent).toBe('De 9 wedstrijden')
  })

  it('has one row for a series without a grey line or content', () => {
    const { container } = renderTable()
    const last = container.querySelectorAll('tbody')[2]!

    expect(last.querySelectorAll('tr')).toHaveLength(1)
    expect(last.querySelector('td')?.hasAttribute('rowspan')).toBe(false)
  })

  it('shows the rows in the order they are given, a tbody for each series', () => {
    const { container } = renderTable()

    expect([...container.querySelectorAll('tbody')].map((body) => body.querySelector('td')?.textContent)).toEqual([
      '9',
      '7',
      '7',
    ])
  })

  it('has no sorting buttons', () => {
    renderTable()

    expect(within(screen.getByRole('table')).queryAllByRole('button')).toHaveLength(0)
  })
})

describe('the CSS of StreakTable', () => {
  // jsdom doesn't apply rules in a cascade layer, so the test reads the text, without comments.
  const css = readFileSync(join(import.meta.dirname, 'streak-table.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const block = (selector: string) => {
    const start = css.indexOf(`${selector} {`)

    return css.slice(start, css.indexOf('}', start))
  }

  it('draws the line above each series, not between the two rows of one', () => {
    expect(block('.hf-streak-table tbody')).toContain('border-block-start: 1px solid')
    expect(block('.hf-streak-table tbody tr')).toContain('border-block-start: 0;')
  })

  it('breaks a long word in the second column, so the two columns stay side by side', () => {
    const rule = css.slice(css.indexOf('.hf-streak-table-header,'))

    expect(rule.slice(0, rule.indexOf('}'))).toContain('overflow-wrap: anywhere;')
    expect(block('.hf-streak-table-figure')).toContain('min-inline-size: 0;')
  })

  it('keeps no room at the outer sides of a narrow table, so a word breaks with a hyphen first (#2016)', () => {
    expect(block('.hf-streak-table')).toContain('container: hf-streak-table / inline-size;')

    const narrow = css.slice(css.indexOf('@container hf-streak-table (inline-size < 10em)'))

    expect(narrow).toMatch(/\.hf-streak-table-header \{[^}]*padding-inline: 0;/)
    expect(narrow).toMatch(
      /\.hf-streak-table-more > td > \.hf-meta \{\s*margin-inline-end: calc\(-1 \* var\(--hf-space-xs\)\);/,
    )
  })

  it('puts the number above its series in a narrow table, out of its column (#2794)', () => {
    const narrow = css.slice(css.indexOf('@container hf-streak-table (inline-size < 10em)'))

    expect(narrow).toMatch(/\.hf-streak-table-figure \{\s*inline-size: 0;\s*padding-inline: 0;\s*position: relative;/)
    expect(narrow).toMatch(/\.hf-streak-table-number \{[^}]*position: absolute;/)
    // The table stays a table: no cell or row changes its display.
    expect(narrow.slice(0, narrow.indexOf('.hf-disclosure'))).not.toContain('display:')
  })

  it('keeps the room beside the button under the header, for its focus ring', () => {
    expect(css).not.toMatch(/hf-streak-table-more > td[,\s]*\{[^}]*padding-inline-end: 0/)
  })

  it('lets the label wrap under the header when the column is narrow', () => {
    expect(block('.hf-streak-table-header-line')).toContain('flex-wrap: wrap;')
  })

  it('makes the number bold in the colour of the headings, and the header ordinary text', () => {
    expect(block('.hf-streak-table-figure')).toContain('color: var(--hf-colour-text-heading);')
    expect(block('.hf-streak-table-figure')).toContain('font-weight: var(--hf-figure-font-weight);')
    expect(block('.hf-streak-table-header')).toContain('font-weight: var(--hf-body-font-weight);')
  })
})
