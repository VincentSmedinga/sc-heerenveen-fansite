import { fireEvent, render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import type { FormResult } from './form'

import { tableColumns } from '../table-columns'
import { averagesOf, formatAverage, formOf } from './form'
import { FormChart } from './FormChart'

/** The text of the page under the chart, as a screen reader gets it (the chart is hidden). */
const textOf = (container: HTMLElement) =>
  [...container.querySelectorAll('.hf-form-chart > p')].map((paragraph) => paragraph.textContent)

const season: FormResult[] = ['W', 'W', 'G', 'V', 'W', 'G', 'G', 'W', 'V', 'W', 'W', 'G']

describe('FormChart', () => {
  it('puts the form above a chart with a place for every match of the season', () => {
    const { container } = render(<FormChart results={season} />)

    expect(container.querySelector('.hf-mark-row-title')?.textContent).toBe('Vorm')
    expect(container.querySelectorAll('.hf-bar-chart-slot')).toHaveLength(34)
    expect(container.querySelectorAll('.hf-bar-chart-bar')).toHaveLength(12)
  })

  it('shows the latest five results as the form, the oldest first', () => {
    const { container } = render(<FormChart results={season} />)

    expect([...container.querySelectorAll('.hf-mark-row-mark')].map((mark) => mark.textContent)).toEqual([
      'W',
      'V',
      'W',
      'W',
      'G',
    ])
    expect(container.querySelector('.hf-visually-hidden')?.textContent).toBe(
      'Vorm: winst, verlies, winst, winst, gelijk',
    )
  })

  it('makes a win 3 high, a draw 1 high and a loss a small bar', () => {
    const { container } = render(<FormChart results={['W', 'G', 'V']} />)
    const shares = [...container.querySelectorAll<HTMLElement>('.hf-bar-chart-bar')].map((bar) =>
      Number(bar.style.getPropertyValue('--hf-bar-chart-share')),
    )

    expect(shares).toEqual([100, 33.33, 0])
    expect(container.querySelectorAll('.hf-bar-chart-stub')).toHaveLength(1)
  })

  it('makes a win 2 high on a scale to 2 when a win gives two points', () => {
    const { container } = render(<FormChart pointsPerWin={2} results={['W', 'G', 'V']} />)
    const shares = [...container.querySelectorAll<HTMLElement>('.hf-bar-chart-bar')].map((bar) =>
      Number(bar.style.getPropertyValue('--hf-bar-chart-share')),
    )

    expect(shares).toEqual([100, 50, 0])
    expect([...container.querySelectorAll('.hf-bar-chart-scale-number')].map((tick) => tick.textContent)).toEqual([
      '0',
      '1',
      '2',
    ])
    expect(textOf(container).join(' ')).toContain('W winst (2 punten), G gelijk (1), V verlies (0).')
  })

  it('has a scale to 3 when a win gives three points, which is the default', () => {
    const { container } = render(<FormChart results={['W']} />)

    expect([...container.querySelectorAll('.hf-bar-chart-scale-number')].map((tick) => tick.textContent)).toEqual([
      '0',
      '1',
      '3',
    ])
  })

  it('draws the line through the points of two for a win, and says that average', () => {
    const { container } = render(<FormChart pointsPerWin={2} results={['W', 'W', 'G', 'V', 'G']} />)

    expect(averagesOf(['W', 'W', 'G', 'V', 'G'], 5, 2)).toEqual([2, 2, 5 / 3, 5 / 4, 6 / 5])
    // The first average, 2, is the top of the scale.
    expect(container.querySelector('.hf-bar-chart-trend-line')?.getAttribute('d')?.startsWith('M0.5 0')).toBe(true)
    expect(textOf(container).join(' ')).toContain('over 5 wedstrijden: nu 1,2.')
  })

  it('draws the line from the first match, over the last five once there are five', () => {
    const { container } = render(<FormChart results={['W', 'W', 'G', 'V', 'W', 'G']} />)

    // The averages are 3, 3, 7/3, 7/4, 8/5 and 8/5, in the places of the first six matches.
    const line = container.querySelector('.hf-bar-chart-trend-line')?.getAttribute('d') ?? ''

    expect(line.startsWith('M0.5 0')).toBe(true)
    expect(line).toContain('5.5 46.667')
    expect(container.querySelectorAll('.hf-bar-chart-trend-dot')).toHaveLength(1)
  })

  it('says what the line shows, with the latest average and a decimal comma', () => {
    const { container } = render(<FormChart results={['W', 'W', 'G', 'V', 'G']} />)

    expect(textOf(container).join(' ')).toContain('Lijn gemiddeld aantal punten over 5 wedstrijden: nu 1,6.')
  })

  it('rounds the average to one decimal', () => {
    const { container } = render(<FormChart results={['W', 'W', 'V', 'V', 'G']} />)

    expect(textOf(container).join(' ')).toContain('nu 1,4.')
  })

  it('has a line from the first match, and says it covers the matches there are', () => {
    const { container } = render(<FormChart results={['W', 'G', 'V']} />)

    expect(container.querySelector('.hf-bar-chart-trend-line')?.getAttribute('d')).not.toBe('')
    expect(container.querySelector('.hf-bar-chart-trend-dot')).not.toBeNull()
    expect(textOf(container).join(' ')).toContain('over 3 wedstrijden: nu 1,3.')
  })

  it('says "1 wedstrijd" after one match', () => {
    const { container } = render(<FormChart results={['W']} />)

    expect(textOf(container).join(' ')).toContain('over 1 wedstrijd: nu 3,0.')
  })

  it('has no line, and says where it starts, before the first match', () => {
    const { container } = render(<FormChart results={[]} />)

    expect(container.querySelector('.hf-bar-chart-trend-dot')).toBeNull()
    expect(textOf(container).join(' ')).toContain('Lijn begint bij de eerste wedstrijd.')
  })

  it('shows empty places and a text for the form when nothing is played yet', () => {
    const { container } = render(<FormChart results={[]} />)

    expect(container.querySelector('.hf-mark-row-empty')?.textContent).toBe('Nog geen wedstrijden gespeeld.')
    expect(container.querySelectorAll('.hf-bar-chart-slot')).toHaveLength(34)
    expect(container.querySelector('.hf-bar-chart-bar')).toBeNull()
  })

  it('writes the key to the letters, and puts the points in it', () => {
    const { container } = render(<FormChart results={season} />)

    expect(textOf(container).join(' ')).toContain('W winst (3 punten), G gelijk (1), V verlies (0). Lijn gemiddeld')
  })

  it('uses the words of the columns under the tables for winst, gelijk and verlies', () => {
    const { drawn, lost, won } = tableColumns
    const { container } = render(<FormChart results={season} />)

    expect(formOf(['W', 'G', 'V']).map((mark) => mark.label)).toEqual([won.name, drawn.name, lost.name])
    for (const { name } of [won, drawn, lost])
      expect(container.querySelector('.hf-form-chart-key')?.textContent).toContain(name)
  })

  it('takes the number of matches and the size of the window from its props', () => {
    const { container } = render(<FormChart matches={10} results={['W', 'W', 'W']} window={3} />)

    expect(container.querySelectorAll('.hf-bar-chart-slot')).toHaveLength(10)
    expect(textOf(container).join(' ')).toContain('over 3 wedstrijden: nu 3,0.')
  })

  it('hides the chart from a screen reader and keeps everything else as text', () => {
    const { container } = render(<FormChart results={season} />)

    expect(container.querySelector('.hf-bar-chart')?.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelector('.hf-form-chart > p[aria-hidden]')).toBeNull()
  })

  it('gives the line a tooltip with the average of the match the pointer is nearest to', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      bottom: 64,
      height: 64,
      left: 0,
      right: 340,
      toJSON: () => ({}),
      top: 0,
      width: 340,
      x: 0,
      y: 0,
    })

    const { container } = render(<FormChart results={season} />)
    const layer = container.querySelector<HTMLElement>('.hf-bar-chart-pointer')!
    const tooltip = () => container.querySelector('.hf-tooltip')?.textContent

    // 34 places of 10 wide. The first match averaged 3; matches 8 to 12 scored 3, 0, 3, 3, 1.
    fireEvent.pointerMove(layer, { clientX: 2, pointerType: 'mouse' })
    expect(tooltip()).toBe('3,0')
    fireEvent.pointerMove(layer, { clientX: 335, pointerType: 'mouse' })
    expect(tooltip()).toBe('2,0')
    expect(textOf(container).at(-1)).toContain('nu 2,0.')
    expect(tooltip()).toBe(formatAverage(averagesOf(season).at(-1)!))

    vi.restoreAllMocks()
  })

  describe('with a season to compare to', () => {
    const previous = { name: '2025/26', results: [...'WGVWWGGWVWWGWVGWWWGVWGWVWWGGWWVWGW'] as FormResult[] }

    it('draws the average of the other season as a dotted line, and names it in the key', () => {
      const { container } = render(<FormChart previous={previous} results={season} season="2026/27" />)

      expect(container.querySelectorAll('.hf-bar-chart-trend-apart')).toHaveLength(1)
      expect(textOf(container).join(' ')).toContain('nu 2,0. Stippellijn 2025/26.')
      expect(container.querySelector('.hf-form-chart-key b:last-of-type')?.textContent).toBe('Stippellijn')
    })

    it('names the league of the other season when it is another', () => {
      const { container } = render(
        <FormChart previous={{ ...previous, league: 'Eerste divisie', name: '1992/93' }} results={season} />,
      )

      expect(textOf(container).join(' ')).toContain('Stippellijn 1992/93 (Eerste divisie).')
    })

    it('has no dotted line and no word about it without a season to compare to', () => {
      const { container } = render(<FormChart results={season} />)

      expect(container.querySelector('.hf-bar-chart-trend-apart')).toBeNull()
      expect(textOf(container).join(' ')).not.toContain('Stippellijn')
    })

    it('counts the other season with the points of the chart', () => {
      const { container } = render(
        <FormChart pointsPerWin={2} previous={{ name: '1993/94', results: ['W', 'W', 'W'] }} results={['W']} />,
      )

      // Three wins at two points are 2 on a scale to 2: the top of the chart, at 0.
      expect(container.querySelector('.hf-bar-chart-trend-apart')?.getAttribute('d')?.startsWith('M0.5 0')).toBe(true)
    })

    it('has a place for each match of the longer season, and a shorter one ends early', () => {
      const long = render(
        <FormChart previous={{ name: '2025/26', results: Array<FormResult>(38).fill('W') }} results={season} />,
      )

      expect(long.container.querySelectorAll('.hf-bar-chart-slot')).toHaveLength(38)

      const short = render(
        <FormChart previous={{ name: '2019/20', results: Array<FormResult>(26).fill('G') }} results={season} />,
      )

      expect(short.container.querySelectorAll('.hf-bar-chart-slot')).toHaveLength(34)
      // The dotted line stops after the 26th place: its path ends at 25.5 of 34.
      expect(short.container.querySelector('.hf-bar-chart-trend-apart')?.getAttribute('d')).toMatch(/25\.5 [\d.]+$/u)
    })

    it('gives a tooltip with both seasons, each with its name, and only the one that has the match', () => {
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
        bottom: 64,
        height: 64,
        left: 0,
        right: 340,
        toJSON: () => ({}),
        top: 0,
        width: 340,
        x: 0,
        y: 0,
      })

      const { container } = render(
        <FormChart
          previous={{ name: '2025/26', results: previous.results.slice(0, 8) }}
          results={season}
          season="2026/27"
        />,
      )
      const layer = container.querySelector<HTMLElement>('.hf-bar-chart-pointer')!
      const tooltip = () => container.querySelector('.hf-tooltip')?.textContent

      fireEvent.pointerMove(layer, { clientX: 2, pointerType: 'mouse' })
      expect(tooltip()).toBe('2026/27: 3,0, 2025/26: 3,0')
      // The other season has 8 matches, so the 12th place has this season only.
      fireEvent.pointerMove(layer, { clientX: 115, pointerType: 'mouse' })
      expect(tooltip()).toBe(`2026/27: ${formatAverage(averagesOf(season).at(-1)!)}`)

      vi.restoreAllMocks()
    })

    it('gives the average of the other season at a match that this season has not played', () => {
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
        bottom: 64,
        height: 64,
        left: 0,
        right: 340,
        toJSON: () => ({}),
        top: 0,
        width: 340,
        x: 0,
        y: 0,
      })

      const { container } = render(<FormChart previous={previous} results={season.slice(0, 3)} season="2026/27" />)

      fireEvent.pointerMove(container.querySelector('.hf-bar-chart-pointer')!, { clientX: 335, pointerType: 'mouse' })
      expect(container.querySelector('.hf-tooltip')?.textContent).toBe(
        `2025/26: ${formatAverage(averagesOf(previous.results).at(-1)!)}`,
      )

      vi.restoreAllMocks()
    })
  })

  it('has no tooltip before a match is played', () => {
    const { container } = render(<FormChart results={[]} />)

    fireEvent.pointerMove(container.querySelector('.hf-bar-chart-pointer')!, { clientX: 20, pointerType: 'mouse' })
    expect(container.querySelector('.hf-tooltip')).toBeNull()
  })
})
