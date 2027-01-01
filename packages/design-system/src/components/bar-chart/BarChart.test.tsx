import { fireEvent, render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { BarChart, type BarChartBar, type BarChartPair } from './BarChart'
import { type BarChartSlice, type BarChartSliceName } from './slices'

const win: BarChartBar = { tone: 'positive', value: 3 }
const draw: BarChartBar = { tone: 'neutral', value: 1 }
const loss: BarChartBar = { tone: 'negative', value: 0 }

const bars = [win, draw, loss, null, null, null]

/** The share of the chart each bar fills, by place; `null` for a place with no bar. */
const sharesOf = (container: HTMLElement) =>
  [...container.querySelectorAll('.hf-bar-chart-slot')].map((slot) => {
    const bar = slot.querySelector<HTMLElement>('.hf-bar-chart-bar')

    return bar ? Number(bar.style.getPropertyValue('--hf-bar-chart-share')) : null
  })

describe('BarChart', () => {
  it('is hidden from a screen reader, which gets the same numbers as text', () => {
    const { container } = render(<BarChart bars={bars} max={3} />)

    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelector('a, button, input, [tabindex]')).toBeNull()
  })

  it('has a place for every bar, also a place with no bar, in a grid of that many columns', () => {
    const { container } = render(<BarChart bars={bars} max={3} />)

    expect(container.querySelectorAll('.hf-bar-chart-slot')).toHaveLength(6)
    expect((container.firstElementChild as HTMLElement).style.getPropertyValue('--hf-bar-chart-slots')).toBe('6')
  })

  it('makes a bar as high as its value is a share of the maximum', () => {
    const { container } = render(<BarChart bars={bars} max={3} />)

    expect(sharesOf(container)).toEqual([100, 33.33, 0, null, null, null])
  })

  it('draws no bar for an empty place, and a small one on the ground for a value of 0', () => {
    const { container } = render(<BarChart bars={bars} max={3} />)

    expect(container.querySelectorAll('.hf-bar-chart-bar')).toHaveLength(3)
    expect(container.querySelectorAll('.hf-bar-chart-stub')).toHaveLength(1)
    expect(container.querySelectorAll('.hf-bar-chart-slot')[2]?.querySelector('.hf-bar-chart-stub')).not.toBeNull()
  })

  it('shows nothing for a value of 0 when the zero is none', () => {
    const { container } = render(<BarChart bars={bars} max={3} zero="none" />)

    expect(container.querySelectorAll('.hf-bar-chart-bar')).toHaveLength(2)
    expect(container.querySelector('.hf-bar-chart-stub')).toBeNull()
  })

  it('hatches only the bars that ask for it, and gives them the height, the tone and the label of a plain bar', () => {
    const { container } = render(
      <BarChart
        bars={[
          { label: '12', tone: 'plain', value: 2 },
          { hatched: true, label: '30', tone: 'plain', value: 3 },
          { hatched: false, tone: 'plain', value: 1 },
          { hatched: true, tone: 'plain', value: 0 },
        ]}
        max={4}
      />,
    )
    const drawn = [...container.querySelectorAll<HTMLElement>('.hf-bar-chart-bar')]

    expect(drawn.map((bar) => bar.classList.contains('hf-bar-chart-bar-hatched'))).toEqual([false, true, false, true])
    expect(sharesOf(container)).toEqual([50, 75, 25, 0])
    expect(drawn.every((bar) => bar.classList.contains('hf-chart-tone-plain'))).toBe(true)
    expect(drawn[1]?.querySelector('.hf-bar-chart-bar-label')?.textContent).toBe('30')
    expect(drawn[3]?.classList.contains('hf-bar-chart-stub')).toBe(true)
  })

  it('draws a chart without a hatched bar as it was, with no class for the pattern', () => {
    const { container } = render(<BarChart bars={bars} max={3} />)

    expect(container.querySelector('.hf-bar-chart-bar-hatched')).toBeNull()
  })

  it('hatches one bar of a pair, and keeps the pair side by side', () => {
    const { container } = render(
      <BarChart
        bars={[
          [
            { tone: 'positive', value: 2 },
            { hatched: true, tone: 'negative', value: 1 },
          ],
        ]}
        max={3}
      />,
    )
    const [first, second] = container.querySelectorAll('.hf-bar-chart-bar')

    expect(first?.classList.contains('hf-bar-chart-bar-hatched')).toBe(false)
    expect(second?.classList.contains('hf-bar-chart-bar-hatched')).toBe(true)
    expect(second?.classList.contains('hf-bar-chart-bar-second')).toBe(true)
  })

  it('draws a trend over a hatched bar as over a plain one', () => {
    const { container } = render(
      <BarChart bars={[{ hatched: true, tone: 'plain', value: 2 }, win]} max={3}>
        <BarChart.Trend labels={['een', 'twee']} values={[1, 2]} />
      </BarChart>,
    )

    expect(container.querySelector('.hf-bar-chart-bar-hatched')).not.toBeNull()
    expect(container.querySelector('.hf-bar-chart-trend-line')).not.toBeNull()
    expect(container.querySelector('.hf-bar-chart-trend')).not.toBeNull()
  })

  it('gives a bar the tone class of its tone, which gives it its colour', () => {
    const { container } = render(<BarChart bars={bars} max={3} />)

    expect(
      [...container.querySelectorAll('.hf-bar-chart-bar')].map((bar) =>
        [...bar.classList].find((name) => name.startsWith('hf-chart-tone-')),
      ),
    ).toEqual(['hf-chart-tone-positive', 'hf-chart-tone-neutral', 'hf-chart-tone-negative'])
  })

  it('keeps a value past the maximum or below 0 on the chart', () => {
    const { container } = render(
      <BarChart
        bars={[
          { tone: 'positive', value: 9 },
          { tone: 'negative', value: -2 },
        ]}
        max={3}
      />,
    )

    expect(sharesOf(container)).toEqual([100, 0])
  })

  it('draws a line across the chart at every tick above 0, and the numbers of all ticks at the side', () => {
    const { container } = render(<BarChart bars={bars} max={3} ticks={[0, 1, 3]} />)

    expect(
      [...container.querySelectorAll<HTMLElement>('.hf-bar-chart-guide')].map((guide) =>
        guide.style.getPropertyValue('--hf-bar-chart-at'),
      ),
    ).toEqual(['33.33', '100'])
    expect([...container.querySelectorAll('.hf-bar-chart-scale-number')].map((number) => number.textContent)).toEqual([
      '0',
      '1',
      '3',
    ])
  })

  it('writes the numbers at the side with the text the page gives', () => {
    const { container } = render(
      <BarChart bars={bars} max={3000} ticks={[1000, 3000]} tickText={(value) => `${value / 1000} duizend`} />,
    )

    expect([...container.querySelectorAll('.hf-bar-chart-scale-number')].map((number) => number.textContent)).toEqual([
      '1 duizend',
      '3 duizend',
    ])
  })

  it('draws a dashed divider on the edge between two places, and leaves out one outside the chart', () => {
    const { container } = render(
      <BarChart bars={Array.from({ length: 34 }, () => null)} dividers={[0, 12, 34, 40]} max={3} />,
    )

    expect(
      [...container.querySelectorAll<HTMLElement>('.hf-bar-chart-divider')].map((divider) =>
        divider.style.getPropertyValue('--hf-bar-chart-across'),
      ),
    ).toEqual(['35.29'])
    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true')
  })

  it('has no dividers by default', () => {
    const { container } = render(<BarChart bars={bars} max={3} />)

    expect(container.querySelector('.hf-bar-chart-divider')).toBeNull()
  })

  it('has no guides or numbers at the side without ticks', () => {
    const { container } = render(<BarChart bars={bars} max={3} />)

    expect(container.querySelector('.hf-bar-chart-guide, .hf-bar-chart-scale-number')).toBeNull()
  })

  it('numbers the places from 1 under the ground, and writes the caption', () => {
    const { container } = render(
      <BarChart axis={{ title: 'Speelronde' }} bars={Array.from({ length: 34 }, () => null)} max={3} />,
    )

    expect([...container.querySelectorAll('.hf-bar-chart-number')].map((number) => number.textContent)).toEqual([
      '1',
      '5',
      '10',
      '15',
      '20',
      '25',
      '30',
      '34',
    ])
    expect(container.querySelector('.hf-bar-chart-title')?.textContent).toBe('Speelronde')
  })

  it('marks the numbers only a chart with room shows: every tenth from 8rem, every fifth from 24rem', () => {
    const { container } = render(<BarChart bars={Array.from({ length: 34 }, () => null)} max={3} />)
    const numbersFrom = (width: string) =>
      [...container.querySelectorAll('.hf-bar-chart-number')]
        .filter((number) =>
          width === ''
            ? !number.className.includes('-from-')
            : number.classList.contains(`hf-bar-chart-number-from-${width}`),
        )
        .map((number) => number.textContent)

    expect(numbersFrom('')).toEqual(['1', '20'])
    expect(numbersFrom('8')).toEqual(['10', '30'])
    expect(numbersFrom('24')).toEqual(['5', '15', '25', '34'])
  })

  it('puts a number under the middle of its place', () => {
    const { container } = render(<BarChart bars={Array.from({ length: 34 }, () => null)} max={3} />)
    const first = container.querySelector<HTMLElement>('.hf-bar-chart-number')!

    expect(Number(first.style.getPropertyValue('--hf-bar-chart-across'))).toBeCloseTo((0.5 / 34) * 100, 1)
  })

  it('takes the text of a number from labelOf, with the place counted from 0', () => {
    const { container } = render(
      <BarChart axis={{ labelOf: (slot) => `R${slot + 1}` }} bars={Array.from({ length: 12 }, () => null)} max={3} />,
    )

    expect(container.querySelector('.hf-bar-chart-number')?.textContent).toBe('R1')
  })

  it('puts the numbers the page picks under the places it picks, all of them also on a narrow chart', () => {
    const { container } = render(
      <BarChart
        axis={{
          labels: [
            { at: 1, text: '90' },
            { at: 5.5, text: '95' },
          ],
          title: 'Seizoen',
        }}
        bars={Array.from({ length: 10 }, () => null)}
        max={3}
      />,
    )
    const numbers = [...container.querySelectorAll<HTMLElement>('.hf-bar-chart-number')]

    expect(numbers.map((number) => number.textContent)).toEqual(['90', '95'])
    expect(numbers.map((number) => number.style.getPropertyValue('--hf-bar-chart-across'))).toEqual(['10', '55'])
    expect(container.querySelector('[class*="hf-bar-chart-number-from-"]')).toBeNull()
    expect(container.querySelector('.hf-bar-chart-title')?.textContent).toBe('Seizoen')
  })

  it('gives an optional number the class of the width of the chart it shows from, the first none', () => {
    const { container } = render(
      <BarChart
        axis={{
          labels: [0, 5, 10, 15, 20, 25, 30].map((place) => ({
            at: place + 0.5,
            optional: true,
            text: String(1990 + place),
          })),
        }}
        bars={Array.from({ length: 36 }, () => null)}
        max={3}
      />,
    )

    expect(
      [...container.querySelectorAll('.hf-bar-chart-number')].map((number) =>
        [...number.classList].filter((name) => name.startsWith('hf-bar-chart-number-')),
      ),
    ).toEqual([
      ['hf-bar-chart-number-first'],
      ['hf-bar-chart-number-from-32'],
      ['hf-bar-chart-number-from-12'],
      ['hf-bar-chart-number-from-32'],
      ['hf-bar-chart-number-from-8'],
      ['hf-bar-chart-number-from-32'],
      ['hf-bar-chart-number-from-12', 'hf-bar-chart-number-last'],
    ])
  })

  it('leaves out an optional number that has no room at any width, and keeps one that is not optional', () => {
    const years = Array.from({ length: 11 }, (_, index) => ({
      at: index * 5 + 0.5,
      optional: true,
      text: String(1990 + index * 5),
    }))
    const { container } = render(
      <BarChart
        axis={{ labels: [...years, { at: 118, text: 'Nu' }] }}
        bars={Array.from({ length: 120 }, () => null)}
        max={3}
      />,
    )
    const numbers = [...container.querySelectorAll('.hf-bar-chart-number')]

    expect(numbers.map((number) => number.textContent)).toEqual(['1990', '2000', '2010', '2020', '2030', '2040', 'Nu'])
    // A number that is not optional always shows, and is not moved at an end of the plot.
    expect(numbers.at(-1)?.className).toBe('hf-bar-chart-number')
  })

  it('draws every number, its own and those the page picks, as the element that has the stroke', () => {
    const empty = (length: number) => Array.from({ length }, () => null)
    const own = render(<BarChart bars={empty(34)} max={3} />)
    const picked = render(<BarChart axis={{ labels: [{ at: 4.5, text: '5' }] }} bars={empty(10)} max={3} />)

    for (const { container } of [own, picked]) {
      const row = container.querySelector('.hf-bar-chart-numbers')!

      expect(row.children.length).toBeGreaterThan(0)
      expect([...row.children].filter((child) => !child.classList.contains('hf-bar-chart-number'))).toEqual([])
    }
  })

  it('has no numbers or caption when the axis is false', () => {
    const { container } = render(<BarChart axis={false} bars={bars} max={3} />)

    expect(container.querySelector('.hf-bar-chart-axis')).toBeNull()
  })

  it('passes other props to the element', () => {
    const { container } = render(<BarChart bars={bars} className="extra" data-testid="chart" max={3} />)

    expect(container.querySelector('[data-testid="chart"]')?.classList.contains('hf-bar-chart')).toBe(true)
    expect(container.querySelector('[data-testid="chart"]')?.classList.contains('extra')).toBe(true)
  })
})

