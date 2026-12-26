import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { KeyFigures } from './KeyFigures'

const figures = [
  { figure: '52', label: 'doelpunten', note: 'in alle competities' },
  { figure: '1,26', label: 'doelpunten per wedstrijd', note: 'in de 2 seizoenen met opstellingen' },
  { figure: '315', label: 'wedstrijden', note: 'voor sc Heerenveen' },
]

describe('KeyFigures', () => {
  it('is a list with one item for each figure, so a screen reader says how many there are', () => {
    render(<KeyFigures aria-label="Kerngetallen" figures={figures} />)

    const list = screen.getByRole('list', { name: 'Kerngetallen' })

    expect(within(list).getAllByRole('listitem')).toHaveLength(3)
  })

  it('reads each figure as one sentence of the number, the word and the line', () => {
    render(<KeyFigures figures={figures} />)

    const [first, second] = screen.getAllByRole('listitem')

    expect(first?.textContent).toBe('52 doelpunten, in alle competities')
    expect(second?.textContent).toBe('1,26 doelpunten per wedstrijd, in de 2 seizoenen met opstellingen')
  })

  it('writes the number as plain text and not as a heading', () => {
    render(<KeyFigures figures={figures} />)

    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('puts each figure in a card of its own', () => {
    render(<KeyFigures figures={figures} />)

    for (const item of screen.getAllByRole('listitem')) {
      expect(item.classList.contains('hf-card')).toBe(true)
    }
  })

  it('marks a figure of five characters or more as long, so it can shrink to its card', () => {
    const { container } = render(
      <KeyFigures
        figures={[
          { figure: '15–10–14', label: 'gewonnen, gelijk, verloren', note: 'in alle competities' },
          { figure: '52', label: 'doelpunten', note: 'in alle competities' },
        ]}
      />,
    )

    expect(container.querySelectorAll('.hf-key-figure-number-long')).toHaveLength(1)
    expect(container.querySelectorAll('.hf-key-figure-number-longer')).toHaveLength(1)
  })

  it('tells a short figure how wide it is, so it can shrink in a card that is too narrow for it', () => {
    const { container } = render(
      <KeyFigures
        figures={['115', '17–6', '+240', '1,48'].map((figure) => ({ figure, label: 'doelpunten', note: 'in alles' }))}
      />,
    )

    const numbers = [...container.querySelectorAll<HTMLElement>('.hf-key-figure-number')]

    // In em: a digit is 0.64, the dash 0.58, the plus 0.62 and the comma 0.34.
    expect(numbers.map((number) => number.style.getPropertyValue('--hf-key-figure-width'))).toEqual([
      '1.92',
      '2.5',
      '2.54',
      '2.26',
    ])
    expect(numbers.every((number) => number.classList.contains('hf-key-figure-number-short'))).toBe(true)
  })

  it('counts a character it has no width for as a whole em, so the figure still fits', () => {
    const { container } = render(<KeyFigures figures={[{ figure: '4×', label: 'raak', note: 'op rij' }, ...figures]} />)

    const number = container.querySelector<HTMLElement>('.hf-key-figure-number')

    expect(number?.style.getPropertyValue('--hf-key-figure-width')).toBe('1.64')
  })

  it('leaves a figure of five characters or more to the rule for long figures', () => {
    const { container } = render(
      <KeyFigures
        figures={[
          { figure: '1.892', label: 'doelpunten', note: 'in alle competities' },
          { figure: '15–10–14', label: 'gewonnen, gelijk, verloren', note: 'in alle competities' },
        ]}
      />,
    )

    for (const number of container.querySelectorAll<HTMLElement>('.hf-key-figure-number')) {
      expect(number.classList.contains('hf-key-figure-number-short')).toBe(false)
      expect(number.getAttribute('style')).toBeNull()
    }
  })

  it('makes only the first number of "x van y" large, with the size of its own length', () => {
    const { container } = render(
      <KeyFigures
        figures={[
          { figure: '16 van de 104', label: 'doelpunten van spelers', note: 'in alle competities' },
          { figure: '2.172 van de 2.414', label: 'doelpunten van spelers' },
          { figure: '19 van 19', label: 'wedstrijden met een opstelling' },
        ]}
      />,
    )

    const numbers = [...container.querySelectorAll<HTMLElement>('.hf-key-figure-number')]

    expect(numbers.map((number) => number.textContent)).toEqual(['16', '2.172', '19'])
    expect(numbers.map((number) => number.classList.contains('hf-key-figure-number-short'))).toEqual([
      true,
      false,
      true,
    ])
    expect(numbers[0]?.style.getPropertyValue('--hf-key-figure-width')).toBe('1.28')
    expect(numbers[1]?.classList.contains('hf-key-figure-number-long')).toBe(true)
    expect(numbers[1]?.classList.contains('hf-key-figure-number-longer')).toBe(false)
    expect([...container.querySelectorAll('.hf-key-figure-of')].map((rest) => rest.textContent)).toEqual([
      'van de 104',
      'van de 2.414',
      'van 19',
    ])
    // "de" and its number are one piece, so they don't break apart.
    expect(container.querySelector('.hf-key-figure-whole')?.textContent).toBe('de 104')
  })

  it('still reads "x van y" as one sentence', () => {
    render(
      <KeyFigures
        figures={[{ figure: '16 van de 104', label: 'doelpunten van spelers', note: 'in alle competities' }]}
      />,
    )

    expect(screen.getByRole('listitem').textContent).toBe('16 van de 104 doelpunten van spelers, in alle competities')
  })

  it('passes other props on', () => {
    const { container } = render(<KeyFigures figures={figures} id="kerngetallen" />)

    expect(container.querySelector('ul#kerngetallen')).not.toBeNull()
  })

  it('puts four figures in two columns, whatever the width, and two or three in the row that wraps', () => {
    const four = [...figures, { figure: '3', label: 'seizoenen', note: 'tussen 2002 en 2005' }]
    const { container, rerender } = render(<KeyFigures figures={four} />)

    expect(container.querySelector('ul.hf-key-figures-four')).not.toBeNull()

    rerender(<KeyFigures figures={figures} />)

    expect(container.querySelector('ul.hf-key-figures-four')).toBeNull()
  })

  it('puts four figures in one row on a wide page only when the row is across', () => {
    const four = [...figures, { figure: '3', label: 'seizoenen', note: 'tussen 2002 en 2005' }]
    const { container, rerender } = render(<KeyFigures across figures={four} />)

    expect(container.querySelector('ul.hf-key-figures-across')).not.toBeNull()

    rerender(<KeyFigures figures={four} />)

    expect(container.querySelector('ul.hf-key-figures-across')).toBeNull()

    rerender(<KeyFigures across figures={figures} />)

    expect(container.querySelector('ul.hf-key-figures-across')).toBeNull()
  })
})

describe('a compact row of KeyFigures', () => {
  const figures = [
    { figure: '2', label: 'seizoenen', note: 'tussen 2020 en 2022' },
    { figure: '44', label: 'wedstrijden' },
  ]

  it('shows each figure with its word and no note', () => {
    render(<KeyFigures compact figures={figures} />)

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['2 seizoenen', '44 wedstrijden'])
    expect(screen.getByRole('list').classList.contains('hf-key-figures-compact')).toBe(true)
  })

  it('leaves the comma out for a figure without a note', () => {
    render(<KeyFigures figures={figures} />)

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      '2 seizoenen, tussen 2020 en 2022',
      '44 wedstrijden',
    ])
  })
})
