import { fireEvent, screen, within } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { render } from '../../test-dots'
import { tableColumns } from '../table-columns'
import { DataTable, type DataTableProps } from './DataTable'

const props = {
  caption: 'Bezoekers per dag, de laatste twee dagen',
  columns: ['Dag', 'Unieke bezoekers', 'Weergaven'],
  rows: [
    { cells: [1234, 5678], header: 'ma 26 okt 2026' },
    { cells: [0, 12], header: 'zo 25 okt 2026' },
  ],
}

describe('DataTable', () => {
  it('is a real table with a caption that names it, for a screen reader only', () => {
    render(<DataTable {...props} />)

    expect(screen.getByRole('table', { name: props.caption })).toBeTruthy()
    expect(document.querySelector('caption')?.className).toBe('hf-visually-hidden')
  })

  it('draws a legend under the table, in the style of the other legends, and describes the table with it', () => {
    render(<DataTable {...props} legend="Dag: de dag van het meetpunt." />)

    const table = screen.getByRole('table', { name: props.caption })
    const legend = screen.getByText('Dag: de dag van het meetpunt.')

    expect(legend.className).toBe('hf-meta hf-bar-legend')
    expect(table.closest('div')?.nextElementSibling).toBe(legend)
    expect(table.getAttribute('aria-describedby')).toBe(legend.id)
  })

  it('has no legend and no description when it is not given a legend', () => {
    render(<DataTable {...props} />)

    expect(screen.getByRole('table').hasAttribute('aria-describedby')).toBe(false)
    expect(document.querySelector('.hf-bar-legend')).toBeNull()
  })

  it('has a column header with scope for every column and a row header with scope for every row', () => {
    render(<DataTable {...props} />)

    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual(props.columns)
    expect(document.querySelectorAll('thead th[scope="col"]')).toHaveLength(3)
    expect(screen.getAllByRole('rowheader').map((header) => header.textContent)).toEqual([
      'ma 26 okt 2026',
      'zo 25 okt 2026',
    ])
    expect(document.querySelectorAll('tbody th[scope="row"]')).toHaveLength(2)
  })

  it('writes a number the Dutch way and aligns the numbers to the end, but not the first column', () => {
    render(<DataTable {...props} />)

    const [first, second] = screen.getAllByRole('row').slice(1)

    expect(
      within(first as HTMLElement)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['1.234', '5.678'])
    expect(
      within(second as HTMLElement)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['0', '12'])
    expect(document.querySelector('thead th:first-child')?.className).toBe('')
    expect(document.querySelectorAll('.hf-numeric')).toHaveLength(2 + 4)
  })

  it('shows text in a cell as it is', () => {
    render(<DataTable {...props} rows={[{ cells: ['n.v.t.', 3], header: 'Een rij' }]} />)

    expect(screen.getByRole('cell', { name: 'n.v.t.' })).toBeTruthy()
  })

  it('puts words after the row header on its line, and marks the total row', () => {
    const { container } = render(
      <DataTable
        caption="Seizoenen"
        columns={['Seizoen', 'Wedstrijden']}
        rows={[
          { aside: 'nr. 35', cells: [28], header: '2025/26' },
          { cells: [28], header: 'Totaal', total: true },
        ]}
        sortable={false}
      />,
    )
    const [season, total] = [...container.querySelectorAll('tbody tr')] as HTMLElement[]

    expect(season?.querySelector('th .hf-data-table-aside')?.textContent).toBe('nr. 35')
    expect(season?.querySelector('th')?.textContent).toBe('2025/26 nr. 35')
    expect(season?.className).toBe('')
    expect(total?.className).toBe('hf-data-table-total')
  })

  it('marks the total row of a table with text, which then cannot sort (#2747)', () => {
    const table = (sortable: boolean) => (
      <DataTable
        appearance="text"
        caption="Jouw vier"
        columns={['Speler', 'Punten']}
        rows={[{ cells: ['10'], header: 'Totaal', total: true }]}
        sortable={sortable}
      />
    )
    const { container } = render(table(false))

    expect(container.querySelector('tbody tr')?.className).toBe('hf-data-table-total')
    expect(() => renderToStaticMarkup(table(true))).toThrow('cannot sort')
  })

  it('gives the first header an element of its own beside a column with a hidden header (#2747)', () => {
    const rows = [{ cells: [3], header: '1–0' }]
    const { container, rerender } = render(
      <DataTable caption="Uitslagen" columns={['Winst', { hidden: true, name: 'keer' }]} rows={rows} />,
    )

    expect(container.querySelector('thead th:first-child .hf-data-table-heading')?.textContent).toBe('Winst')

    rerender(<DataTable caption="Uitslagen" columns={['Uitslag', 'Aantal']} rows={rows} />)

    expect(container.querySelector('.hf-data-table-heading')).toBeNull()
  })

  it('shows a gap as a sign that a screen reader reads as the words of its header', () => {
    const { container } = render(
      <DataTable
        caption="Seizoenen"
        columns={['Seizoen', 'Wedstrijden']}
        rows={[
          { cells: [28], header: '2025/26' },
          { cells: [], gap: true, header: 'niet bij sc Heerenveen' },
          { cells: [], gap: true, header: 'niet bij sc Heerenveen' },
          { cells: [30], header: '2020/21' },
        ]}
        sortable={false}
      />,
    )
    const gaps = [...container.querySelectorAll('tbody tr.hf-data-table-gap')]

    expect(gaps).toHaveLength(2)
    expect(gaps[0]?.querySelector('th [aria-hidden="true"]')?.textContent).toBe('⋮')
    expect(gaps[0]?.querySelector('th .hf-visually-hidden')?.textContent).toBe('niet bij sc Heerenveen')
    expect(gaps[0]?.querySelectorAll('td')).toHaveLength(1)
  })

  it('shows a gap in a table with text as a sign that a screen reader reads as the words of its header', () => {
    const { container } = render(
      <DataTable
        appearance="text"
        caption="Europese seizoenen"
        columns={['Seizoen', 'Toernooi', { fold: true, name: 'Hoe ver' }]}
        rows={[
          { cells: ['Europa League', 'Groepsfase'], header: '2025/26' },
          { cells: [], gap: true, header: 'geen Europees voetbal in 2024/25' },
          { cells: [], gap: true, header: 'geen Europees voetbal in 2022/23' },
          { cells: ['Europa League', 'Voorronde'], header: '2023/24' },
        ]}
        sortable={false}
      />,
    )
    const gaps = [...container.querySelectorAll('tbody tr.hf-data-table-gap')]

    expect(gaps).toHaveLength(2)
    expect(gaps[0]?.querySelector('th [aria-hidden="true"]')?.textContent).toBe('⋮')
    expect(gaps[0]?.querySelector('th .hf-visually-hidden')?.textContent).toBe('geen Europees voetbal in 2024/25')
    // An empty cell for each column, and the one of a folding column folds with it.
    expect([...(gaps[0]?.querySelectorAll('td') ?? [])].map((cell) => cell.className)).toEqual([
      '',
      'hf-data-table-fold-column',
    ])
  })

  it('throws for a table with text and a gap that sorts', () => {
    expect(() =>
      renderToStaticMarkup(
        <DataTable
          appearance="text"
          caption="Europese seizoenen"
          columns={['Seizoen', 'Toernooi']}
          rows={[
            { cells: ['Europa League'], header: '2025/26' },
            { cells: [], gap: true, header: 'geen Europees voetbal in 2024/25' },
          ]}
        />,
      ),
    ).toThrow('A table with a position, a total row or a gap row cannot sort')
  })

  it('shows an abbreviation as the column header and gives a screen reader the whole word', () => {
    render(
      <DataTable
        caption="Uitslagen"
        columns={['Stand', { abbreviation: 'G', name: 'gelijk' }, 'Punten']}
        rows={[{ cells: [2, 7], header: 'Voor' }]}
      />,
    )

    const header = screen.getAllByRole('columnheader')[1] as HTMLElement

    expect(header.querySelector('abbr')?.getAttribute('title')).toBe('Gelijk')
    expect(header.querySelector('[aria-hidden="true"]')?.textContent).toBe('G')
    expect(header.querySelector('.hf-visually-hidden')?.textContent).toBe('gelijk')
    expect(screen.getByRole('columnheader', { name: 'gelijk' })).toBeTruthy()
    expect(header.getAttribute('scope')).toBe('col')
    expect(header.className).toBe('hf-numeric')
  })

  it('shows the icon of a column of tableColumns and gives a screen reader the whole word', () => {
    render(
      <DataTable
        caption="Uitslagen"
        columns={['Stand', tableColumns.drawn, tableColumns.goalDifference]}
        rows={[{ cells: [2, 7], header: 'Voor' }]}
        sortable={false}
      />,
    )

    const header = screen.getAllByRole('columnheader')[1] as HTMLElement

    expect(header.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
    expect(header.querySelector('span[title]')?.getAttribute('title')).toBe('Gelijk')
    expect(header.querySelector('.hf-visually-hidden')?.textContent).toBe('gelijk')
    expect(header.textContent).toBe('gelijk')
    expect(screen.getByRole('columnheader', { name: 'gelijk' })).toBeTruthy()
    expect(screen.getByRole('columnheader', { name: 'doelsaldo' })).toBeTruthy()
    expect(header.className).toBe('hf-numeric')
  })

  it('shows the icon beside the whole word in a table with text, and the word is cut by the container query', () => {
    render(
      <DataTable
        appearance="text"
        caption="Uitslagen"
        columns={['Wedstrijd', tableColumns.played]}
        rows={[{ cells: ['2'], header: 'Voor' }]}
        sortable={false}
      />,
    )

    const header = screen.getAllByRole('columnheader')[1] as HTMLElement

    expect(header.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(1)
    expect(header.querySelector('.hf-data-table-long')?.textContent).toBe('gespeeld')
    expect(screen.getByRole('columnheader', { name: 'gespeeld' })).toBeTruthy()
    expect(screen.getByRole('table').parentElement?.className).toBe('hf-data-table-fold hf-table-scroll')
  })

  it('puts a marker before the header of a column, and the name stays what a screen reader hears', () => {
    render(
      <DataTable
        caption="Doelpunten"
        columns={[
          'Doelpunten',
          { marker: <span aria-hidden="true" data-testid="swatch" />, name: 'Gemaakt' },
          'Gekregen',
        ]}
        rows={[{ cells: [3, 5], header: '0' }]}
        sortable={false}
      />,
    )

    const header = screen.getByRole('columnheader', { name: 'Gemaakt' })

    expect(header.firstElementChild?.getAttribute('data-testid')).toBe('swatch')
    expect(header.textContent).toBe('Gemaakt')
    expect(screen.getByRole('columnheader', { name: 'Gekregen' }).querySelector('[data-testid]')).toBeNull()
    expect(screen.getByRole('table').className).toContain('hf-data-table-keyed')
  })

  it('has no marker class on a table without a marker in a header', () => {
    render(<DataTable {...props} />)

    expect(screen.getByRole('table').className).not.toContain('hf-data-table-keyed')
  })

  it('shows the text of a column and gives a screen reader its name, with no abbreviation', () => {
    render(
      <DataTable
        caption="Uitslagen"
        columns={[
          { name: 'Winst, 12 keer', shown: 'Winst 12×' },
          { hidden: true, name: 'Keer' },
        ]}
        rows={[{ cells: ['1×'], header: '2–0' }]}
      />,
    )

    const header = screen.getAllByRole('columnheader')[0] as HTMLElement

    expect(header.querySelector('abbr')).toBeNull()
    expect(header.querySelector('[aria-hidden="true"]')?.textContent).toBe('Winst 12×')
    expect(header.querySelector('.hf-visually-hidden')?.textContent).toBe('Winst, 12 keer')
    expect(screen.getByRole('columnheader', { name: 'Winst, 12 keer' })).toBeTruthy()
  })

  it('has the hf-data-table class and passes on other attributes and a class', () => {
    render(<DataTable {...props} className="extra" id="tabel" sortable={false} />)

    expect(screen.getByRole('table').className).toBe('hf-data-table extra')
    expect(screen.getByRole('table').id).toBe('tabel')
  })

  it('keeps a hidden column header for a screen reader, and shows no text for it', () => {
    render(
      <DataTable
        {...props}
        columns={['Winst', { hidden: true, name: 'Keer' }]}
        rows={[{ cells: ['3×'], header: '4–0' }]}
      />,
    )
    const header = screen.getByRole('columnheader', { name: 'Keer' })

    expect(header.querySelector('.hf-visually-hidden')?.textContent).toBe('Keer')
    expect(screen.getByRole('columnheader', { name: 'Winst' }).querySelector('.hf-visually-hidden')).toBeNull()
    expect(screen.getByText('3×')).toBeTruthy()
  })

  it('puts words for a screen reader after the row header', () => {
    render(<DataTable {...props} rows={[{ cells: [2, 1], header: '4–0', note: 'winst' }]} />)
    const header = screen.getByRole('rowheader')

    expect(header.textContent).toBe('4–0, winst')
    expect(header.lastElementChild?.className).toBe('hf-visually-hidden')
  })

  it('makes the row header a link when the row has an href, and leaves the others as text', () => {
    render(
      <DataTable
        {...props}
        rows={[
          { cells: [1, 2], header: 'ma 26 okt 2026', href: '/dag/26' },
          { cells: [3, 4], header: 'zo 25 okt 2026' },
        ]}
      />,
    )

    const [first, second] = screen.getAllByRole('rowheader')

    expect(
      within(first as HTMLElement)
        .getByRole('link', { name: 'ma 26 okt 2026' })
        .getAttribute('href'),
    ).toBe('/dag/26')
    expect(within(second as HTMLElement).queryByRole('link')).toBeNull()
    expect(first?.getAttribute('scope')).toBe('row')
  })
})

describe('a row with an abbreviation', () => {
  it('has the short word for the eye and the whole word for a screen reader (#2976)', () => {
    const { container } = render(
      <DataTable
        caption="Wedstrijden per dag"
        columns={['Dag', 'Wedstrijden']}
        rows={[{ abbreviation: 'wo', cells: [3], header: 'woensdag' }]}
        sortable={false}
      />,
    )

    expect(container.querySelector('.hf-data-table-row-short')?.textContent).toBe('wo')
    expect(container.querySelector('.hf-data-table-row-short')?.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelector('.hf-data-table-row-long')?.textContent).toBe('woensdag')
  })
})

describe('DataTable with text', () => {
  const textProps = {
    appearance: 'text',
    caption: 'Wedstrijden',
    columns: ['Wedstrijd', 'Uitslag', 'Status'],
    rows: [
      {
        cells: ['2 - 1', <a href="#status">Gespeeld</a>],
        header: 'Testclub - FC Voorbeeld',
        href: '#wedstrijd-1',
        secondary: 'zondag 1 november 2026',
      },
      { cells: ['–', 'Gepland'], header: 'Proefstad SV - Testclub' },
    ],
  } as const

  it('puts the hidden text of a row before its header in the link, and shows only the header', () => {
    render(
      <DataTable
        appearance="text"
        caption="Clubtopscorers"
        columns={['Seizoen', 'Speler']}
        rows={[
          { cells: ['Proefman'], header: '2024/25', href: '/2024-25', linkPrefix: 'Doelpunten van' },
          { cells: ['Testdorp'], header: '2023/24', href: '/2023-24' },
        ]}
      />,
    )

    const [first, second] = screen.getAllByRole('link')

    // A screen reader reads the whole text of the link; the screen shows only the season.
    expect(first?.textContent).toBe('Doelpunten van 2024/25')
    expect(first?.querySelector('.hf-visually-hidden')?.textContent).toBe('Doelpunten van ')
    expect(second?.textContent).toBe('2023/24')
    expect(second?.querySelector('.hf-visually-hidden')).toBeNull()
  })

  it('puts the hidden text before the header in the link of a row with numbers too', () => {
    render(
      <DataTable
        caption="Eindstanden"
        columns={['Seizoen', 'Plek']}
        rows={[{ cells: [4], header: '2024/25', href: '/2024-25', linkPrefix: 'Eindstand van' }]}
      />,
    )

    expect(screen.getByRole('link').textContent).toBe('Eindstand van 2024/25')
  })

  it('aligns a column with a bar to the end and puts its header over the number and the bar', () => {
    render(
      <DataTable
        appearance="text"
        caption="Wachttijden"
        columns={['Club', { bar: true, name: 'Dagen' }]}
        rows={[{ cells: [12], header: 'FC Voorbeeld' }]}
      />,
    )

    expect(screen.getByRole('columnheader', { name: 'Dagen' }).className).toBe('hf-numeric')
    expect(screen.getByRole('cell', { name: '12' }).className).toBe('hf-numeric')
    expect(screen.getByRole('columnheader', { name: 'Club' }).className).toBe('')
  })

  it('puts the asterisk of a footnote before the bar of the share of a cell', () => {
    render(
      <DataTable
        appearance="text"
        caption="Topscorers"
        columns={['Seizoen', { bar: 'wide', name: 'Goals' }]}
        rows={[
          { cells: [{ content: 19, footnote: 'Niet alles bekend.', share: 54.29, sortValue: 19 }], header: '2004/05' },
        ]}
      />,
    )

    const cell = screen.getByRole('cell')
    const [number, sign, spoken, bar] = [...cell.childNodes] as [Text, HTMLElement, HTMLElement, HTMLElement]

    expect(cell.childNodes).toHaveLength(4)
    expect(number.textContent).toBe('19')
    expect(sign.textContent).toBe('*')
    expect(spoken.textContent).toBe(', Niet alles bekend.')
    expect(bar.className).toContain('hf-bar')
    expect(bar.getAttribute('aria-hidden')).toBe('true')
    expect(bar.style.getPropertyValue('--hf-bar-share')).toBe('54.29')
    // A column of numbers at every width; only the bars wait for room.
    expect(cell.className).toBe('hf-numeric hf-data-table-bar-wide')
    expect(screen.getByRole('columnheader', { name: 'Goals' }).className).toBe('hf-numeric hf-data-table-bar-wide')
  })

  it('aligns a column with numeric to the end, its header too, and no other column', () => {
    render(
      <DataTable
        appearance="text"
        caption="Scheidsrechters"
        columns={['Scheidsrechter', 'Land', { name: 'Wedstrijden', numeric: true }]}
        rows={[{ cells: ['Testland', 12], header: 'J. Proefman' }]}
      />,
    )

    const [, land, matches] = screen.getAllByRole('columnheader')
    const [country, count] = screen.getAllByRole('cell')

    expect(matches?.className).toBe('hf-numeric')
    expect(count?.className).toBe('hf-numeric')
    expect(land?.className).toBe('')
    expect(country?.className).toBe('')
  })

  it('is a table with the same caption, headers with scope and row headers as the one with numbers', () => {
    render(<DataTable {...textProps} />)

    expect(screen.getByRole('table', { name: 'Wedstrijden' })).toBeTruthy()
    expect(document.querySelectorAll('thead th[scope="col"]')).toHaveLength(3)
    expect(document.querySelectorAll('tbody th[scope="row"]')).toHaveLength(2)
    expect(screen.getByRole('table').className).toBe('hf-data-table hf-data-table-text')
  })

  it('makes the row headers of a quiet column quiet, and no other cell', () => {
    render(
      <DataTable
        appearance="text"
        caption="Wedstrijden"
        columns={[{ name: 'Datum', quiet: true }, 'Speler']}
        rows={[{ cells: ['Proefman'], header: '7 okt 2007' }]}
      />,
    )

    expect(screen.getByRole('rowheader').className).toBe('hf-data-table-quiet')
    expect(screen.getByRole('cell').className).toBe('')
    expect(screen.getByRole('columnheader', { name: 'Datum' }).className).toBe('hf-data-table-quiet-head')
  })

  it.each(['numbers', 'text'] as const)('keeps a context row header a row header in a table of %s', (appearance) => {
    const table = (contextRowHeaders: boolean) => (
      <DataTable
        appearance={appearance as 'text'}
        caption="Seizoenen"
        columns={['Seizoen', 'Doelpunten']}
        contextRowHeaders={contextRowHeaders}
        rows={[{ cells: [3], header: '2025/26' }]}
        sortable={false}
      />
    )
    const { rerender } = render(table(false))
    const plain = screen.getByRole('table').innerHTML

    expect(screen.getByRole('table').classList).not.toContain('hf-data-table-context')

    rerender(table(true))

    expect(screen.getByRole('table').classList).toContain('hf-data-table-context')
    // Only the look changes: the markup inside the table stays as it is.
    expect(screen.getByRole('table').innerHTML).toBe(plain)
    expect(screen.getByRole('rowheader').getAttribute('scope')).toBe('row')
  })

  it('gives the cells of the key column of a table with text the class of the key figure', () => {
    render(
      <DataTable
        appearance="text"
        caption="Wedstrijden"
        columns={['Wedstrijd', { key: true, name: 'Gem', numeric: true }]}
        rows={[{ cells: ['7,4'], header: 'Testclub thuis' }]}
        sortable={false}
      />,
    )

    expect(screen.getByRole('cell').classList).toContain('hf-key')
    expect(screen.getByRole('columnheader', { name: 'Gem' }).classList).not.toContain('hf-key')
  })

  it('keeps two rows with the same header apart by their id, also after a sort', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    render(
      <DataTable
        appearance="text"
        caption="Hattricks"
        columns={[{ date: true, name: 'Datum' }, 'Speler']}
        rows={[
          { cells: ['Proefman'], header: '22 apr 2005', id: 'a', sortHeader: '2005-04-22' },
          { cells: ['Testdorp'], header: '22 apr 2005', id: 'b', sortHeader: '2005-04-22' },
          { cells: ['Voorbeeld'], header: '1 mei 2004', id: 'c', sortHeader: '2004-05-01' },
        ]}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Datum' }))

    expect(screen.getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['Voorbeeld', 'Proefman', 'Testdorp'])
    // React warns when two rows have one key.
    expect(errors).not.toHaveBeenCalled()
    errors.mockRestore()
  })

  it('starts every column at the start: no cell is aligned to the end', () => {
    render(<DataTable {...textProps} />)

    expect(document.querySelectorAll('.hf-numeric')).toHaveLength(0)
  })

  it('makes the row header a link and puts the second line of secondary text in the header', () => {
    render(<DataTable {...textProps} />)

    const [first, second] = screen.getAllByRole('rowheader')

    expect(within(first as HTMLElement).getByRole('link', { name: 'Testclub - FC Voorbeeld' })).toBeTruthy()
    expect(first?.querySelector('.hf-data-table-secondary')?.textContent).toBe('zondag 1 november 2026')
    expect(within(second as HTMLElement).queryByRole('link')).toBeNull()
    expect(second?.querySelector('.hf-data-table-secondary')).toBeNull()
  })

  it('draws the dot in a second line of two parts, and says a comma', () => {
    const { container } = render(
      <DataTable
        caption="Trainers"
        columns={['Trainer', 'Wedstrijden']}
        rows={[{ cells: [3], header: 'Robin Veldman', secondary: 'interim · 2025 – nu' }]}
      />,
    )
    const line = container.querySelector('.hf-data-table-secondary')!

    expect([...line.querySelectorAll('.hf-dot-part')].map((part) => part.textContent)).toEqual([
      'interim,',
      '2025 – nu',
    ])
    expect(line.querySelectorAll('.hf-dot')).toHaveLength(1)
  })

  it('shows `display` and a second line in the row header of a table of numbers, and keeps the header as the key', () => {
    render(
      <DataTable
        caption="Trainers"
        columns={['Trainer', 'Wedstrijden']}
        rows={[
          { cells: [3], display: <b>Robin</b>, header: 'Robin Veldman, 2025 – nu', secondary: '2025 – nu' },
          { cells: [5], header: 'Anders' },
        ]}
      />,
    )

    const [first, second] = screen.getAllByRole('rowheader')

    expect(first?.querySelector('b')?.textContent).toBe('Robin')
    expect(first?.textContent).toBe('Robin2025 – nu')
    expect(first?.querySelector('.hf-data-table-secondary')?.textContent).toBe('2025 – nu')
    expect(second?.textContent).toBe('Anders')
  })

  it('takes a link as the second line of a row header of a table of numbers', () => {
    render(
      <DataTable
        caption="Cijfers"
        columns={['Speler', 'Cijfer']}
        rows={[{ cells: [9], header: 'Speler, 2004-11-25', secondary: <a href="#wedstrijd">Testclub thuis</a> }]}
        sortable={false}
      />,
    )

    const line = screen.getByRole('rowheader').querySelector('.hf-data-table-secondary')

    expect(within(line as HTMLElement).getByRole('link', { name: 'Testclub thuis' })).toBeTruthy()
  })

  describe('with a column that folds', () => {
    const foldProps = {
      appearance: 'text',
      caption: 'Wedstrijden',
      columns: ['Wedstrijd', { fold: true, name: 'Datum' }, { fold: true, name: 'Competitie' }, 'Uitslag'],
      rows: [
        { cells: ['1 november', 'Eredivisie', '2 - 1'], header: 'Testclub - FC Voorbeeld', href: '#a' },
        { cells: ['28 oktober', 'KNVB Beker', 3], header: 'Proefstad SV - Testclub' },
      ],
    } as const

    it('puts the table in a container, so the room of the table decides', () => {
      render(<DataTable {...foldProps} />)

      expect(screen.getByRole('table').parentElement?.className).toBe('hf-data-table-fold hf-table-scroll')
      expect(screen.getByRole('table').className).toBe('hf-data-table hf-data-table-text')
    })

    it('marks the header and the cells of the column that folds, and no other', () => {
      render(<DataTable {...foldProps} />)

      const folding = (selector: string) =>
        [...document.querySelectorAll(selector)].map((cell) => cell.classList.contains('hf-data-table-fold-column'))

      expect(folding('thead th')).toEqual([false, true, true, false])
      expect(folding('tbody tr:first-child td')).toEqual([true, true, false])
    })

    it('repeats the folded cells in one line under the row header, in the order of the columns', () => {
      render(<DataTable {...foldProps} />)

      const lines = [...document.querySelectorAll('tbody th .hf-data-table-folded')]

      expect(lines.map((line) => line.textContent)).toEqual(['1 november · Eredivisie', '28 oktober · KNVB Beker'])
      expect(lines[0]?.classList.contains('hf-data-table-secondary')).toBe(true)
    })

    it('keeps the second line of the row as it is, next to the folded one', () => {
      render(
        <DataTable
          {...foldProps}
          rows={[{ cells: ['1 november', 'Eredivisie', '2 - 1'], header: 'Rij', secondary: 'Eigen regel' }]}
        />,
      )

      expect(
        [...document.querySelectorAll('tbody th .hf-data-table-secondary')].map((line) => line.textContent),
      ).toEqual(['Eigen regel', '1 november · Eredivisie'])
    })

    it('shows the folded text of a cell under the name, and its content in the column', () => {
      render(
        <DataTable
          {...foldProps}
          rows={[
            {
              cells: [{ content: '2', folded: 'nr. 2', sortValue: 2 }, 'Eredivisie', '2 - 1'],
              header: 'Rij',
            },
          ]}
        />,
      )

      expect(document.querySelector('.hf-data-table-folded')?.textContent).toBe('nr. 2 · Eredivisie')
      expect(document.querySelector('tbody td')?.textContent).toBe('2')
    })

    it('leaves the folded text of a cell alone in a column that does not fold', () => {
      render(
        <DataTable
          {...foldProps}
          rows={[
            { cells: ['1 november', 'Eredivisie', { content: '3', folded: 'nr. 3', sortValue: 3 }], header: 'Rij' },
          ]}
        />,
      )

      expect(document.querySelector('.hf-data-table-folded')?.textContent).toBe('1 november · Eredivisie')
      expect(screen.getByRole('table').textContent).not.toContain('nr. 3')
    })

    it('changes nothing for a table without a column that folds', () => {
      render(<DataTable {...textProps} />)

      expect(screen.getByRole('table').parentElement?.className).not.toBe('hf-data-table-fold')
      expect(document.querySelector('.hf-data-table-folded')).toBeNull()
      expect(document.querySelector('.hf-data-table-fold-column')).toBeNull()
    })
  })

  describe('with a column of a table of numbers that folds', () => {
    const props = {
      caption: 'Scheidsrechters',
      columns: ['Scheidsrechter', { date: true, fold: true, name: 'Jaren' }, 'Gespeeld'],
      rows: [
        { cells: [{ sortValue: '2019–1992', text: '1992–2019' }, 24], header: 'Piet Proefman' },
        { cells: [{ sortValue: '1998–1994', text: '1994–1998' }, 11], header: 'Kees Kopie' },
        { cells: [{ sortValue: '2019–2012', text: '2012–2019' }, 6], header: 'Joris Voorbeeld' },
      ],
    } satisfies DataTableProps
    const names = () => [...document.querySelectorAll('tbody th')].map((cell) => cell.firstChild?.textContent)

    it('marks the header and the cells of the column, which hold text and not a number', () => {
      render(<DataTable {...props} sortable={false} />)

      const classes = (selector: string) => [...document.querySelectorAll(selector)].map((cell) => cell.className)

      expect(classes('thead th')).toEqual(['', 'hf-data-table-fold-column', 'hf-numeric'])
      expect(classes('tbody tr:first-child td')).toEqual(['hf-data-table-fold-column', 'hf-numeric'])
    })

    it('repeats the text of the cell under the row header', () => {
      render(<DataTable {...props} />)

      const lines = [...document.querySelectorAll('tbody th .hf-data-table-folded')]

      expect(lines.map((line) => line.textContent)).toEqual(['1992–2019', '1994–1998', '2012–2019'])
      expect(lines[0]?.classList.contains('hf-meta')).toBe(true)
    })

    it('sorts a column with a date on its sort values, the oldest first', () => {
      render(<DataTable {...props} />)

      fireEvent.click(screen.getByRole('button', { name: 'Jaren' }))

      // On the sort values, so on the last year: on the text, Piet Proefman would be first.
      expect(names()).toEqual(['Kees Kopie', 'Piet Proefman', 'Joris Voorbeeld'])

      fireEvent.click(screen.getByRole('button', { name: 'Jaren' }))

      expect(names()).toEqual(['Joris Voorbeeld', 'Piet Proefman', 'Kees Kopie'])
    })

    it('puts the arrow after the header, as a column that starts at the start', () => {
      render(<DataTable {...props} />)

      fireEvent.click(screen.getByRole('button', { name: 'Jaren' }))

      expect(screen.getByRole('button', { name: 'Jaren' }).lastElementChild?.getAttribute('class')).toContain('hf-icon')
    })

    it('changes nothing for a table without a column that folds', () => {
      render(<DataTable caption="Zonder" columns={['Naam', 'Gespeeld']} rows={[{ cells: [1], header: 'Rij' }]} />)

      expect(document.querySelector('.hf-data-table-folded')).toBeNull()
      expect(document.querySelector('.hf-data-table-fold-column')).toBeNull()
    })
  })

  it('shows free content in a cell, such as a link, and writes a number the Dutch way', () => {
    render(<DataTable {...textProps} rows={[{ cells: [<a href="#t">Link</a>, 1234], header: 'Rij' }]} />)

    expect(screen.getByRole('cell', { name: 'Link' }).querySelector('a')?.getAttribute('href')).toBe('#t')
    expect(screen.getByRole('cell', { name: '1.234' })).toBeTruthy()
  })

  it('leaves the table of numbers as it was: no text class, and the numbers aligned to the end', () => {
    render(<DataTable {...props} sortable={false} />)

    expect(screen.getByRole('table').className).toBe('hf-data-table')
    expect(document.querySelectorAll('.hf-numeric')).toHaveLength(2 + 4)
    expect(document.querySelector('.hf-data-table-secondary')).toBeNull()
  })

  it('passes on other attributes and a class, and no `appearance` to the element', () => {
    render(<DataTable {...textProps} className="extra" id="tabel" />)

    expect(screen.getByRole('table').className).toBe('hf-data-table hf-data-table-text extra')
    expect(screen.getByRole('table').id).toBe('tabel')
    expect(screen.getByRole('table').hasAttribute('appearance')).toBe(false)
  })
})

describe('DataTable with short signs', () => {
  const html = () =>
    renderToStaticMarkup(
      <DataTable
        appearance="text"
        caption="Gaten"
        columns={['Wedstrijd', { abbreviation: 'D', mark: true, name: 'Doelpunten' }]}
        rows={[
          {
            cells: [
              <DataTable.Mark description="doelpunten zonder speler bij Ajax" href="/gat" key="d">
                2
              </DataTable.Mark>,
            ],
            header: '14 aug',
          },
          { cells: [null], header: '21 aug' },
        ]}
      />,
    )

  it('shows the letter and the word in the header, with the word in the abbr for a screen reader', () => {
    expect(html()).toContain(
      '<th class="hf-data-table-mark-column" scope="col"><abbr title="Doelpunten"><span aria-hidden="true" class="hf-data-table-short">D</span><span class="hf-data-table-long">Doelpunten</span></abbr></th>',
    )
  })

  it('puts the table in a container, so the header can follow its width', () => {
    expect(html()).toMatch(/^<div class="hf-data-table-fold hf-table-scroll"[^>]*><table/)
  })

  it('makes a mark a link named by the sign and its description, and leaves a complete cell empty', () => {
    render(
      <DataTable
        appearance="text"
        caption="Gaten"
        columns={['Wedstrijd', { abbreviation: 'D', mark: true, name: 'Doelpunten' }]}
        rows={[
          {
            cells: [
              <DataTable.Mark description="doelpunten zonder speler bij Ajax" href="/gat" key="d">
                2
              </DataTable.Mark>,
            ],
            header: '14 aug',
          },
          { cells: [null], header: '21 aug' },
        ]}
      />,
    )

    // jsdom drops the space at the start of the hidden words, which a browser keeps.
    expect(screen.getByRole('link', { name: /^2 ?doelpunten zonder speler bij Ajax$/u }).className).toBe(
      'hf-data-table-mark',
    )
    expect(screen.getByRole('columnheader', { name: 'Doelpunten' })).toBeTruthy()
    expect(screen.getAllByRole('cell').at(-1)?.textContent).toBe('')
  })
})

describe('DataTable.Group', () => {
  it('lays out a pair with its own class, and leaves the tables of a group their block to scroll in', () => {
    const table = <DataTable caption="Cijfers" columns={['Helft', 'voor']} rows={[]} sortable={false} />
    const pair = render(<DataTable.Group pair>{table}</DataTable.Group>)
    const plain = render(<DataTable.Group>{table}</DataTable.Group>)

    expect(pair.container.firstElementChild?.classList.contains('hf-data-table-group-pair')).toBe(true)
    expect(pair.container.querySelector('.hf-table-scroll')).not.toBeNull()
    expect(plain.container.firstElementChild?.classList.contains('hf-data-table-group-pair')).toBe(false)
    expect(plain.container.querySelector('.hf-table-scroll')).not.toBeNull()
  })

  it('is a div with the class of the group, and passes other props on', () => {
    const { container } = render(
      <DataTable.Group className="extra" id="tabellen">
        <DataTable {...props} sortable={false} />
      </DataTable.Group>,
    )

    expect(container.firstElementChild?.className).toBe('hf-data-table-group extra')
    expect(container.firstElementChild?.id).toBe('tabellen')
    expect(container.querySelectorAll('table')).toHaveLength(1)
  })

  describe('with a position', () => {
    const ranked = {
      caption: 'De clubs met de meeste punten, van hoog naar laag',
      columns: ['Club', 'P', 'G'],
      rows: [
        { cells: ['2,50', 6], header: 'Testclub', position: 1 },
        { cells: ['2,00', 5], header: 'FC Voorbeeld', position: 2 },
      ],
    }

    it('has a column before the row headers, named plaats for a screen reader, and a place in every row', () => {
      render(<DataTable {...ranked} sortable={false} />)

      expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
        '#plaats',
        'Club',
        'P',
        'G',
      ])
      expect(document.querySelector('thead abbr')?.getAttribute('title')).toBe('Plaats')
      expect([...document.querySelectorAll('tbody td.hf-rank')].map((cell) => cell.textContent)).toEqual(['1', '2'])
      expect(document.querySelector('tbody td.hf-rank')?.className).toBe('hf-numeric hf-rank')
    })

    it('gives the cells of the column with key the class of the key figure and leaves the others', () => {
      render(
        <DataTable
          {...ranked}
          columns={['Club', { ...tableColumns.pointsPerMatch, key: true }, 'G']}
          sortable={false}
        />,
      )

      expect([...document.querySelectorAll('tbody td.hf-key')].map((cell) => cell.textContent)).toEqual([
        '2,50',
        '2,00',
      ])
      expect(document.querySelectorAll('tbody td:not(.hf-rank):not(.hf-key)')).toHaveLength(2)
    })

    it('throws when two columns have key, because a table has at most one key figure', () => {
      const twice = [
        { key: true, name: 'P' },
        { key: true, name: 'G' },
      ]

      expect(() =>
        renderToStaticMarkup(<DataTable {...ranked} columns={['Club', ...twice]} sortable={false} />),
      ).toThrow(/at most one key column.*P, G/u)
    })

    it('shows the number once for a shared place and a sign on the rows after it, heard as the place', () => {
      render(
        <DataTable
          sortable={false}
          {...ranked}
          rows={[
            { cells: ['2,50', 6], header: 'Testclub', position: 1 },
            { cells: ['2,00', 5], header: 'FC Voorbeeld', position: 2 },
            { cells: ['2,00', 5], header: 'SV Proefdorp', position: 2 },
            { cells: ['2,00', 5], header: 'Maquette United', position: 2 },
            { cells: ['1,00', 4], header: 'Oefenstad FC', position: 5 },
          ]}
        />,
      )

      const places = [...document.querySelectorAll('tbody td.hf-rank')]

      expect(places.map((cell) => cell.textContent)).toEqual(['1', '2', '⋮gedeeld 2', '⋮gedeeld 2', '5'])
      expect(places[2]?.querySelector('[aria-hidden="true"]')?.textContent).toBe('⋮')
    })

    it('starts the places again after a row for a time away, which has its own sign in the row header', () => {
      render(
        <DataTable
          sortable={false}
          {...ranked}
          rows={[
            { cells: ['2,00', 5], header: 'FC Voorbeeld', position: 2 },
            { cells: [], gap: true, header: 'niet bij ons' },
            { cells: ['2,00', 5], header: 'SV Proefdorp', position: 2 },
          ]}
        />,
      )

      expect([...document.querySelectorAll('tbody td.hf-rank')].map((cell) => cell.textContent)).toEqual(['2', '2'])
      expect(document.querySelectorAll('tbody tr.hf-data-table-gap th [aria-hidden="true"]')).toHaveLength(1)
    })

    it('marks a highlighted row by more than colour, and says in a gap row what it hides', () => {
      render(
        <DataTable
          sortable={false}
          {...ranked}
          rows={[
            { cells: ['2,00', 5], header: 'FC Voorbeeld', highlight: true, note: 'onze club', position: 6 },
            {
              cells: [],
              display: '9 clubs ertussen',
              gap: true,
              header: '9 clubs ertussen',
            },
            { cells: ['2,00', 5], header: 'SV Proefdorp', position: 17 },
          ]}
        />,
      )

      const rows = [...document.querySelectorAll('tbody tr')]

      expect(rows.map((row) => row.className)).toEqual(['hf-data-table-highlight', 'hf-data-table-gap', ''])
      expect(rows[0]?.querySelector('th')?.textContent).toBe('FC Voorbeeld, onze club')
      expect(rows[1]?.querySelector('th')?.textContent).toBe('9 clubs ertussen')
      expect(rows[1]?.querySelector('[aria-hidden="true"]')).toBeNull()
      // The gap row has an empty cell in the column of the places, so the columns line up.
      expect(rows[1]?.querySelectorAll('td')).toHaveLength(3)
    })

    it('has no such column when no row has a position', () => {
      render(<DataTable {...props} />)

      expect(document.querySelector('.hf-rank')).toBeNull()
      expect(screen.queryByText('plaats')).toBeNull()
    })
  })
})

