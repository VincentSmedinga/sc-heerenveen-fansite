import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { CheckboxGroup } from './CheckboxGroup'

const options = [
  { label: 'Leeuwarder Courant', value: 'leeuwarder-courant' },
  { label: 'Omrop Fryslân', value: 'omrop-fryslan' },
  { label: 'Voorbeeldkrant, met dank aan de redactie', value: 'voorbeeldkrant' },
]

describe('CheckboxGroup', () => {
  it('is a fieldset named by its legend, with a checkbox for each option, in order', () => {
    render(<CheckboxGroup legend="Bronnen" name="bron" options={options} />)
    const group = screen.getByRole('group', { name: 'Bronnen' })

    expect(group.tagName).toBe('FIELDSET')
    expect(group.querySelector('legend')?.textContent).toBe('Bronnen')
    expect(within(group).getAllByRole('checkbox')).toHaveLength(3)
    expect(
      within(group)
        .getAllByRole('checkbox')
        .map((box) => box.getAttribute('value')),
    ).toEqual(['leeuwarder-courant', 'omrop-fryslan', 'voorbeeldkrant'])
  })

  it('gives each checkbox the name of the group and a visible label with the name of the option', () => {
    render(<CheckboxGroup legend="Bronnen" name="bron" options={options} />)

    for (const option of options) {
      const box = screen.getByRole('checkbox', { name: option.label })

      expect(box.getAttribute('name')).toBe('bron')
      expect(box.closest('label')?.textContent).toBe(option.label)
    }
  })

  it('checks nothing without a value, and checks the options that are in the value', () => {
    const { rerender } = render(<CheckboxGroup legend="Bronnen" name="bron" options={options} />)

    expect(screen.getAllByRole('checkbox').filter((box) => (box as HTMLInputElement).checked)).toHaveLength(0)

    rerender(
      <CheckboxGroup key="twee" legend="Bronnen" name="bron" options={options} value={['voorbeeldkrant', 'x']} />,
    )

    expect(
      screen
        .getAllByRole('checkbox')
        .filter((box) => (box as HTMLInputElement).checked)
        .map((box) => box.getAttribute('value')),
    ).toEqual(['voorbeeldkrant'])
  })

  it('sends only the checked values, each under the name of the group, in the order of the options', () => {
    render(
      <form>
        <CheckboxGroup legend="Bronnen" name="bron" options={options} />
      </form>,
    )

    fireEvent.click(screen.getByRole('checkbox', { name: 'Voorbeeldkrant, met dank aan de redactie' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Leeuwarder Courant' }))

    const form = document.querySelector('form') as HTMLFormElement

    expect(new FormData(form).getAll('bron')).toEqual(['leeuwarder-courant', 'voorbeeldkrant'])
  })

  it('checks a box when its label is clicked', () => {
    render(<CheckboxGroup legend="Bronnen" name="bron" options={options} />)

    fireEvent.click(screen.getByText('Leeuwarder Courant'))

    expect((screen.getByRole('checkbox', { name: 'Leeuwarder Courant' }) as HTMLInputElement).checked).toBe(true)
    expect((screen.getByRole('checkbox', { name: 'Omrop Fryslân' }) as HTMLInputElement).checked).toBe(false)
  })

  it('passes other props to the fieldset', () => {
    render(<CheckboxGroup aria-describedby="uitleg" className="extra" legend="Bronnen" name="bron" options={options} />)

    expect(screen.getByRole('group', { name: 'Bronnen' }).className).toBe('hf-checkbox-group extra')
    expect(screen.getByRole('group', { name: 'Bronnen' }).getAttribute('aria-describedby')).toBe('uitleg')
  })

  it('shows a count behind the label of an option that has one, and nothing for the others', () => {
    render(
      <CheckboxGroup
        legend="Uitslag"
        name="uitslag"
        options={[
          { count: 552, label: 'Gewonnen', value: 'gewonnen' },
          { label: 'Gelijk', value: 'gelijk' },
        ]}
      />,
    )
    const group = screen.getByRole('group', { name: 'Uitslag' })

    expect(group.querySelectorAll('.hf-checkbox-group-count')).toHaveLength(1)
    expect(screen.getByRole('checkbox', { name: /Gewonnen/ }).closest('label')?.textContent).toBe('Gewonnen552')
    expect(screen.getByRole('checkbox', { name: /Gelijk/ }).closest('label')?.textContent).toBe('Gelijk')
  })

  it('shows the hint under the checkbox, outside its label, and ties it to the checkbox', () => {
    render(
      <CheckboxGroup
        legend="Gegevens"
        name="neutraal"
        options={[
          { hint: 'Bijvoorbeeld een finale.', label: 'Gespeeld op neutraal terrein', value: 'ja' },
          { label: 'Zonder hint', value: 'nee' },
        ]}
      />,
    )
    const box = screen.getByRole('checkbox', { name: 'Gespeeld op neutraal terrein' })

    expect(box.closest('label')?.textContent).toBe('Gespeeld op neutraal terrein')
    expect(box.getAttribute('aria-describedby')).not.toBeNull()
    expect(document.getElementById(box.getAttribute('aria-describedby') ?? '')?.textContent).toBe(
      'Bijvoorbeeld een finale.',
    )
    expect(screen.getByRole('checkbox', { name: 'Zonder hint' }).getAttribute('aria-describedby')).toBeNull()
  })

  it('keeps the boxes of more behind a fold, checks and sends them like the others', () => {
    const rest = [{ label: 'Testkrant', value: 'testkrant' }]

    render(
      <form>
        <CheckboxGroup
          legend="Bronnen"
          more={{ open: true, options: rest, summary: 'Meer bronnen' }}
          name="bron"
          options={options}
          value={['testkrant']}
        />
      </form>,
    )
    const fold = screen.getByText('Meer bronnen').closest('details') as HTMLDetailsElement
    const box = screen.getByRole('checkbox', { name: 'Testkrant' }) as HTMLInputElement

    expect(fold.open).toBe(true)
    expect(fold.contains(box)).toBe(true)
    expect(fold.contains(screen.getByRole('checkbox', { name: 'Leeuwarder Courant' }))).toBe(false)
    expect(box.checked).toBe(true)
    expect(new FormData(document.querySelector('form') as HTMLFormElement).getAll('bron')).toEqual(['testkrant'])
  })

  it('has no fold without boxes for it', () => {
    render(<CheckboxGroup legend="Bronnen" more={{ options: [], summary: 'Meer' }} name="bron" options={options} />)

    expect(document.querySelector('details')).toBeNull()
  })
})