describe('BarChart with pairs of bars', () => {
  const pairs: (null | readonly [BarChartBar, BarChartBar])[] = [
    [
      { label: '7', tone: 'plain', value: 7 },
      { label: '9', tone: 'negative', value: 9 },
    ],
    [
      { label: '0', tone: 'plain', value: 0 },
      { label: '4', tone: 'negative', value: 4 },
    ],
    null,
  ]

  /** The bars of each place, as their share of the chart and their tone. */
  const placesOf = (container: HTMLElement) =>
    [...container.querySelectorAll('.hf-bar-chart-slot')].map((slot) =>
      [...slot.querySelectorAll<HTMLElement>('.hf-bar-chart-bar')].map((bar) => [
        Number(bar.style.getPropertyValue('--hf-bar-chart-share')),
        [...bar.classList].find((name) => name.startsWith('hf-chart-tone-')),
      ]),
    )

  it('puts two bars on a place, the first before the second, on one scale', () => {
    const { container } = render(<BarChart bars={pairs} max={12} />)

    expect(container.querySelectorAll('.hf-bar-chart-slot')).toHaveLength(3)
    expect(placesOf(container)).toEqual([
      [
        [58.33, 'hf-chart-tone-plain'],
        [75, 'hf-chart-tone-negative'],
      ],
      [
        [0, 'hf-chart-tone-plain'],
        [33.33, 'hf-chart-tone-negative'],
      ],
      [],
    ])
  })

  it('marks a place with a pair, and not a place with one bar or none', () => {
    const { container } = render(<BarChart bars={[...pairs, { tone: 'plain', value: 3 }]} max={12} />)

    expect(
      [...container.querySelectorAll('.hf-bar-chart-slot')].map((slot) =>
        slot.classList.contains('hf-bar-chart-slot-pair'),
      ),
    ).toEqual([true, true, false, false])
  })

  it('draws a pair with a value of 0 as a stub on the ground, with its 0, and an empty place as nothing', () => {
    const { container } = render(<BarChart bars={pairs} max={12} />)
    const [stub] = container.querySelectorAll('.hf-bar-chart-stub')

    expect(container.querySelectorAll('.hf-bar-chart-stub')).toHaveLength(1)
    expect(stub?.closest('.hf-bar-chart-slot')).toBe(container.querySelectorAll('.hf-bar-chart-slot')[1])
    expect(stub?.textContent).toBe('0')
    expect(container.querySelectorAll('.hf-bar-chart-slot')[2]?.children).toHaveLength(0)
  })

  it('keeps the second bar in its own column when the first has none, with a zero that is none', () => {
    const { container } = render(<BarChart bars={pairs} max={12} zero="none" />)
    const slot = container.querySelectorAll('.hf-bar-chart-slot')[1]!

    expect(slot.querySelectorAll('.hf-bar-chart-bar')).toHaveLength(1)
    expect(slot.querySelector('.hf-bar-chart-bar')?.classList.contains('hf-bar-chart-bar-second')).toBe(true)
  })

  it('writes the value above each bar, and makes room for it above the chart', () => {
    const { container } = render(<BarChart bars={pairs} max={12} />)

    expect([...container.querySelectorAll('.hf-bar-chart-bar-label')].map((label) => label.textContent)).toEqual([
      '7',
      '9',
      '0',
      '4',
    ])
    expect(container.firstElementChild?.classList.contains('hf-bar-chart-labelled')).toBe(true)
  })

  it('shows the texts above the bars from the width of the chart that has room for all of them', () => {
    const single = render(
      <BarChart
        bars={[
          { label: '7', tone: 'plain', value: 7 },
          { label: '14', tone: 'plain', value: 14 },
          null,
          null,
          null,
          null,
        ]}
        max={14}
      />,
    )
    const crowded = render(
      <BarChart
        bars={Array.from(
          { length: 5 },
          () =>
            [
              { label: '12345', tone: 'plain', value: 1 },
              { label: '1', tone: 'negative', value: 1 },
            ] as const,
        )}
        max={1}
      />,
    )

    expect(single.container.firstElementChild?.classList.contains('hf-bar-chart-labels-from-12')).toBe(true)
    // Texts that are wider than the two bars of a pair never have room, so none of them shows.
    expect(crowded.container.firstElementChild?.classList.contains('hf-bar-chart-labels-none')).toBe(true)
  })

  it('shows the texts above the bars of tight pairs from a chart of 15rem', () => {
    const bars = Array.from(
      { length: 6 },
      () =>
        [
          { label: '545', tone: 'positive', value: 2 },
          { label: '410', tone: 'negative', value: 1 },
        ] as const,
    )
    const loose = render(<BarChart bars={bars} max={2} />)
    const tight = render(<BarChart bars={bars} max={2} tight />)

    expect(loose.container.firstElementChild?.classList.contains('hf-bar-chart-labels-from-32')).toBe(true)
    expect(tight.container.firstElementChild?.classList.contains('hf-bar-chart-labels-from-15')).toBe(true)
    expect(tight.container.firstElementChild?.classList.contains('hf-bar-chart-tight')).toBe(true)
    expect(loose.container.firstElementChild?.classList.contains('hf-bar-chart-tight')).toBe(false)
  })

  it('makes room above the chart when only the second bar of a pair has a value above it', () => {
    const { container } = render(
      <BarChart
        bars={[
          [
            { tone: 'plain', value: 1 },
            { label: '2', tone: 'negative', value: 2 },
          ],
        ]}
        max={2}
      />,
    )

    expect(container.firstElementChild?.classList.contains('hf-bar-chart-labelled')).toBe(true)
  })

  it('has the same output for bars without pairs as before: no class of a pair anywhere', () => {
    const { container } = render(<BarChart bars={bars} max={3} />)

    expect(container.innerHTML).not.toMatch(/pair|second/u)
    expect([...container.querySelectorAll('.hf-bar-chart-slot')].map((slot) => slot.className)).toEqual(
      Array.from({ length: 6 }, () => 'hf-bar-chart-slot'),
    )
  })

  it('is hidden from a screen reader and takes no focus, also with pairs', () => {
    const { container } = render(<BarChart bars={pairs} max={12} />)

    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelector('a, button, input, [tabindex]')).toBeNull()
  })

  it('gives a number under a place a short and a long text, and a plain one just its text', () => {
    const { container } = render(
      <BarChart
        axis={{
          labels: [
            { at: 0.5, text: '0' },
            { at: 1.5, text: { long: '4 of meer', short: '4+' } },
          ],
        }}
        bars={[null, null]}
        max={3}
      />,
    )
    const [plain, both] = [...container.querySelectorAll('.hf-bar-chart-number')]

    expect(plain?.children).toHaveLength(0)
    expect(plain?.textContent).toBe('0')
    expect(both?.querySelector('.hf-bar-chart-text-short')?.textContent).toBe('4+')
    expect(both?.querySelector('.hf-bar-chart-text-long')?.textContent).toBe('4 of meer')
  })

  it('takes the short and the long text from labelOf too', () => {
    const { container } = render(
      <BarChart
        axis={{ labelOf: (slot) => ({ long: `plek ${slot + 1}`, short: String(slot + 1) }) }}
        bars={[null, null]}
        max={3}
      />,
    )

    expect(container.querySelector('.hf-bar-chart-number .hf-bar-chart-text-long')?.textContent).toBe('plek 1')
  })
})

