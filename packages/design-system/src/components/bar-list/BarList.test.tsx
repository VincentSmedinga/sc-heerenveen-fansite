import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { BarList } from './BarList'

describe('BarList', () => {
  it('gives the name and the number as text and hides the bar from a screen reader', () => {
    const { container } = render(
      <BarList
        rows={[
          { label: '2003/04', value: 8 },
          { label: '2004/05', value: 4 },
        ]}
      />,
    )

    expect(container.textContent).toBe('2003/048' + '2004/054')
    expect(container.querySelectorAll('.hf-bar-list-track[aria-hidden="true"]')).toHaveLength(2)
  })

  it.each([
    { bars: false, values: [5, 2] },
    { bars: true, values: [6, 2] },
    { bars: true, values: [8, 6] },
    { bars: false, values: [8, 7] },
  ])('gives a ranking bars only when the numbers really differ: $values gives $bars (#2650)', ({ bars, values }) => {
    const rows = values.map((value) => ({ label: `rij ${value}`, value }))
    const { container } = render(<BarList ranking rows={rows} />)

    expect(container.querySelector('.hf-bar-list-track') !== null).toBe(bars)
    expect(container.querySelector('.hf-bar-list-plain') !== null).toBe(!bars)
    // The text is the same either way, so a screen reader hears what it heard.
    expect(container.textContent).toBe(values.map((value) => `rij ${value}${value}`).join(''))
  })

  it.each([{ values: [1800, 1764, 1575] }, { values: [1575] }, { values: [3, 2] }])(
    'always gives a ranking with a whole bars, as long as their share of it: $values (#2787)',
    ({ values }) => {
      const rows = values.map((value) => ({ label: `rij ${value}`, value }))
      const { container } = render(<BarList ranking rows={rows} whole={1800} />)
      const fills = [...container.querySelectorAll<HTMLElement>('.hf-bar-list-fill')]

      expect(container.querySelector('.hf-bar-list-plain')).toBeNull()
      expect(fills.map((fill) => Number(fill.style.getPropertyValue('--hf-bar-list-share')))).toEqual(
        values.map((value) => Math.round((value / 1800) * 10000) / 100),
      )
    },
  )

  it('keeps the bars of a list that is no ranking, however close its numbers are', () => {
    const { container } = render(
      <BarList
        rows={[
          { label: 'a', value: 3 },
          { label: 'b', value: 3 },
        ]}
      />,
    )

    expect(container.querySelectorAll('.hf-bar-list-track')).toHaveLength(2)
  })

  it('makes a bar as long as its share of the largest number', () => {
    const { container } = render(
      <BarList
        rows={[
          { label: 'a', value: 8 },
          { label: 'b', value: 4 },
        ]}
      />,
    )
    const fills = [...container.querySelectorAll<HTMLElement>('.hf-bar-list-fill')]

    expect(fills.every((fill) => fill.classList.contains('hf-chart-tone-plain'))).toBe(true)
    expect(fills.map((fill) => fill.style.getPropertyValue('--hf-bar-list-share'))).toEqual(['100', '50'])
  })

  it('gives the number column the width of the longest number, so four digits do not spill', () => {
    const { container } = render(
      <BarList
        rows={[
          { label: 'a', value: 1170 },
          { label: 'b', value: 90 },
        ]}
      />,
    )

    expect(container.querySelector<HTMLElement>('.hf-bar-list')?.style.getPropertyValue('--hf-bar-list-digits')).toBe(
      // Four digits and the point between the thousands.
      '5',
    )
    expect([...container.querySelectorAll('.hf-bar-list-value')].map((value) => value.textContent)).toEqual([
      '1.170',
      '90',
    ])
  })

  it('puts the unit after each number and keeps the bars as long as the numbers', () => {
    const { container } = render(
      <BarList
        rows={[
          { label: 'a', value: 80 },
          { label: 'b', value: 40 },
        ]}
        unit="%"
      />,
    )
    const fills = [...container.querySelectorAll<HTMLElement>('.hf-bar-list-fill')]

    expect(container.textContent).toBe('a80%' + 'b40%')
    expect(fills.map((fill) => fill.style.getPropertyValue('--hf-bar-list-share'))).toEqual(['100', '50'])
    expect(container.querySelector<HTMLElement>('.hf-bar-list')?.style.getPropertyValue('--hf-bar-list-digits')).toBe(
      '3',
    )
  })

  it('shows the text of a row in place of its number, without the unit, and keeps the bar on the number', () => {
    const { container } = render(
      <BarList
        rows={[
          { label: 'a', text: '100%', value: 1800 },
          { label: 'b', text: '87,5%', value: 1575 },
        ]}
        unit=" min"
      />,
    )

    expect(container.textContent).toBe('a100%' + 'b87,5%')
    expect(container.querySelector<HTMLElement>('.hf-bar-list')?.style.getPropertyValue('--hf-bar-list-digits')).toBe(
      '5',
    )
  })

  it('marks only the row that asks for it', () => {
    const { container } = render(
      <BarList
        rows={[
          { label: 'a', value: 8 },
          { highlight: true, label: 'b', value: 4 },
          { highlight: false, label: 'c', value: 2 },
        ]}
      />,
    )
    const rows = [...container.querySelectorAll('.hf-bar-list-row')]

    expect(rows.map((row) => row.classList.contains('hf-bar-list-highlight'))).toEqual([false, true, false])
  })
})

