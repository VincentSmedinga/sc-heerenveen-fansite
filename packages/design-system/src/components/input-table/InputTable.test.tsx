import { fireEvent, render, screen, within } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { Input } from '../input/Input'
import { RadioGroup } from '../radio-group/RadioGroup'
import { Select } from '../select/Select'
import { InputTable, type InputTableProps } from './InputTable'

const team = (number: number, value: string) => ({
  group: (legend: React.ReactNode) => (
    <RadioGroup
      id={`team-${number}`}
      legend={legend}
      name={`team-${number}`}
      options={[
        { label: 'Testclub', value: 'thuis' },
        { label: 'FC Voorbeeld', value: 'uit' },
      ]}
      value={value}
    />
  ),
  id: `team-${number}`,
})

const props: InputTableProps = {
  add: { label: 'Doelpunt toevoegen', name: 'actie', value: 'toevoegen' },
  caption: 'Doelpunten',
  columns: [
    { name: 'Minuut', width: 'narrow' },
    { name: 'Soort', width: 'natural' },
    { line: 2, name: 'Team' },
    { line: 2, name: 'Speler' },
  ],
  rows: [
    {
      fields: [
        { control: <Input defaultValue="23" name="minuut-1" />, id: 'minuut-1' },
        {
          control: (
            <Select defaultValue="gewoon" name="soort-1">
              <Select.Option value="gewoon">Gewoon</Select.Option>
            </Select>
          ),
          id: 'soort-1',
        },
        team(1, 'thuis'),
        { control: <Input defaultValue="Sem de Vries" name="speler-1" />, id: 'speler-1' },
      ],
      header: 'Doelpunt 1',
      mark: '1',
      remove: { name: 'actie', value: 'weghalen-1' },
    },
    {
      fields: [
        { control: <Input name="minuut-2" />, error: 'Vul een minuut in.', id: 'minuut-2' },
        {
          control: (
            <Select defaultValue="gewoon" name="soort-2">
              <Select.Option value="gewoon">Gewoon</Select.Option>
            </Select>
          ),
          id: 'soort-2',
        },
        team(2, ''),
        { control: <Input name="speler-2" />, id: 'speler-2' },
      ],
      header: 'Doelpunt 2',
      mark: '2',
      remove: { name: 'actie', value: 'weghalen-2' },
    },
  ],
}