describe('BarChart.Swatch', () => {
  it('is a decoration, in the class of the tone of its bar', () => {
    const { container } = render(<BarChart.Swatch tone="negative" />)
    const swatch = container.firstElementChild!

    expect(swatch.getAttribute('aria-hidden')).toBe('true')
    expect(swatch.classList.contains('hf-bar-chart-swatch')).toBe(true)
    expect(swatch.classList.contains('hf-chart-tone-negative')).toBe(true)
    expect(swatch.textContent).toBe('')
  })

  it('passes other props to the element', () => {
    const { container } = render(<BarChart.Swatch className="extra" data-testid="key" tone="plain" />)

    expect(container.querySelector('[data-testid="key"]')?.classList.contains('extra')).toBe(true)
  })
})

describe('BarChart.WithTable', () => {
  it('holds its children in the order they come, and passes other props', () => {
    const { container } = render(
      <BarChart.WithTable className="extra" data-testid="layout">
        <p>legend</p>
        <p>chart</p>
        <p>sentence</p>
        <p>table</p>
      </BarChart.WithTable>,
    )
    const layout = container.querySelector('[data-testid="layout"]')!

    expect(layout.classList.contains('hf-bar-chart-with-table')).toBe(true)
    expect(layout.classList.contains('extra')).toBe(true)
    expect(
      [...layout.querySelector('.hf-bar-chart-with-table-body')!.children].map((child) => child.textContent),
    ).toEqual(['legend', 'chart', 'sentence', 'table'])
  })
})