describe('BarList with totals', () => {
  const rows = [
    { label: '2003/04', total: { count: 38, spoken: '16 doelpunten in 38 wedstrijden' }, value: 16 },
    { label: '2004/05', value: 4 },
  ]

  it('shows the total after the number and says the sentence in place of both', () => {
    const { container } = render(<BarList rows={rows} />)
    const [first, second] = [...container.querySelectorAll('.hf-bar-list-value')]

    expect(first?.querySelector('.hf-bar-list-total')?.textContent).toBe('/38')
    expect(first?.querySelectorAll('[aria-hidden="true"]')).toHaveLength(2)
    expect(first?.querySelector('.hf-visually-hidden')?.textContent).toBe('16 doelpunten in 38 wedstrijden')
    // A row without a total shows its number alone, to a screen reader too.
    expect(second?.querySelector('.hf-bar-list-number')?.getAttribute('aria-hidden')).toBeNull()
    expect(second?.textContent).toBe('4')
  })

  it('gives the numbers and the totals a width each, so both line up', () => {
    const { container } = render(<BarList rows={rows} />)
    const list = container.querySelector<HTMLElement>('.hf-bar-list')

    expect(list?.classList.contains('hf-bar-list-totals')).toBe(true)
    expect(list?.style.getPropertyValue('--hf-bar-list-digits')).toBe('2')
    expect(list?.style.getPropertyValue('--hf-bar-list-total-digits')).toBe('2')
  })
})

describe('BarList with a part of a whole', () => {
  const widths = (container: HTMLElement) =>
    [...container.querySelectorAll('.hf-bar-list-row')].map((row) => [
      row.querySelector<HTMLElement>('.hf-bar-list-whole')?.style.getPropertyValue('--hf-bar-list-whole'),
      row.querySelector<HTMLElement>('.hf-bar-list-fill')?.style.getPropertyValue('--hf-bar-list-share'),
    ])
  const season = (value: number, count: number) => ({
    label: `${value}/${count}`,
    total: { count, spoken: `${value} in ${count}` },
    value,
  })

  it('makes each track as long as its whole and each fill as long as its number, on one scale (#2740)', () => {
    const { container } = render(<BarList rows={[season(7, 27), season(16, 38), season(9, 19)]} />)

    expect(widths(container)).toEqual([
      ['71.05', '18.42'],
      ['100', '42.11'],
      ['50', '23.68'],
    ])
  })

  it('gives a row without a total a fill on the same scale and no track', () => {
    const { container } = render(<BarList rows={[season(10, 40), { label: 'b', value: 20 }]} />)

    expect(widths(container)).toEqual([
      ['100', '25'],
      [undefined, '50'],
    ])
    expect(container.querySelectorAll('.hf-bar-list-parts')).toHaveLength(2)
  })

  it('makes the bar as long as the number when that is above its total', () => {
    const { container } = render(<BarList rows={[season(12, 8), season(2, 6)]} />)

    expect(widths(container)).toEqual([
      ['100', '100'],
      ['50', '16.67'],
    ])
  })

  it('keeps the scale at the largest number without a total when that is the largest of all', () => {
    const { container } = render(<BarList rows={[season(1, 10), { label: 'b', value: 20 }]} />)

    expect(widths(container)).toEqual([
      ['50', '5'],
      [undefined, '100'],
    ])
  })

  it('fills a share of `whole`, on a full track', () => {
    const rows = [
      { label: 'a', value: 40 },
      { label: 'b', value: 20 },
    ]
    const { container } = render(<BarList ranking rows={rows} whole={100} />)

    expect(widths(container)).toEqual([
      [undefined, '40'],
      [undefined, '20'],
    ])
    expect(container.querySelector('.hf-bar-list-parts')).toBeNull()
  })
})

