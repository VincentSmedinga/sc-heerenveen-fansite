import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import {
  OutcomeKey,
  outcomeWords,
  type PredictionOutcome,
  type PredictionOutcomeBlock,
  PredictionOutcomes,
  predictionOutcomes,
} from './PredictionOutcomes'

const block = (outcome: PredictionOutcome, points = 0): PredictionOutcomeBlock => ({
  date: 'za 21 november',
  match: 'sc Heerenveen – Fortuna Sittard',
  parts: [
    { guess: '1–0', label: 'Rust', outcome, points, result: '1–0' },
    { guess: '4–1', label: 'Eind', outcome: 'none', points: 0, result: '3–0' },
  ],
  total: points,
})

describe('PredictionOutcomes', () => {
  it('names each outcome with a word, never with a mark alone', () => {
    for (const outcome of predictionOutcomes) {
      const { container, unmount } = render(<PredictionOutcomes items={[block(outcome)]} />)
      const part = container.querySelector('.hf-prediction-outcomes-part')

      expect(within(part as HTMLElement).getByText(outcomeWords[outcome], { exact: false })).toBeTruthy()
      // The mark is decoration: the word says the same.
      expect(part?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
      unmount()
    }
  })

  it('gives each outcome a mark with a shape of its own, so the marks differ without colour', () => {
    const shapes = predictionOutcomes.map((outcome) => {
      const { container, unmount } = render(<PredictionOutcomes items={[block(outcome)]} />)
      const shape = container.querySelector('.hf-prediction-outcomes-part svg')?.innerHTML

      unmount()

      return shape
    })

    expect(new Set(shapes).size).toBe(4)
  })

  it('shows a block for each match with its total, and a line for Rust and one for Eind', () => {
    render(<PredictionOutcomes items={[block('exact', 10)]} />)

    expect(screen.getByText('sc Heerenveen – Fortuna Sittard')).toBeTruthy()
    expect(screen.getAllByText('+10')).toHaveLength(2)
    expect(screen.getByText('Rust')).toBeTruthy()
    expect(screen.getByText('Eind')).toBeTruthy()
    expect(screen.getByText('Alles goed', { exact: false })).toBeTruthy()
    expect(screen.getByText('Niets goed', { exact: false })).toBeTruthy()
  })

  it('says to a screen reader that the points are points', () => {
    const { container } = render(<PredictionOutcomes items={[block('exact', 10)]} />)

    expect(container.textContent).toContain('Samen: +10 punten')
  })
})

describe('OutcomeKey', () => {
  it('lists the four outcomes with their explanation', () => {
    render(<OutcomeKey explanations={{ exact: 'één', goals: 'drie', none: 'vier', outcome: 'twee' }} />)

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Alles goed één',
      'Uitslag goed twee',
      'Eén getal goed drie',
      'Niets goed vier',
    ])
  })
})
