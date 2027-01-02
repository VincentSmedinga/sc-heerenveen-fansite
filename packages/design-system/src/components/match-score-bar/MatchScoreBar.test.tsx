import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { MatchScoreBar, type MatchScoreBarGoal, type MatchScoreBarProps } from './MatchScoreBar'

const goal = (minute: number, ours: boolean, stoppageMinutes?: number): MatchScoreBarGoal => ({
  minute,
  ours,
  stoppageMinutes,
})

/** The bar of a home match against a made-up club, unless a test says otherwise. */
const Bar = (props: Omit<MatchScoreBarProps, 'home' | 'opponent'> & { home?: boolean }) => (
  <MatchScoreBar home opponent="Testdorp FC" {...props} />
)

const pieces = (container: HTMLElement) =>
  [...container.querySelectorAll('.hf-match-score-bar-piece')].map((piece) =>
    ['win', 'draw', 'loss'].find((outcome) => piece.classList.contains(`hf-match-score-bar-${outcome}`)),
  )

describe('MatchScoreBar', () => {
  it('has the heading "Wedstrijdverloop" at the level given', () => {
    const { container } = render(<Bar goals={[]} headingLevel={3} />)

    expect(container.querySelector('h3')?.textContent).toBe('Wedstrijdverloop')
    // The bar says what it is: the heading is for a screen reader.
    expect(container.querySelector('h3')?.className).toContain('hf-visually-hidden')
  })

  it('colours a piece green while sc Heerenveen is ahead, grey when level and red when behind', () => {
    const { container } = render(<Bar goals={[goal(10, true), goal(30, false), goal(50, false)]} headingLevel={2} />)

    expect(pieces(container)).toEqual(['draw', 'win', 'draw', 'loss'])
  })

  it('counts a goal for the team that gains from it, so an own goal of sc Heerenveen is a goal for the opponent', () => {
    const { container } = render(<Bar goals={[goal(10, false)]} headingLevel={2} />)

    expect(pieces(container)).toEqual(['draw', 'loss'])
  })

  it('writes the score of every piece for a screen reader, with its minutes', () => {
    const { container } = render(<Bar goals={[goal(12, true), goal(34, false)]} headingLevel={2} />)

    expect(container.querySelector('p.hf-visually-hidden')?.textContent).toBe(
      'Stand per moment, sc Heerenveen tegen Testdorp FC: 0 tegen 0 van minuut 0 tot 12; 1 tegen 0 van minuut 12 tot 34; 1 tegen 1 van minuut 34 tot 90.',
    )
  })

  it('names the home club first in the text and above the pieces when sc Heerenveen plays away', () => {
    const { container } = render(
      <Bar goals={[goal(47, false), goal(70, true), goal(80, true)]} headingLevel={2} home={false} />,
    )

    expect(container.querySelector('p.hf-visually-hidden')?.textContent).toBe(
      'Stand per moment, Testdorp FC tegen sc Heerenveen: 0 tegen 0 van minuut 0 tot 47; 1 tegen 0 van minuut 47 tot 70; 1 tegen 1 van minuut 70 tot 80; 1 tegen 2 van minuut 80 tot 90.',
    )
    expect([...container.querySelectorAll('.hf-match-score-bar-score')].map((score) => score.textContent)).toEqual([
      '0–0',
      '1–0',
      '1–1',
      '1–2',
    ])
    // The colours stay from the side of sc Heerenveen: behind is red, also away.
    expect(pieces(container)).toEqual(['draw', 'loss', 'draw', 'win'])
  })

  it('names sc Heerenveen first at home', () => {
    const { container } = render(<Bar goals={[goal(47, true)]} headingLevel={2} />)

    expect([...container.querySelectorAll('.hf-match-score-bar-score')].map((score) => score.textContent)).toEqual([
      '0–0',
      '1–0',
    ])
  })

  it('writes added time as "45+2" in the text for a screen reader', () => {
    const { container } = render(<Bar goals={[goal(45, true, 2)]} headingLevel={2} />)

    expect(container.querySelector('p.hf-visually-hidden')?.textContent).toContain(
      '0 tegen 0 van minuut 0 tot 45+2; 1 tegen 0 van minuut 45+2 tot 90',
    )
  })

  it('names no end minute before the start of a piece, after a goal in 90+2', () => {
    const { container } = render(<Bar goals={[goal(90, true, 2)]} headingLevel={2} />)

    expect(container.querySelector('p.hf-visually-hidden')?.textContent).toContain(
      '0 tegen 0 van minuut 0 tot 90+2; 1 tegen 0 vanaf minuut 90+2.',
    )
  })

  it('writes two goals in the same minute as one change of the score', () => {
    const { container } = render(<Bar goals={[goal(30, true), goal(30, true)]} headingLevel={2} />)

    expect(container.querySelector('p.hf-visually-hidden')?.textContent).toBe(
      'Stand per moment, sc Heerenveen tegen Testdorp FC: 0 tegen 0 van minuut 0 tot 30; 2 tegen 0 van minuut 30 tot 90.',
    )
    expect(pieces(container)).toEqual(['draw', 'win'])
  })

  it('hides the bar and the marks from assistive technology', () => {
    const { container } = render(<Bar goals={[goal(12, true)]} headingLevel={2} />)

    expect(container.querySelector('.hf-match-score-bar-graphic')?.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelector('p.hf-visually-hidden')?.closest('[aria-hidden="true"]')).toBeNull()
  })

  it('gives every piece its score, a short one too, and leaves showing it to the CSS', () => {
    const { container } = render(<Bar goals={[goal(40, true), goal(44, false)]} headingLevel={2} />)

    // The piece of 1-0 runs 4 of 98 minutes of the bar.
    expect([...container.querySelectorAll('.hf-match-score-bar-score')].map((score) => score.textContent)).toEqual([
      '0–0',
      '1–0',
      '1–1',
    ])
  })

  const words = (container: HTMLElement) =>
    [...container.querySelectorAll('.hf-match-score-bar-legend .hf-table-legend-item')].map(
      (item) => item.lastChild?.textContent,
    )

  it('has a legend with a word and a square for each colour in the bar, from ahead to behind', () => {
    const { container } = render(<Bar goals={[goal(10, false), goal(30, true), goal(50, true)]} headingLevel={2} />)

    expect(words(container)).toEqual(['Voorsprong', 'Gelijk', 'Achterstand'])
    const items = [...container.querySelectorAll('.hf-match-score-bar-legend .hf-table-legend-item')]

    expect(items.map((item) => item.classList[1])).toEqual([
      'hf-match-score-bar-win',
      'hf-match-score-bar-draw',
      'hf-match-score-bar-loss',
    ])
  })

  it('has only "Gelijk" in the legend of a match without goals', () => {
    const { container } = render(<Bar goals={[]} headingLevel={2} />)

    expect(words(container)).toEqual(['Gelijk'])
  })

  it('leaves out of the legend a colour that stood for no time', () => {
    const { container } = render(<Bar goals={[goal(0, true)]} headingLevel={2} />)

    expect(words(container)).toEqual(['Voorsprong'])
  })

  it('puts V, G or A in each piece and in its square of the legend', () => {
    const { container } = render(
      <MatchScoreBar
        goals={[
          { minute: 10, ours: true },
          { minute: 50, ours: false },
          { minute: 70, ours: false },
        ]}
        headingLevel={2}
        home
        opponent="FC Voorbeeld"
      />,
    )
    const texts = (selector: string) => [...container.querySelectorAll(selector)].map((item) => item.textContent)

    expect(texts('.hf-match-score-bar-piece')).toEqual(['G', 'V', 'G', 'A'])
    expect(texts('.hf-match-score-bar-swatch')).toEqual(['V', 'G', 'A'])
  })

  it('hides the legend from a screen reader, which gets the score in words', () => {
    const { container } = render(<Bar goals={[]} headingLevel={2} />)

    expect(container.querySelector('.hf-match-score-bar-legend')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('has a mark with its minute every 15 minutes', () => {
    const { container } = render(<Bar goals={[]} headingLevel={2} />)

    expect([...container.querySelectorAll('.hf-match-score-bar-tick')].map((tick) => tick.textContent)).toEqual([
      '0',
      '15',
      '30',
      '45',
      '60',
      '75',
      '90',
    ])
  })

  it('gives each mark between the first and the last the level of room it needs for its number', () => {
    const levels = (extraTime: boolean) => {
      const { container } = render(<Bar extraTime={extraTime} goals={[]} headingLevel={2} />)

      return [...container.querySelectorAll('.hf-match-score-bar-tick')].map(
        (tick) => /level-(\d)/u.exec(tick.className)?.[1] ?? 'always',
      )
    }

    expect(levels(false)).toEqual(['always', '3', '3', '1', '3', '3', 'always'])
    expect(levels(true)).toEqual(['always', '3', '2', '3', '1', '3', '2', '3', 'always'])
  })

  it('puts the score in a text of its own, with a class for a score of more digits', () => {
    const { container } = render(
      <Bar goals={[...Array.from({ length: 10 }, () => goal(10, true)), goal(50, false)]} headingLevel={2} />,
    )
    const scores = [...container.querySelectorAll('.hf-match-score-bar-score')]

    expect(scores.map((score) => score.querySelector('.hf-match-score-bar-score-text')?.textContent)).toEqual([
      '0–0',
      '10–0',
      '10–1',
    ])
    expect(scores.map((score) => score.className)).toEqual([
      'hf-match-score-bar-score hf-match-score-bar-draw',
      'hf-match-score-bar-score hf-match-score-bar-win hf-match-score-bar-score-wide hf-match-score-bar-score-roomy',
      'hf-match-score-bar-score hf-match-score-bar-win hf-match-score-bar-score-wide',
    ])
  })

  it('gives the class of a roomy score to the later of two halves of equal length', () => {
    const { container } = render(<Bar goals={[goal(46, true)]} headingLevel={2} />)

    expect(
      [...container.querySelectorAll('.hf-match-score-bar-score')].map((score) =>
        score.classList.contains('hf-match-score-bar-score-roomy'),
      ),
    ).toEqual([false, true])
  })

  it('runs to 120 minutes with a dashed line where extra time begins', () => {
    const { container } = render(<Bar extraTime goals={[goal(100, true)]} headingLevel={2} />)

    expect([...container.querySelectorAll('.hf-match-score-bar-tick')].map((tick) => tick.textContent).at(-1)).toBe(
      '120',
    )
    expect(container.querySelectorAll('.hf-match-score-bar-extra-time')).toHaveLength(1)
    expect(container.querySelector('p.hf-visually-hidden')?.textContent).toContain('tot 120')
  })

  it('has no line for extra time in a match without it', () => {
    const { container } = render(<Bar goals={[]} headingLevel={2} />)

    expect(container.querySelector('.hf-match-score-bar-extra-time')).toBeNull()
  })

  it('passes other props to the element and adds the class given', () => {
    const { container } = render(<Bar className="extra" data-testid="bar" goals={[]} headingLevel={2} />)

    expect(container.firstElementChild?.className).toBe('hf-match-score-bar extra')
    expect(container.firstElementChild?.getAttribute('data-testid')).toBe('bar')
  })
})