describe('BarChart.Trend', () => {
  const values = [null, null, 1, 2, 3, null]

  it('is hidden from a screen reader and cannot be focused', () => {
    const { container } = render(
      <BarChart bars={bars} max={3}>
        <BarChart.Trend values={values} />
      </BarChart>,
    )
    const svg = container.querySelector('svg')

    expect(svg?.getAttribute('aria-hidden')).toBe('true')
    expect(svg?.getAttribute('focusable')).toBe('false')
    expect(container.querySelector('svg title, svg desc')).toBeNull()
  })

  it('draws in units of one place wide, stretched over the chart', () => {
    const { container } = render(
      <BarChart bars={bars} max={3}>
        <BarChart.Trend values={values} />
      </BarChart>,
    )
    const svg = container.querySelector('svg')!

    expect(svg.getAttribute('viewBox')).toBe('0 0 6 100')
    expect(svg.getAttribute('preserveAspectRatio')).toBe('none')
  })

  it('takes the scale of the chart it sits in', () => {
    const { container } = render(
      <BarChart bars={bars} max={4}>
        <BarChart.Trend curve="straight" values={[null, null, 2, 4, null, null]} />
      </BarChart>,
    )

    expect(container.querySelector('.hf-bar-chart-trend-line')?.getAttribute('d')).toBe('M2.5 50 L3.5 0')
  })

  it('draws the edge and the line from the same path, and the edge first so it is under the line', () => {
    const { container } = render(
      <BarChart bars={bars} max={3}>
        <BarChart.Trend values={values} />
      </BarChart>,
    )
    const paths = [...container.querySelectorAll('svg path')]

    expect(paths.map((path) => path.getAttribute('class'))).toEqual([
      'hf-bar-chart-trend-edge',
      'hf-bar-chart-trend-line',
    ])
    expect(paths[0]?.getAttribute('d')).toBe(paths[1]?.getAttribute('d'))
  })

  it('leaves out the edge when asked', () => {
    const { container } = render(
      <BarChart bars={bars} max={3}>
        <BarChart.Trend edge={false} values={values} />
      </BarChart>,
    )

    expect(container.querySelector('.hf-bar-chart-trend-edge')).toBeNull()
  })

  it('puts a dot on the last point, in the middle of its place at the height of its value', () => {
    const { container } = render(
      <BarChart bars={bars} max={3}>
        <BarChart.Trend values={[null, null, 1, 2, 3, null]} />
      </BarChart>,
    )
    const dot = container.querySelector<HTMLElement>('.hf-bar-chart-trend-dot')!

    expect(Number(dot.style.getPropertyValue('--hf-bar-chart-across'))).toBeCloseTo((4.5 / 6) * 100, 1)
    expect(dot.style.getPropertyValue('--hf-bar-chart-at')).toBe('100')
  })

  it('draws a dotted stretch for the places that are apart, joined to the line on both sides', () => {
    const { container } = render(
      <BarChart bars={bars} max={4}>
        <BarChart.Trend apart={[null, 1, 2, null, null, null]} endDot={false} values={[4, null, null, 4, 3, 2]} />
      </BarChart>,
    )
    const apart = container.querySelector('.hf-bar-chart-trend-apart')!.getAttribute('d')!
    const line = container.querySelector('.hf-bar-chart-trend-line')!.getAttribute('d')!

    // The dotted path starts on the first place and ends on the fourth, which are on the line.
    expect(apart).toMatch(/^M0\.5 /u)
    expect(apart).toMatch(/3\.5 [\d.]+$/u)
    // The line itself has a gap where the dotted stretch is: it has no curve from place 1.
    expect(line).not.toMatch(/^M0\.5 [\d.]+ C/u)
  })

  it('draws a stretch that is apart under the ground for values below 0, and keeps the line above it', () => {
    const { container } = render(
      <BarChart bars={bars} max={4}>
        <BarChart.Trend apart={[null, -1, -2, null, null, null]} endDot={false} values={[4, null, null, 4, 3, 2]} />
      </BarChart>,
    )
    const heightsOf = (selector: string) =>
      [
        ...container
          .querySelector(selector)!
          .getAttribute('d')!
          .matchAll(/-?[\d.]+ (-?[\d.]+)/gu),
      ].map(([, y]) => Number(y))

    expect(Math.max(...heightsOf('.hf-bar-chart-trend-apart'))).toBe(150)
    expect(Math.max(...heightsOf('.hf-bar-chart-trend-line'))).toBeLessThanOrEqual(100)
  })

  it('draws a second line dotted in sand, on its own and under the line', () => {
    const { container } = render(
      <BarChart bars={bars} max={4}>
        <BarChart.Trend compare={[2, 2, 3, 3, null, null]} endDot={false} values={[4, 4, 3, 2, 1, 0]} />
      </BarChart>,
    )
    const paths = [...container.querySelectorAll('svg.hf-bar-chart-trend path')].map((path) =>
      path.getAttribute('class'),
    )
    const compare = container.querySelector('.hf-bar-chart-trend-apart')!.getAttribute('d')!

    // It goes through the four places it has, does not join the line, and is drawn first.
    expect(compare).toMatch(/^M0\.5 50/u)
    expect(compare).toMatch(/3\.5 25$/u)
    expect(paths.indexOf('hf-bar-chart-trend-apart')).toBeLessThan(paths.indexOf('hf-bar-chart-trend-line'))
    expect(container.querySelector('.hf-bar-chart-trend-line')!.getAttribute('d')).toMatch(/^M0\.5 0/u)
  })

  it('has no dotted line for a second line without values, and the scale counts it', () => {
    const { container } = render(
      <BarChart bars={bars} max={4}>
        <BarChart.Trend compare={[null, null, null, null, null, null]} values={values} />
      </BarChart>,
    )

    expect(container.querySelector('.hf-bar-chart-trend-apart')).toBeNull()

    // Outside a chart the scale is the largest value of either line.
    const { container: alone } = render(<BarChart.Trend compare={[8, 4]} values={[2, 1]} />)

    expect(alone.querySelector('.hf-bar-chart-trend-apart')!.getAttribute('d')).toMatch(/^M0\.5 0/u)
  })

  it('gives a tooltip at a place that only the second line has', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      bottom: 64,
      height: 64,
      left: 0,
      right: 600,
      toJSON: () => ({}),
      top: 0,
      width: 600,
      x: 0,
      y: 0,
    })

    const { container } = render(
      <BarChart bars={bars} max={4}>
        <BarChart.Trend
          compare={[1, 1, 1, 1, 2, 2]}
          labels={['a', 'b', 'c', 'd', 'e', 'f']}
          values={[3, 3, 3, 3, null, null]}
        />
      </BarChart>,
    )

    fireEvent.pointerMove(container.querySelector('.hf-bar-chart-pointer')!, { clientX: 590, pointerType: 'mouse' })
    expect(container.querySelector('.hf-tooltip')?.textContent).toBe('f')

    vi.restoreAllMocks()
  })

  it('gives the tooltip of the nearest bar with one, at the top of that bar', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      bottom: 64,
      height: 64,
      left: 0,
      right: 600,
      toJSON: () => ({}),
      top: 0,
      width: 600,
      x: 0,
      y: 0,
    })

    const { container } = render(
      <BarChart
        bars={[
          { tone: 'plain', tooltip: 'een', value: 1 },
          { hatched: true, tone: 'plain', tooltip: 'twee', value: 2 },
          { tone: 'plain', value: 4 },
          null,
        ]}
        max={4}
      />,
    )
    const layer = container.querySelector('.hf-bar-chart-pointer')!

    // Over the third and the fourth place the second bar is the nearest with a tooltip.
    fireEvent.pointerMove(layer, { clientX: 590, pointerType: 'mouse' })
    expect(container.querySelector('.hf-tooltip')?.textContent).toBe('twee')
    expect(
      container.querySelector<HTMLElement>('.hf-bar-chart-trend-dot')?.style.getPropertyValue('--hf-bar-chart-at'),
    ).toBe('50')

    fireEvent.pointerMove(layer, { clientX: 10, pointerType: 'mouse' })
    expect(container.querySelector('.hf-tooltip')?.textContent).toBe('een')

    vi.restoreAllMocks()
  })

  it('has no pointer without a tooltip on a bar', () => {
    const { container } = render(<BarChart bars={bars} max={3} />)

    expect(container.querySelector('.hf-bar-chart-pointer')).toBeNull()
  })

  it('starts the numbers at the place asked, that first one at its stroke', () => {
    const { container } = render(<BarChart axis={{ from: 2 }} bars={bars} max={3} />)
    const numbers = [...container.querySelectorAll('.hf-bar-chart-number')]

    expect(numbers.map((number) => number.textContent)).toEqual(['3'])
    expect(numbers[0]!.className).toContain('hf-bar-chart-number-start')
  })

  it('centres every number without a place to start at', () => {
    const { container } = render(<BarChart bars={bars} max={3} />)

    expect(container.querySelector('.hf-bar-chart-number')).not.toBeNull()
    expect(container.querySelector('.hf-bar-chart-number-start')).toBeNull()
  })

  it('has no dotted stretch without places that are apart, and a value between gaps gets a dot', () => {
    const { container } = render(
      <BarChart bars={bars} max={3}>
        <BarChart.Trend endDot={false} values={[1, null, 2, 3, null, null]} />
      </BarChart>,
    )

    expect(container.querySelector('.hf-bar-chart-trend-apart')).toBeNull()
    expect(container.querySelectorAll('.hf-bar-chart-trend-dot')).toHaveLength(1)
  })

  it('has no dot when asked, and none without values', () => {
    const { container, rerender } = render(
      <BarChart bars={bars} max={3}>
        <BarChart.Trend endDot={false} values={values} />
      </BarChart>,
    )

    expect(container.querySelector('.hf-bar-chart-trend-dot')).toBeNull()

    rerender(
      <BarChart bars={bars} max={3}>
        <BarChart.Trend values={[null, null, null, null, null, null]} />
      </BarChart>,
    )
    expect(container.querySelector('.hf-bar-chart-trend-dot')).toBeNull()
    expect(container.querySelector('.hf-bar-chart-trend-line')?.getAttribute('d')).toBe('')
  })

  it('puts the label of a bar above it, and gives a chart with labels room above the plot', () => {
    const { container } = render(
      <BarChart
        bars={[
          { label: '7', tone: 'plain', value: 7 },
          { tone: 'plain', value: 3 },
        ]}
        max={7}
      />,
    )

    expect(container.querySelectorAll('.hf-bar-chart-bar-label')).toHaveLength(1)
    expect(container.querySelector('.hf-bar-chart-bar-label')?.textContent).toBe('7')
    expect(container.querySelector('.hf-bar-chart')?.className).toContain('hf-bar-chart-labelled')
    expect(container.querySelector('.hf-chart-tone-plain')).not.toBeNull()
  })
})