describe('a DataTable.Group that knows how long its rows are', () => {
  const group = (rowLength?: number) => (
    <DataTable.Group {...(rowLength === undefined ? {} : { rowLength })}>
      <DataTable
        caption="Winst"
        columns={['Winst', { hidden: true, name: 'Keer' }]}
        rows={[
          { cells: ['138×'], header: '11–0' },
          { cells: ['2×'], header: '2–1', href: '/x' },
        ]}
        sortable={false}
      />
    </DataTable.Group>
  )

  it('gives the length to the styles', () => {
    const html = renderToStaticMarkup(group(8))

    expect(html).toContain('class="hf-data-table-group hf-data-table-group-fit"')
    expect(html).toContain('style="--hf-data-table-group-row:8"')
  })

  it('is an ordinary group without a length', () => {
    const html = renderToStaticMarkup(group())

    expect(html).toContain('class="hf-data-table-group"')
    expect(html).not.toContain('--hf-data-table-group-row')
  })
})

describe('a DataTable that says its other rows in words', () => {
  const table = (rows: { cells: string[]; header: string }[]) =>
    renderToStaticMarkup(
      <DataTable
        caption="Winst, 9 keer"
        columns={['Winst', 'keer']}
        others="en 8 andere uitslagen, elk 1×"
        rows={rows}
        sortable={false}
      />,
    )

  it('ends the table with the line over both columns, also without a row above it', () => {
    const line = '<tr class="hf-data-table-others"><td colSpan="2">en 8 andere uitslagen, elk 1×</td></tr>'

    expect(table([{ cells: ['1×'], header: '1–0' }])).toContain(
      `1–0</th><td class="hf-numeric">1×</td></tr></tbody><tbody>${line}`,
    )
    expect(table([])).toContain(line)
  })

  it('cannot sort, because the line is not a row', () => {
    expect(() =>
      renderToStaticMarkup(<DataTable caption="Winst" columns={['Winst', 'keer']} others="en 2 andere" rows={[]} />),
    ).toThrow('cannot sort')
  })
})