describe('BarList with a number we do not know', () => {
  const rows = [
    { label: '2002/03', total: { count: 30, spoken: '9 keer de nul in 30 wedstrijden' }, value: 9 },
    { label: '2003/04', missing: 'niet bekend' },
    { label: '2004/05', value: 0 },
  ]

  it('shows a dash and no bar, and says the word, so it differs from a nought', () => {
    const { container } = render(<BarList rows={rows} />)
    const [, unknown, nought] = [...container.querySelectorAll('.hf-bar-list-row')]

    expect(unknown?.querySelector('.hf-bar-list-track')).toBeNull()
    expect(unknown?.querySelector('.hf-bar-list-missing .hf-bar-list-number')?.textContent).toBe('–')
    expect(unknown?.querySelector('.hf-visually-hidden')?.textContent).toBe('niet bekend')
    expect(nought?.querySelector('.hf-bar-list-track')).not.toBeNull()
    expect(nought?.querySelector('.hf-bar-list-value')?.textContent).toBe('0')
  })

  it('leaves the other bars on the scale of the largest whole', () => {
    const { container } = render(<BarList rows={rows} />)

    expect(
      container.querySelector<HTMLElement>('.hf-bar-list-fill')?.style.getPropertyValue('--hf-bar-list-share'),
    ).toBe('30')
  })
})

describe('BarList with a track that has parts', () => {
  const season = (value: number, count: number, noLineUp: number, toPlay: number) => ({
    label: `${value}/${count}/${toPlay}`,
    total: { count, noLineUp, spoken: `${value} van ${count}`, toPlay },
    value,
  })
  const parts = (row: Element) =>
    [...row.querySelectorAll<HTMLElement>('.hf-bar-list-segments > span')].map((part) => [
      part.className,
      part.style.flexGrow,
    ])
  const rows = (container: HTMLElement) => [...container.querySelectorAll('.hf-bar-list-row')]

  it('shows the matches without a line-up and those to come apart from the grey, each as long as its count', () => {
    const { container } = render(<BarList rows={[season(3, 36, 8, 0), season(19, 19, 0, 18)]} />)
    const [first, second] = rows(container)

    expect(parts(first!)).toEqual([
      ['hf-bar-list-fill hf-chart-tone-plain', '3'],
      ['hf-bar-list-known', '25'],
      ['hf-bar-list-unknown', '8'],
    ])
    expect(parts(second!)).toEqual([
      ['hf-bar-list-fill hf-chart-tone-plain', '19'],
      ['hf-bar-list-to-play', '18'],
    ])
  })

  it('makes the track as long as what was played and what is to come, on one scale', () => {
    const { container } = render(<BarList rows={[season(20, 40, 0, 0), season(19, 19, 0, 18)]} />)
    const [first, second] = rows(container).map((row) =>
      row.querySelector<HTMLElement>('.hf-bar-list-whole')?.style.getPropertyValue('--hf-bar-list-whole'),
    )

    expect([first, second]).toEqual(['100', '92.5'])
    // The number behind the bar is what was played, not the length of the track.
    expect(container.querySelectorAll('.hf-bar-list-total')[1]?.textContent).toBe('/19')
  })

  it('leaves out a fill of nought, and has no second fill beside the parts', () => {
    const { container } = render(<BarList rows={[season(0, 4, 4, 2), season(1, 4, 0, 0)]} />)
    const [first, second] = rows(container)

    expect(parts(first!)).toEqual([
      ['hf-bar-list-unknown', '4'],
      ['hf-bar-list-to-play', '2'],
    ])
    expect(second!.querySelectorAll('.hf-bar-list-fill')).toHaveLength(1)
  })

  it('never lets the matches without a line-up cover one he played', () => {
    const { container } = render(<BarList rows={[season(5, 6, 3, 0)]} />)

    expect(parts(rows(container)[0]!)).toEqual([
      ['hf-bar-list-fill hf-chart-tone-plain', '5'],
      ['hf-bar-list-unknown', '1'],
    ])
  })

  it('leaves a track without these numbers as one', () => {
    const { container } = render(<BarList rows={[{ label: 'x', total: { count: 4, spoken: '1 van 4' }, value: 1 }]} />)

    expect(container.querySelector('.hf-bar-list-segments')).toBeNull()
    expect(container.querySelector('.hf-bar-list-whole')?.childElementCount).toBe(0)
  })

  it('has a key with the parts it is given, hidden from a screen reader, and none without a part', () => {
    const { container, rerender } = render(<BarList.Legend parts={[{ label: 'Nog te spelen', part: 'to-play' }]} />)
    const legend = container.querySelector('.hf-bar-list-legend')

    expect(legend?.getAttribute('aria-hidden')).toBe('true')
    expect(legend?.textContent).toBe('Nog te spelen')
    expect(legend?.querySelector('.hf-bar-list-swatch.hf-bar-list-to-play')).not.toBeNull()

    rerender(<BarList.Legend parts={[]} />)
    expect(container.querySelector('.hf-bar-list-legend')).toBeNull()
  })
})