describe('BarChart slices', () => {
  /** Where a name stands on the steps under 32rem, from 32rem and from 56rem. */
  const on = (
    phone: BarChartSliceName | null,
    tablet: BarChartSliceName | null,
    wide: BarChartSliceName | null,
  ): BarChartSlice['places'] => ({
    from0: phone,
    from8: phone,
    from12: phone,
    from18: phone,
    from20: phone,
    from32: tablet,
    from56: wide,
  })
  const none = on(null, null, null)
  const sliceBars = Array.from({ length: 40 }, () => null)

  const first: BarChartSlice = {
    from: 0,
    name: 'Eerste',
    places: on({ row: 2 }, { row: 1 }, { row: 0 }),
    to: 2.25,
  }

  /** The place of each slice in percent of the plot, as the chart gives it to its style. */
  const placesOf = (container: HTMLElement) =>
    [...container.querySelectorAll<HTMLElement>('.hf-bar-chart-slice')].map((slice) => [
      Number(slice.style.getPropertyValue('--hf-bar-chart-from')),
      Number(slice.style.getPropertyValue('--hf-bar-chart-to')),
    ])

  it('gives the same output without slices as with an empty list, and nothing of the zone', () => {
    const plain = render(<BarChart bars={sliceBars} max={18} />)
    const empty = render(<BarChart bars={sliceBars} max={18} slices={[]} />)

    expect(empty.container.innerHTML).toBe(plain.container.innerHTML)
    expect(plain.container.innerHTML).not.toMatch(/slice|hf-bar-chart-name/u)
  })

  it('draws no slice for a list of slices that do not reach into the chart or have no length', () => {
    const { container } = render(
      <BarChart
        bars={sliceBars}
        max={18}
        slices={[
          { from: 40, name: 'Buiten', places: none, to: 45 },
          { from: -3, name: 'Voor', places: none, to: 0 },
          { from: 5, name: 'Leeg', places: none, to: 5 },
        ]}
      />,
    )

    expect(container.querySelector('.hf-bar-chart-sliced')).toBeNull()
    expect(container.querySelector('.hf-bar-chart-slices')).toBeNull()
  })

  it('places a slice in percent of the plot, from the place where it begins, with decimals', () => {
    const { container } = render(
      <BarChart
        bars={sliceBars}
        max={18}
        slices={[
          first,
          { from: 2.25, name: 'Tweede', places: none, to: 14 },
          { from: 14, name: 'Derde', places: none, to: 60 },
        ]}
      />,
    )

    // 2.25 of 40 places is 5.63%, the last slice stops at the end of the chart.
    expect(placesOf(container)).toEqual([
      [0, 5.63],
      [5.63, 35],
      [35, 100],
    ])
  })

  it('does not make a slice of a few days wider than it is', () => {
    const { container } = render(
      <BarChart bars={sliceBars} max={18} slices={[{ from: 10, name: 'Kort', places: none, to: 10.05 }]} />,
    )

    expect(placesOf(container)).toEqual([[25, 25.13]])
    expect(container.querySelector<HTMLElement>('.hf-bar-chart-slice')?.style.minInlineSize).toBe('')
  })

  it('tints the slices in turn, and a slice that is apart is sand and does not count in the turn', () => {
    const { container } = render(
      <BarChart
        bars={sliceBars}
        max={18}
        slices={[
          { from: 0, name: 'A', places: none, to: 5 },
          { from: 5, name: 'B', places: none, to: 8 },
          { apart: true, from: 8, name: 'C', places: none, to: 9 },
          { from: 9, name: 'D', places: none, to: 12 },
          { from: 12, name: 'E', places: none, to: 20 },
        ]}
      />,
    )

    expect(
      [...container.querySelectorAll('.hf-bar-chart-slice')].map((slice) =>
        [...slice.classList].find((name) => /even|odd|apart/u.test(name)),
      ),
    ).toEqual([
      'hf-bar-chart-slice-even',
      'hf-bar-chart-slice-odd',
      'hf-bar-chart-slice-apart',
      'hf-bar-chart-slice-even',
      'hf-bar-chart-slice-odd',
    ])
  })

  it('gives the first slice no hairline, because the plot begins there', () => {
    const { container } = render(
      <BarChart bars={sliceBars} max={18} slices={[first, { from: 2.25, name: 'Tweede', places: none, to: 9 }]} />,
    )

    expect(
      [...container.querySelectorAll('.hf-bar-chart-slice')].map((slice) =>
        slice.classList.contains('hf-bar-chart-slice-first'),
      ),
    ).toEqual([true, false])
  })

  it('puts the name in the row of each step, and in italics for a slice that is apart', () => {
    const { container } = render(
      <BarChart
        bars={sliceBars}
        max={18}
        slices={[first, { ...first, apart: true, from: 2.25, name: 'Interim', to: 3 }]}
      />,
    )
    const [name, interim] = [...container.querySelectorAll<HTMLElement>('.hf-bar-chart-name')]

    expect(name?.textContent).toBe('Eerste')
    expect(
      ['from0', 'from32', 'from56'].map((step) => name?.style.getPropertyValue(`--hf-bar-chart-row-${step}`)),
    ).toEqual(['2', '1', '0'])
    expect(name?.style.getPropertyValue('--hf-bar-chart-from')).toBe('0')
    expect(name?.className).not.toMatch(/apart|off|end/u)
    expect(interim?.className).toContain('hf-bar-chart-name-apart')
  })

  it('leaves a name out in a step where the page gives it no row, or a row that step has no room for', () => {
    const { container } = render(
      <BarChart
        bars={sliceBars}
        max={18}
        slices={[
          {
            from: 0,
            name: 'Weg',
            // The narrow steps have five rows, so row 5 is not there, and the widest has four.
            places: on({ row: 5 }, null, { row: 4 }),
            to: 9,
          },
          { from: 9, name: 'Smal weg', places: on(null, { row: 1 }, { row: 3 }), to: 12 },
        ]}
      />,
    )
    const names = [...container.querySelectorAll<HTMLElement>('.hf-bar-chart-name')]

    // A name that is left out in every step is not drawn at all.
    expect(names.map((name) => name.textContent)).toEqual(['Smal weg'])
    expect(names[0]?.className).toContain('hf-bar-chart-name-off-from0')
    expect(names[0]?.className).not.toContain('hf-bar-chart-name-off-from32')
    expect(names[0]?.className).not.toContain('hf-bar-chart-name-off-from56')
  })

  it('lets a name end at the right edge in the steps where the page says so', () => {
    const { container } = render(
      <BarChart
        bars={sliceBars}
        max={18}
        slices={[
          {
            from: 30,
            name: 'Rand',
            places: on({ row: 1 }, { end: true, row: 0 }, { row: 0 }),
            to: 40,
          },
        ]}
      />,
    )
    const classes = container.querySelector('.hf-bar-chart-name')?.className ?? ''

    expect(classes).toContain('hf-bar-chart-name-end-from32')
    expect(classes).not.toContain('hf-bar-chart-name-end-from0')
    expect(classes).not.toContain('hf-bar-chart-name-end-from56')
  })

  it('keeps the slices and the names out of the reach of a screen reader and the keyboard', () => {
    const { container } = render(<BarChart bars={sliceBars} max={18} slices={[first]} />)

    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelector('a, button, input, [tabindex]')).toBeNull()
  })

  it('draws the slices under the layers of the chart, and the names over them', () => {
    const { container } = render(
      <BarChart bars={sliceBars} max={18} slices={[first]}>
        <BarChart.Trend values={sliceBars.map((_, index) => index)} />
      </BarChart>,
    )
    const plot = container.querySelector('.hf-bar-chart-plot')
    const order = [...(plot?.children ?? [])].map((child) => child.getAttribute('class'))

    expect(order[0]).toBe('hf-bar-chart-slices')
    expect(order.at(-1)).toBe('hf-bar-chart-names')
    expect(order.indexOf('hf-bar-chart-bars')).toBeLessThan(order.indexOf('hf-bar-chart-trend'))
  })

  it('gives a chart with slices the room of the name zone above the plot', () => {
    const { container } = render(<BarChart bars={sliceBars} max={18} slices={[first]} />)

    expect(container.querySelector('.hf-bar-chart')?.className).toContain('hf-bar-chart-sliced')
  })
})