describe('a cell that may break', () => {
  it('has a class of its own, and no other cell has it', () => {
    const html = renderToStaticMarkup(
      <DataTable
        caption="Doelpunten"
        columns={['Competitie', 'Gespeeld', 'Doelpunten']}
        rows={[{ cells: [1126, { breaks: true, sortValue: 100, text: '1.600–1.500' }], header: 'Eredivisie' }]}
      />,
    )

    expect(html).toContain('<td class="hf-numeric hf-cell-breaks">1.600–1.500</td>')
    expect(html.match(/hf-cell-breaks/g)).toHaveLength(1)
  })
})

describe('a cell with spoken words', () => {
  it('shows its text to the eye and says its words to a screen reader, and sorts on its value', () => {
    const html = renderToStaticMarkup(
      <DataTable
        caption="Gemiddelde per ronde"
        columns={['Ronde', 'Gemiddelde']}
        rows={[
          { cells: [{ sortValue: null, spoken: 'geen wedstrijd', text: '–' }], header: '1' },
          { cells: [2], header: '2' },
        ]}
      />,
    )

    expect(html).toContain(
      '<td class="hf-numeric"><span aria-hidden="true">–</span><span class="hf-visually-hidden">geen wedstrijd</span></td>',
    )
    expect(html).toContain('<td class="hf-numeric">2</td>')
  })
})