describe('InputTable', () => {
  it('is a real table with a caption that names it, for a screen reader only', () => {
    render(<InputTable {...props} />)

    expect(screen.getByRole('table', { name: 'Doelpunten' })).toBeTruthy()
    expect(document.querySelector('caption')?.className).toBe('hf-visually-hidden')
  })

  it('shows the number of the row as its header, and keeps the full name for a screen reader', () => {
    render(<InputTable {...props} />)

    const headers = screen.getAllByRole('rowheader')

    expect(headers.map((header) => header.textContent)).toEqual(['1Doelpunt 1', '2Doelpunt 2'])
    expect(headers.map((header) => header.querySelector('[aria-hidden]')?.textContent)).toEqual(['1', '2'])
    expect(headers.map((header) => header.querySelector('.hf-visually-hidden')?.textContent)).toEqual([
      'Doelpunt 1',
      'Doelpunt 2',
    ])
    expect(document.querySelectorAll('tbody th[scope="row"]')).toHaveLength(2)
    expect(document.querySelector('thead')).toBeNull()
  })

  it('shows the name of the row as its header when it has no mark', () => {
    render(
      <InputTable {...props} rows={props.rows.map(({ fields, header, remove }) => ({ fields, header, remove }))} />,
    )

    expect(
      screen.getAllByRole('rowheader').map((header) => header.querySelector('[aria-hidden]')?.textContent),
    ).toEqual(['Doelpunt 1', 'Doelpunt 2'])
  })

  it('gives every field a label that names the column and the row', () => {
    render(<InputTable {...props} />)

    expect(screen.getByRole('textbox', { name: 'Minuut, doelpunt 1' })).toBeTruthy()
    expect(screen.getByRole('textbox', { name: 'Minuut, doelpunt 2' })).toBeTruthy()
    expect(screen.getByRole('combobox', { name: 'Soort, doelpunt 2' })).toBeTruthy()
    expect(screen.getByRole('textbox', { name: 'Speler, doelpunt 2' })).toBeTruthy()
  })

  it('shows the column name as the visible label and keeps the name of the row for a screen reader', () => {
    render(<InputTable {...props} />)
    const label = document.querySelector('label[for="minuut-1"]')

    expect(label?.firstChild?.textContent).toBe('Minuut')
    expect(label?.querySelector('.hf-visually-hidden')?.textContent).toBe(', doelpunt 1')
  })

  it('puts the fields of each column on their own line, in the order of the columns', () => {
    render(<InputTable {...props} />)
    const first = screen.getAllByRole('row')[0] as HTMLElement
    const lines = first.querySelectorAll('td[class^="hf-input-table-line-"]')

    expect([...lines].map((line) => line.className)).toEqual(['hf-input-table-line-1', 'hf-input-table-line-2'])
    expect(within(lines[0] as HTMLElement).getAllByRole('textbox')).toHaveLength(1)
    expect(within(lines[0] as HTMLElement).getByRole('combobox')).toBeTruthy()
    expect(within(lines[1] as HTMLElement).getByRole('group', { name: 'Team, doelpunt 1' })).toBeTruthy()
    expect(within(lines[1] as HTMLElement).getByRole('textbox', { name: 'Speler, doelpunt 1' })).toBeTruthy()
  })

  it('has one line when no column asks for a second', () => {
    render(<InputTable {...props} columns={props.columns.map((column) => ({ ...column, line: 1 as const }))} />)

    expect(document.querySelectorAll('.hf-input-table-line-1')).toHaveLength(2)
    expect(document.querySelectorAll('.hf-input-table-line-2')).toHaveLength(0)
  })

  it('takes a group as a field, with the label as its legend', () => {
    render(<InputTable {...props} />)

    const group = screen.getByRole('group', { name: 'Team, doelpunt 2' })

    expect(group.querySelector('legend')?.firstChild?.textContent).toBe('Team')
    expect(within(group).getAllByRole('radio')).toHaveLength(2)
    expect((screen.getAllByRole('radio', { name: 'Testclub' })[0] as HTMLInputElement).checked).toBe(true)
  })

  it('shows the error of a field and marks the field as invalid', () => {
    render(<InputTable {...props} />)

    const field = screen.getByRole('textbox', { name: 'Minuut, doelpunt 2' })

    expect(field.getAttribute('aria-invalid')).toBe('true')
    expect(field.getAttribute('aria-describedby')).toBe('minuut-2-error')
    expect(document.getElementById('minuut-2-error')?.textContent).toContain('Vul een minuut in.')
  })

  it('has a bin in every row that removes the row, and says which row in its name', () => {
    render(<InputTable {...props} />)

    const second = screen.getAllByRole('row')[1] as HTMLElement
    const button = within(second).getByRole('button', { name: 'Doelpunt 2 weghalen' })

    expect(button.getAttribute('type')).toBe('submit')
    expect(button.getAttribute('name')).toBe('actie')
    expect(button.getAttribute('value')).toBe('weghalen-2')
    expect(button.getAttribute('title')).toBe('Doelpunt 2 weghalen')
    expect(button.textContent).toBe('')
  })

  it('has no buttons to move a row unless the row has them', () => {
    render(<InputTable {...props} />)

    expect(screen.queryByRole('button', { name: /omhoog|omlaag/u })).toBeNull()
  })

  it('has buttons that move a row up or down, with the name of the row, and leaves out one that can not be used', () => {
    const [first, second] = props.rows as [InputTableProps['rows'][number], InputTableProps['rows'][number]]

    render(
      <InputTable
        {...props}
        rows={[
          { ...first, move: { down: { id: 'omlaag-1', name: 'actie', value: 'omlaag-1' } } },
          {
            ...second,
            move: {
              up: { id: 'omhoog-2', name: 'actie', value: 'omhoog-2' },
            },
          },
        ]}
      />,
    )

    expect(screen.queryByRole('button', { name: 'Doelpunt 1 omhoog' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Doelpunt 2 omlaag' })).toBeNull()

    const down = screen.getByRole('button', { name: 'Doelpunt 1 omlaag' })
    const up = screen.getByRole('button', { name: 'Doelpunt 2 omhoog' })

    expect(down.getAttribute('type')).toBe('submit')
    expect(down.getAttribute('id')).toBe('omlaag-1')
    expect(down.getAttribute('value')).toBe('omlaag-1')
    expect(up.getAttribute('id')).toBe('omhoog-2')
    expect(up.textContent).toBe('')
  })

  it('uses the texts for the move buttons that it is given', () => {
    const [first] = props.rows as [InputTableProps['rows'][number]]

    render(
      <InputTable
        {...props}
        moveLabels={{ down: 'Een plaats lager', up: 'Een plaats hoger' }}
        rows={[{ ...first, move: { up: { id: 'u', name: 'actie', value: 'u' } } }]}
      />,
    )

    expect(screen.getByRole('button', { name: 'Doelpunt 1 een plaats hoger' })).toBeTruthy()
  })

  it('uses the text for the remove button that it is given', () => {
    render(<InputTable {...props} removeLabel="Haal weg" />)

    expect(screen.getByRole('button', { name: 'Doelpunt 1 haal weg' })).toBeTruthy()
  })

  it('has a button under the table that adds a row', () => {
    render(<InputTable {...props} />)

    const button = screen.getByRole('button', { name: 'Doelpunt toevoegen' })

    expect(button.getAttribute('type')).toBe('submit')
    expect(button.getAttribute('name')).toBe('actie')
    expect(button.getAttribute('value')).toBe('toevoegen')
    expect(screen.getByRole('table').compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('marks a narrow column and a natural one', () => {
    render(<InputTable {...props} />)

    expect(screen.getByRole('textbox', { name: 'Minuut, doelpunt 1' }).closest('.hf-input-table-item')?.className).toBe(
      'hf-input-table-item hf-input-table-narrow',
    )
    expect(screen.getByRole('combobox', { name: 'Soort, doelpunt 1' }).closest('.hf-input-table-item')?.className).toBe(
      'hf-input-table-item hf-input-table-natural',
    )
    expect(screen.getByRole('textbox', { name: 'Speler, doelpunt 1' }).closest('.hf-input-table-item')?.className).toBe(
      'hf-input-table-item',
    )
  })

  it('shows what is given instead of the table when there are no rows, and keeps the add button', () => {
    render(<InputTable {...props} empty={<p>Er zijn nog geen doelpunten.</p>} rows={[]} />)

    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.getByText('Er zijn nog geen doelpunten.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Doelpunt toevoegen' })).toBeTruthy()
  })

  it('marks the fields of a column that is not required as not required, in the label', () => {
    render(<InputTable {...props} columns={props.columns.map((column) => ({ ...column, required: false }))} />)

    const field = screen.getByRole('textbox', { name: /^Minuut, doelpunt 1/u })

    expect(field.hasAttribute('required')).toBe(false)
    expect(document.querySelector('label[for="minuut-1"]')?.textContent).toContain('(niet verplicht)')
    expect(screen.getByRole('textbox', { name: 'Minuut, doelpunt 2 (niet verplicht)' })).toBeTruthy()
  })

  it('leaves "niet verplicht" out with hideOptional, and keeps the fields as they were', () => {
    render(
      <InputTable
        {...props}
        columns={props.columns.map((column) => ({ ...column, hideOptional: true, required: false }))}
      />,
    )

    expect(screen.getByRole('textbox', { name: 'Minuut, doelpunt 1' }).hasAttribute('required')).toBe(false)
    expect(document.querySelector('.hf-field-status')).toBeNull()
  })

  it('makes the fields of a column that is required required, and says nothing about it', () => {
    render(<InputTable {...props} />)

    expect(screen.getByRole('textbox', { name: 'Minuut, doelpunt 1' }).hasAttribute('required')).toBe(true)
    expect(document.querySelector('.hf-field-status')).toBeNull()
  })

  it('hides a field that does not apply, and does not send it, but keeps what was entered', () => {
    const rows = props.rows.map((row, index) => ({
      ...row,
      fields: row.fields.map((field, position) => ({ ...field, hidden: index === 0 && position === 3 })),
    }))
    const { container } = render(
      <form>
        <InputTable {...props} rows={rows} />
      </form>,
    )
    const form = container.querySelector('form') as HTMLFormElement
    const hidden = container.querySelector('input[name="speler-1"]') as HTMLInputElement

    expect(hidden.closest('[hidden]')).toBeTruthy()
    expect(hidden.value).toBe('Sem de Vries')
    expect(new FormData(form).get('speler-1')).toBeNull()
    expect(new FormData(form).has('speler-2')).toBe(true)
    expect(screen.queryByRole('textbox', { name: 'Speler, doelpunt 1' })).toBeNull()
  })

  it('keeps the field itself when it is hidden and shown again, so what was typed is not lost', () => {
    const row = (hidden: boolean) => ({
      ...(props.rows[0] as (typeof props.rows)[number]),
      fields: (props.rows[0]?.fields ?? []).map((field, position) => ({ ...field, hidden: hidden && position === 3 })),
    })
    const { rerender } = render(<InputTable {...props} rows={[row(false)]} />)
    const input = screen.getByRole('textbox', { name: 'Speler, doelpunt 1' }) as HTMLInputElement

    fireEvent.change(input, { target: { value: 'Pim Bakker' } })
    rerender(<InputTable {...props} rows={[row(true)]} />)
    rerender(<InputTable {...props} rows={[row(false)]} />)

    expect(screen.getByRole('textbox', { name: 'Speler, doelpunt 1' })).toBe(input)
    expect(input.value).toBe('Pim Bakker')
  })

  it('puts every field in a fieldset without a role, so a screen reader hears no group around it', () => {
    render(<InputTable {...props} />)

    const items = document.querySelectorAll('.hf-input-table-item')

    expect(items).toHaveLength(8)
    expect([...items].every((item) => item.tagName === 'FIELDSET' && item.getAttribute('role') === 'none')).toBe(true)
    expect(screen.getAllByRole('group').map((group) => group.querySelector('legend')?.firstChild?.textContent)).toEqual(
      ['Team', 'Team'],
    )
  })

  it('does not send a hidden group either', () => {
    const rows = props.rows.map((row, index) => ({
      ...row,
      fields: row.fields.map((field, position) => ({ ...field, hidden: index === 0 && position === 2 })),
    }))
    const { container } = render(
      <form>
        <InputTable {...props} rows={rows} />
      </form>,
    )
    const form = container.querySelector('form') as HTMLFormElement

    expect(new FormData(form).has('team-1')).toBe(false)
  })

  it('has the hf-input-table class and passes on other attributes and a class', () => {
    const { container } = render(<InputTable {...props} className="extra" id="doelpunten" />)

    expect(container.firstElementChild?.className).toBe('hf-input-table extra')
    expect(container.firstElementChild?.id).toBe('doelpunten')
  })
})

describe('input-table.css', () => {
  const css = readFileSync(join(import.meta.dirname, 'input-table.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

  it('asks the table itself for its room, not the window, so it is right in any column', () => {
    expect(css).toContain('container: hf-input-table / inline-size;')
    expect(css).toContain('@container hf-input-table (inline-size >= 40rem)')
    expect(css).not.toContain('@media')
  })

  it('makes every row a block by default, with the lines under the number and the button', () => {
    const blocks = css.slice(0, css.indexOf('@container'))

    expect(blocks).toMatch(/\.hf-input-table tr \{[^}]*display: grid;/u)
    expect(blocks).toMatch(/'number action'\s*'first first'\s*'second second'/u)
  })

  it('puts the lines next to the number and the button where the table has room', () => {
    const wide = css.slice(css.indexOf('@container'))

    expect(wide).toMatch(/'number first action'\s*'\. second \.'/u)
  })

  it('keeps a field no wider than its line, so long names do not make the page scroll sideways', () => {
    expect(css).toMatch(/\.hf-input-table-item \{[^}]*max-inline-size: 100%;/u)
  })

  it('hides a label only in a table with oneLine, under the names of its columns', () => {
    const hiding = [...css.matchAll(/([^{}]+)\{[^{}]*clip-path[^{}]*\}/gu)].map((rule) => rule[1]?.trim() ?? '')

    expect(hiding).not.toHaveLength(0)
    expect(hiding.every((selector) => selector.startsWith('.hf-input-table-one-line-'))).toBe(true)
    expect(css).not.toContain('thead')
  })

  it('lets a form with the table be as wide as its parent, where a form is no wider than its longest field', () => {
    const form = readFileSync(join(import.meta.dirname, '../form/form.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

    expect(form).toMatch(/\.hf-form:has\(\.hf-input-table\) \{\s*max-inline-size: none;/u)
  })

  it('shows the names of the columns once, hidden for a screen reader, when a row is one line', () => {
    const { container } = render(
      <InputTable
        {...props}
        columns={[{ name: 'Minuut', shared: true, width: 'narrow' }, ...props.columns.slice(1)]}
        oneLine="short"
      />,
    )
    const names = container.querySelector('.hf-input-table-names')

    expect(names?.getAttribute('aria-hidden')).toBe('true')
    expect(names?.textContent).toBe('SoortTeamSpeler')
    expect(screen.getByRole('textbox', { name: 'Speler, doelpunt 2' })).toBeTruthy()
  })

  it('says above the rows that a column is not required', () => {
    const { container } = render(
      <InputTable
        {...props}
        columns={[{ name: 'Minuut', required: false }, ...props.columns.slice(1)]}
        oneLine="long"
      />,
    )

    expect(container.querySelector('.hf-input-table-names')?.textContent).toContain('Minuut (niet verplicht)')
  })

  it('puts an error above its row, as the description of its field', () => {
    const { container } = render(<InputTable {...props} oneLine="short" />)
    const field = screen.getByRole('textbox', { name: 'Minuut, doelpunt 2' })
    const error = container.querySelector('.hf-input-table-errors p')

    expect(error?.textContent).toBe('Fout: Vul een minuut in.')
    expect(field.getAttribute('aria-describedby')).toBe(error?.id)
    expect(field.getAttribute('aria-invalid')).toBe('true')
    expect(error?.closest('tr')?.firstElementChild).toBe(error?.parentElement)
    expect(screen.getAllByText('Fout: Vul een minuut in.')).toHaveLength(1)
  })

  it('keeps the place of a button that a row can not be moved with', () => {
    const rows = props.rows.map((row, index) => ({
      ...row,
      move: index === 0 ? { down: { id: 'omlaag-1', name: 'actie', value: 'omlaag-1' } } : {},
    }))
    const { container } = render(<InputTable {...props} oneLine="short" rows={rows} />)

    expect(container.querySelectorAll('tbody tr:first-child .hf-input-table-gap')).toHaveLength(1)
    expect(container.querySelectorAll('tbody tr:last-child .hf-input-table-gap')).toHaveLength(2)
  })

  it('has no names, errors above the rows or empty places without oneLine', () => {
    const { container } = render(<InputTable {...props} />)

    expect(container.querySelector('.hf-input-table-names, .hf-input-table-errors, .hf-input-table-gap')).toBeNull()
  })

  it('names a field of a shared column for a screen reader and in its error', () => {
    const { container } = render(
      <InputTable {...props} columns={[{ name: 'Minuut', shared: true }, ...props.columns.slice(1)]} oneLine="short" />,
    )
    const field = screen.getByRole('textbox', { name: 'Minuut, doelpunt 2' })
    const error = container.querySelector('.hf-input-table-errors p')

    expect(error?.textContent).toBe('Fout: Minuut: Vul een minuut in.')
    expect(field.getAttribute('aria-describedby')).toBe(error?.id)
  })

  it('adds what a screen reader hears after a short name, in the label and in a shared error', () => {
    const { container } = render(
      <InputTable
        {...props}
        columns={[{ name: 'Min.', shared: true, spoken: '(minuut)' }, ...props.columns.slice(1)]}
        oneLine="short"
      />,
    )
    const field = screen.getByRole('textbox', { name: 'Min. (minuut), doelpunt 2' })

    expect(container.querySelector(`label[for="${field.id}"]`)?.firstChild?.textContent).toBe('Min.')
    expect(container.querySelector('.hf-input-table-errors p')?.textContent).toBe(
      'Fout: Min. (minuut): Vul een minuut in.',
    )
  })

  it('puts the fields of shared columns on a line of their own only in a table of rows on one line', () => {
    const columns = [{ name: 'Minuut', shared: true }, ...props.columns.slice(1)]
    const { container, rerender } = render(<InputTable {...props} columns={columns} oneLine="short" />)
    const shared = container.querySelector('.hf-input-table-shared-line')

    expect(shared?.querySelectorAll('.hf-input-table-item')).toHaveLength(1)
    expect(shared?.querySelector('input')?.id).toBe('minuut-1')

    rerender(<InputTable {...props} columns={columns} />)
    expect(container.querySelector('.hf-input-table-shared-line')).toBeNull()
  })

  it('gives a narrow column of digits and a compact choice their own class as well', () => {
    const { container } = render(
      <InputTable {...props} columns={[{ name: 'Minuut', width: 'digits' }, ...props.columns.slice(1)]} />,
    )

    expect(container.querySelector('.hf-input-table-digits')?.classList).toContain('hf-input-table-narrow')
  })

  it('puts the error of a group above its row too, and describes the group with it', () => {
    const rows = props.rows.map((row, index) => ({
      ...row,
      fields: row.fields.map((field, position) =>
        index === 0 && position === 2
          ? {
              error: 'Kies het team.',
              group: (legend: React.ReactNode, errorId?: string) => (
                <RadioGroup
                  errorId={errorId}
                  id="team-1"
                  legend={legend}
                  name="team-1"
                  options={[{ label: 'Testclub', value: 'thuis' }]}
                />
              ),
              id: 'team-1',
            }
          : field,
      ),
    }))
    const { container } = render(<InputTable {...props} oneLine="long" rows={rows} />)
    const error = container.querySelector('tbody tr:first-child .hf-input-table-errors p')

    expect(error?.textContent).toBe('Fout: Kies het team.')
    expect(screen.getByRole('group', { name: /Team.*doelpunt 1/ }).getAttribute('aria-describedby')).toBe(error?.id)
    expect(screen.getAllByText('Fout: Kies het team.')).toHaveLength(1)
  })
})