describe('BarChart with a min above 0', () => {
  const places = [null, null, null]
  const atOf = (element: Element) => Number((element as HTMLElement).style.getPropertyValue('--hf-bar-chart-at'))
  const draw = (min?: number) =>
    render(
      <BarChart bars={places} max={26} {...(min === undefined ? {} : { min })} ticks={[20, 23, 26]}>
        <BarChart.Trend values={[23, 20, 26]} />
      </BarChart>,
    ).container

  it('puts the numbers, the lines and the trend on a scale from the min', () => {
    const container = draw(20)

    expect([...container.querySelectorAll('.hf-bar-chart-scale-number')].map(atOf)).toEqual([0, 50, 100])
    // The line at the min is the ground.
    expect([...container.querySelectorAll('.hf-bar-chart-guide')].map(atOf)).toEqual([50, 100])
    expect(atOf(container.querySelector('.hf-bar-chart-trend-dot')!)).toBe(100)
    expect(container.querySelector('.hf-bar-chart-trend-line')?.getAttribute('d')).toMatch(/^M0\.5 50 C.* 2\.5 0$/)
  })

  it('shows the numbers at the side on any width, and only with a min', () => {
    expect(draw(20).querySelector('.hf-bar-chart')?.className).toContain('hf-bar-chart-raised')
    expect(draw().querySelector('.hf-bar-chart')?.className).not.toContain('hf-bar-chart-raised')
  })

  it('leaves the numbers at the side their room when it picks the width of a year', () => {
    const labels = [0, 4, 8].map((slot, index) => ({ at: slot + 0.5, optional: true, text: `${1990 + index}/91` }))
    const widthsOf = (min?: number) =>
      [
        ...render(
          <BarChart
            axis={{ labels }}
            bars={Array.from({ length: 12 }, () => null)}
            max={26}
            {...(min === undefined ? {} : { min })}
          />,
        ).container.querySelectorAll('.hf-bar-chart-number'),
      ].map((number) => /number-from-(\d+)/.exec(number.className)?.[1] ?? '0')

    expect(widthsOf()).toEqual(['0', '18', '12'])
    expect(widthsOf(20)).toEqual(['0', '20', '15'])
  })

  it('leaves the numbers at the side their room when it numbers the places itself', () => {
    const widthsOf = (min?: number) =>
      [
        ...render(
          <BarChart
            axis={{ labelOf: (slot) => `${1990 + slot}/91` }}
            bars={Array.from({ length: 12 }, () => null)}
            max={26}
            {...(min === undefined ? {} : { min })}
          />,
        ).container.querySelectorAll('.hf-bar-chart-number'),
      ].map((number) => /number-from-(\d+)/.exec(number.className)?.[1] ?? '0')

    expect(widthsOf(20)).not.toEqual(widthsOf())
  })

  it('starts a chart with bars at 0, also when a min gets past the types', () => {
    // @ts-expect-error a chart with bars has no `min`
    const { container } = render(<BarChart bars={[{ tone: 'plain', value: 13 }]} max={26} min={10} />)

    expect(
      container.querySelector<HTMLElement>('.hf-bar-chart-bar')?.style.getPropertyValue('--hf-bar-chart-share'),
    ).toBe('50')
    expect(container.querySelector('.hf-bar-chart')?.className).not.toContain('hf-bar-chart-raised')
  })
})