describe('a footnote', () => {
  const footnoted = (
    <DataTable
      caption="Plekken per seizoen"
      columns={['Seizoen', 'Plek']}
      rows={[
        { cells: [{ footnote: 'Eerste divisie', sortValue: 3, text: '3' }], header: '1992/93' },
        { cells: [8], footnote: 'Nog niet voorbij', header: '2026/27' },
        { cells: [{ footnote: 'Eerste divisie', sortValue: 1, text: '1' }], header: '1991/92' },
      ]}
      sortable={false}
    />
  )

  it('is an asterisk for the eye and its text for a screen reader, after a header or in a cell', () => {
    const html = renderToStaticMarkup(footnoted)

    expect(html).toContain(
      '<td class="hf-numeric">3<span aria-hidden="true">*</span><span class="hf-visually-hidden">, Eerste divisie</span></td>',
    )
    expect(html).toContain(
      '2026/27</span><span aria-hidden="true">**</span><span class="hf-visually-hidden">, Nog niet voorbij</span></th>',
    )
  })

  it('stands once under the table, with the same asterisks, and describes the table', () => {
    render(footnoted)
    const lines = [...document.querySelectorAll('.hf-table-footnote')]

    expect(lines.map((line) => line.textContent)).toEqual(['* Eerste divisie', '** Nog niet voorbij'])
    expect(lines[0]?.querySelector('[aria-hidden="true"]')?.textContent).toBe('*')
    expect(screen.getByRole('table').getAttribute('aria-describedby')).toBe(lines[0]?.parentElement?.id)
  })

  it('follows the legend in the same paragraph', () => {
    render(<DataTable {...props} legend="De legenda." rows={[{ cells: [1, 2], footnote: 'Uitleg', header: 'ma' }]} />)

    expect(document.querySelector('.hf-bar-legend')?.textContent).toBe('De legenda.* Uitleg')
  })

  it('keeps its asterisks when the table sorts, and sorts on the header without them', () => {
    render(
      <DataTable
        caption="Competities"
        columns={['Competitie', 'Gespeeld']}
        rows={[
          { cells: [2], footnote: 'Om een plek in Europa', header: 'Play-offs' },
          { cells: [9], footnote: 'Oude naam', header: 'Eerste divisie' },
        ]}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Competitie' }))

    expect(screen.getAllByRole('rowheader').map((header) => header.textContent)).toEqual([
      'Eerste divisie**, Oude naam',
      'Play-offs*, Om een plek in Europa',
    ])
  })
})

describe('a footnote in a table with text', () => {
  const note = 'Niet alles bekend'
  const rows = [
    { cells: ['Een', { content: 3, sortValue: 3 }], header: '2001/02' },
    { cells: ['Twee', { content: 1, footnote: note, sortValue: 1 }], header: '2000/01' },
  ]
  const table = (sortable: boolean) => (
    <DataTable
      appearance="text"
      caption="Per seizoen"
      columns={['Seizoen', 'Speler', 'Doelpunten']}
      rows={rows}
      sortable={sortable}
    />
  )

  it('is an asterisk for the eye and its text for a screen reader, in the cell', () => {
    expect(renderToStaticMarkup(table(false))).toContain(
      '<td>1<span aria-hidden="true">*</span><span class="hf-visually-hidden">, Niet alles bekend</span></td>',
    )
  })

  it('stands once under the table and describes it, also when the table sorts', () => {
    render(table(true))
    const lines = [...document.querySelectorAll('.hf-table-footnote')]

    expect(lines.map((line) => line.textContent)).toEqual(['* Niet alles bekend'])
    expect(screen.getByRole('table').getAttribute('aria-describedby')).toBe(lines[0]?.parentElement?.id)

    fireEvent.click(screen.getByRole('button', { name: 'Doelpunten' }))

    expect(screen.getByRole('row', { name: /2000\/01/u }).textContent).toContain('1*, Niet alles bekend')
    expect(screen.getByRole('row', { name: /2001\/02/u }).textContent).not.toContain('*')
  })

  it('is also in the line under the row header when its column folds', () => {
    render(
      <DataTable
        appearance="text"
        caption="Ingeklapt"
        columns={['Seizoen', { fold: true, name: 'Speler' }, { fold: true, name: 'Doelpunten' }]}
        rows={rows}
        sortable={false}
      />,
    )

    expect(document.querySelector('tbody tr:nth-child(2) th .hf-data-table-folded')?.innerHTML).toBe(
      '<span class="hf-dot-part">Twee</span><span class="hf-dot"> <span aria-hidden="true">·</span> </span>' +
        '<span class="hf-dot-part">1<span aria-hidden="true">*</span><span class="hf-visually-hidden">, Niet alles bekend</span></span>',
    )
    expect(document.querySelector('.hf-table-footnote')?.textContent).toBe('* Niet alles bekend')
  })

  it('is left out of a table without one', () => {
    render(
      <DataTable
        appearance="text"
        caption="Leeg"
        columns={['Seizoen', 'Speler']}
        rows={[{ cells: ['Een'], header: 'x' }]}
      />,
    )

    expect(document.querySelector('.hf-table-footnote')).toBeNull()
  })
})

describe('a season in a DataTable', () => {
  /** What stays on one line in the cells of the tables on the page. */
  const whole = () => [...document.querySelectorAll('.hf-data-table-whole')].map((part) => part.textContent)

  it('stays whole in a row header, its link, its second line, the words after it and a cell', () => {
    render(
      <DataTable
        caption="Seizoenen"
        columns={['Seizoen', 'Toernooi']}
        rows={[
          { aside: 'na 2024/25', cells: ['Beker 2023/24'], header: '2025/26', href: '/a', secondary: 'sinds 2022/23' },
        ]}
      />,
    )

    expect(whole()).toEqual(['2025/26', '2024/25', '2022/23', '2023/24'])
    expect(screen.getByRole('link', { name: '2025/26' }).firstElementChild?.className).toBe('hf-data-table-whole')
    expect(screen.getByRole('rowheader').textContent).toBe('2025/26 na 2024/25sinds 2022/23')
  })

  it('stays whole in a table with text, also in the line of a folded column', () => {
    render(
      <DataTable
        appearance="text"
        caption="Seizoenen"
        columns={['Seizoen', { fold: true, name: 'Vorige' }, 'Periode']}
        rows={[{ cells: ['2024/25', '2001/02 t/m 2003/04'], header: '2025/26', secondary: 'na 1999/00' }]}
        sortable={false}
      />,
    )

    // The folded cell stands twice: under the name of the row and in its column.
    expect(whole()).toEqual(['2025/26', '1999/00', '2024/25', '2024/25', '2001/02', '2003/04'])
    expect(screen.getAllByRole('cell').at(-1)?.textContent).toBe('2001/02 t/m 2003/04')
  })

  it('stays whole when only the words around it differ, such as the season going on', () => {
    render(<DataTable caption="Seizoenen" columns={['Seizoen']} rows={[{ cells: [], header: '2026/27 (nu)' }]} />)

    expect(whole()).toEqual(['2026/27'])
    expect(screen.getByRole('rowheader').textContent).toBe('2026/27 (nu)')
  })

  it('is only a season: other figures and longer numbers stay as they are', () => {
    render(
      <DataTable
        caption="Cijfers"
        columns={['Pad', 'Waarde']}
        rows={[{ cells: ['12025/26'], header: '/wedstrijden/seizoen/2025-26 2025/261' }]}
      />,
    )

    expect(whole()).toEqual([])
  })
})

describe('DataTable with columns that stay', () => {
  const ranking = {
    caption: 'De stand, met verzonnen cijfers',
    columns: ['Club', 'Punten'],
    rows: [
      { cells: [12], header: 'Testclub', position: 9 },
      { cells: [3], header: 'FC Voorbeeld', position: 100 },
    ],
    sortable: false,
  }

  it('marks no table that does not ask for it', () => {
    const markup = renderToStaticMarkup(<DataTable {...ranking} />)

    expect(markup).not.toContain('hf-data-table-sticky')
    expect(markup).not.toContain('--hf-data-table-place-digits')
  })

  it('marks the table, and gives the digits of the last place to the column of places', () => {
    render(<DataTable {...ranking} stickyColumns />)

    const table = screen.getByRole('table')

    expect(table.classList.contains('hf-data-table-sticky')).toBe(true)
    expect(table.classList.contains('hf-data-table-sticky-place')).toBe(true)
    expect(table.style.getPropertyValue('--hf-data-table-place-digits')).toBe('3')
  })

  it('counts the point between the thousands as a digit of room', () => {
    render(<DataTable {...ranking} rows={[{ cells: [1], header: 'Testclub', position: 1000 }]} stickyColumns />)

    expect(screen.getByRole('table').style.getPropertyValue('--hf-data-table-place-digits')).toBe('5')
  })

  it('keeps the names alone in a table without places, also in a table that sorts', () => {
    render(
      <DataTable
        caption="Clubs"
        columns={['Club', 'Punten']}
        rows={[
          { cells: [12], header: 'Testclub' },
          { cells: [3], header: 'FC Voorbeeld' },
        ]}
        stickyColumns
      />,
    )

    const table = screen.getByRole('table')

    expect(table.classList.contains('hf-data-table-sticky')).toBe(true)
    expect(table.classList.contains('hf-data-table-sortable')).toBe(true)
    expect(table.classList.contains('hf-data-table-sticky-place')).toBe(false)
  })

  it('reads as the same table to a screen reader', () => {
    const plain = renderToStaticMarkup(<DataTable {...ranking} />)
    const sticky = renderToStaticMarkup(<DataTable {...ranking} stickyColumns />)
    const withoutLook = (markup: string) => markup.replaceAll(/ (?:class|style)="[^"]*"/gu, '')

    expect(withoutLook(sticky)).toBe(withoutLook(plain))
  })
})

describe('DataTable with fewer than two rows and a starting order or groups', () => {
  const columns = ['Speler', { abbreviation: 'W', name: 'wedstrijden' }, { abbreviation: 'D', name: 'doelpunten' }]
  const groups = [
    { columns: ['wedstrijden'], name: 'Spelen' },
    { columns: ['doelpunten'], name: 'Scoren' },
  ]
  const oneRow = [{ cells: [3, 1], header: 'Anna' }]
  const base = { caption: 'Weinig spelers', columns, legend: 'De legenda', rowNumbers: true }
  const variants = {
    both: { defaultSort: { column: 'wedstrijden', direction: 'descending' as const }, groups },
    defaultSort: { defaultSort: { column: 'wedstrijden', direction: 'descending' as const } },
    groups: { groups },
  }

  for (const [kind, extra] of Object.entries(variants)) {
    for (const [count, rows] of [
      [0, []],
      [1, oneRow],
    ] as const) {
      it(`draws a plain table with its legend for ${count} rows with ${kind}`, () => {
        const { container } = render(<DataTable {...base} {...extra} rows={rows} />)
        const table = screen.getByRole('table')

        expect(container.querySelectorAll('button')).toHaveLength(0)
        expect(container.querySelectorAll('[aria-sort]')).toHaveLength(0)
        expect(container.querySelectorAll('[role="status"]')).toHaveLength(0)
        expect(within(table).getAllByRole('columnheader')).toHaveLength(4)
        expect(within(table).getAllByRole('row')).toHaveLength(1 + count)

        const legend = screen.getByText('De legenda')
        const describedBy = table.getAttribute('aria-describedby')

        expect(describedBy).toBe(legend.id)
        expect(legend.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy()
      })
    }
  }

  it('keeps the same result with and without the props for one row', () => {
    const plain = render(<DataTable {...base} rows={oneRow} />).container.innerHTML.replace(/_r_[0-9a-z]+_/g, 'id')
    const full = render(<DataTable {...base} {...variants.both} rows={oneRow} />).container.innerHTML.replace(
      /_r_[0-9a-z]+_/g,
      'id',
    )

    expect(full).toBe(plain)
  })

  it('still throws for a defaultSort on a column that does not sort, also with one row', () => {
    const unsortable = [columns[0]!, { name: 'wedstrijden', sortable: false }, columns[2]!]

    expect(() =>
      render(
        <DataTable
          {...base}
          columns={unsortable}
          defaultSort={{ column: 'wedstrijden', direction: 'ascending' }}
          rows={oneRow}
        />,
      ),
    ).toThrow('must name a column that sorts')
    expect(() =>
      render(<DataTable {...base} defaultSort={{ column: 'bestaat niet', direction: 'ascending' }} rows={oneRow} />),
    ).toThrow('must name a column that sorts')
  })

  it('still throws for a group with an unknown column or the first column, also with one row', () => {
    expect(() =>
      render(<DataTable {...base} groups={[{ columns: ['bestaat niet'], name: 'X' }]} rows={oneRow} />),
    ).toThrow('must name a column after the first')
    expect(() => render(<DataTable {...base} groups={[{ columns: ['Speler'], name: 'X' }]} rows={[]} />)).toThrow(
      'must name a column after the first',
    )
  })
})