describe('BarChart.ByWidth', () => {
  it('holds the narrow and the wide version, each in its own element', () => {
    const { container } = render(<BarChart.ByWidth narrow={<p>zeven</p>} wide={<p>dertien</p>} />)

    expect(container.querySelector('.hf-bar-chart-by-width-narrow')?.textContent).toBe('zeven')
    expect(container.querySelector('.hf-bar-chart-by-width-wide')?.textContent).toBe('dertien')
  })
})

describe('BarChart with letters', () => {
  const pair: BarChartPair = [
    { label: '3', letter: 'V', tone: 'positive', value: 3 },
    { label: '0', letter: 'T', tone: 'negative', value: 0 },
  ]

  it('puts the letter under each bar of a pair, also under the stub of a 0', () => {
    const { container } = render(<BarChart bars={[pair]} max={3} />)

    expect([...container.querySelectorAll('.hf-bar-chart-bar-letter')].map((letter) => letter.textContent)).toEqual([
      'V',
      'T',
    ])
    expect(container.firstElementChild?.classList).toContain('hf-bar-chart-paired')
    expect(container.firstElementChild?.classList).toContain('hf-bar-chart-lettered')
  })

  it('has no letters and no paired ground on a chart of single bars', () => {
    const { container } = render(<BarChart bars={bars} max={3} />)

    expect(container.querySelector('.hf-bar-chart-bar-letter')).toBeNull()
    expect(container.firstElementChild?.classList).not.toContain('hf-bar-chart-paired')
  })

  it('has the letter in the square of a key, and the word in the colour of the tone', () => {
    const { container } = render(
      <BarChart.Swatch letter="V" tone="positive">
        voor
      </BarChart.Swatch>,
    )

    expect(container.querySelector('.hf-bar-chart-swatch')?.textContent).toBe('V')
    expect(container.firstElementChild?.className).toBe('hf-bar-chart-key hf-chart-tone-positive hf-chart-tone-text')
    expect(container.firstElementChild?.textContent).toBe('Vvoor')
  })
})
