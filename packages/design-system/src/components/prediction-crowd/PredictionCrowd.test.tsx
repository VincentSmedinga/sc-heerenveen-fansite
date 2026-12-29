import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { render } from '../../test-dots'
import { PredictionCrowd } from './PredictionCrowd'

describe('PredictionCrowd', () => {
  it('says only how many predicted when there is nothing else', () => {
    const { container } = render(<PredictionCrowd>48 fans voorspelden deze wedstrijd.</PredictionCrowd>)

    expect(screen.getByText('48 fans voorspelden deze wedstrijd.')).toBeTruthy()
    expect(container.querySelector('.hf-split-bar')).toBeNull()
    expect(screen.queryByRole('list')).toBeNull()
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('writes the outcomes in words next to the bar', () => {
    const { container } = render(
      <PredictionCrowd outcomes={{ draws: 13, losses: 8, wins: 33 }}>
        54 fans voorspelden deze wedstrijd.
      </PredictionCrowd>,
    )

    expect(container.querySelector('.hf-split-bar')).not.toBeNull()
    expect(container.querySelectorAll('p')[1]?.textContent).toBe('Winst 33 · Gelijk 13 · Verlies 8')
  })

  it('marks the outcome and the score that were played in words', () => {
    render(
      <PredictionCrowd
        outcomes={{ actual: 'win', draws: 13, losses: 8, wins: 33 }}
        scores={[
          { actual: true, count: 14, label: '2–1' },
          { count: 9, label: '1–0' },
          { count: 5, label: 'anders' },
        ]}
      >
        54 fans voorspelden deze wedstrijd.
      </PredictionCrowd>,
    )

    expect(document.querySelectorAll('p')[1]?.textContent).toBe('Winst 33 (uitslag) · Gelijk 13 · Verlies 8')

    const rows = within(screen.getByRole('list', { name: /Meest voorspelde eindstanden/ })).getAllByRole('listitem')

    expect(rows.map((row) => row.textContent)).toEqual(['2–1 (uitslag)14', '1–09', 'anders5'])
    expect(rows.map((row) => row.classList.contains('hf-bar-list-highlight'))).toEqual([true, false, false])
    expect(rows[0]?.querySelector('strong')?.textContent).toBe('2–1')
    // The word is for a screen reader only, so the row keeps one line (issue 1946).
    expect(rows[0]?.querySelector('.hf-visually-hidden')?.textContent).toBe(' (uitslag)')
  })

  it('marks no row when the score that was played is not in the list', () => {
    const { container } = render(
      <PredictionCrowd
        outcomes={{ actual: 'win', draws: 13, losses: 8, wins: 33 }}
        scores={[
          { count: 9, label: '1–0' },
          { count: 5, label: 'anders' },
        ]}
      >
        54 fans voorspelden deze wedstrijd.
      </PredictionCrowd>,
    )

    expect(container.querySelector('.hf-bar-list-highlight, strong')).toBeNull()
  })

  it('puts the key figures above the line and the list under a heading of the level asked', () => {
    render(
      <PredictionCrowd
        figures={[
          { figure: '1,9–0,8', label: 'gemiddeld voorspeld', note: 'van 54 voorspellingen' },
          { figure: '14', label: 'precies goed', note: '26 procent' },
        ]}
        headingLevel={4}
        scores={[{ count: 14, label: '2–1' }]}
      >
        54 fans voorspelden deze wedstrijd.
      </PredictionCrowd>,
    )

    expect(screen.getByText('1,9–0,8')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 4, name: 'Meest voorspelde eindstanden' })).toBeTruthy()
  })

  const scores = [
    { count: 15, label: '2–1' },
    { count: 11, label: '2–2' },
    { count: 9, label: '1–2' },
    { count: 6, label: '3–1' },
    { actual: true, count: 4, label: '3–0' },
    { count: 27, label: 'anders', rest: true },
  ]
  const figures = [{ figure: '14', label: 'precies goed' }]
  const rowsOf = (name: string) =>
    within(screen.getByRole('list', { hidden: true, name }))
      .getAllByRole('listitem', { hidden: true })
      .map((row) => row.textContent)

  it('shows in the short form three scores and the one that was played, and folds the rest away', () => {
    const { container } = render(
      <PredictionCrowd folded scores={scores}>
        76 fans voorspelden deze wedstrijd.
      </PredictionCrowd>,
    )

    expect(rowsOf('Meest voorspelde eindstanden, met hoe vaak')).toEqual(['2–115', '2–211', '1–29', '3–0 (uitslag)4'])
    expect(rowsOf('Andere voorspelde eindstanden, met hoe vaak')).toEqual(['3–16', 'anders27'])
    expect(container.querySelector('details summary')?.textContent).toBe('Alle eindstanden van de voorspellingen')
    expect(container.querySelector('details .hf-bar-list')).not.toBeNull()
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('draws both lists to the same measure', () => {
    const { container } = render(
      <PredictionCrowd folded scores={scores}>
        76 fans voorspelden deze wedstrijd.
      </PredictionCrowd>,
    )
    const [shown, hidden] = [...container.querySelectorAll('.hf-bar-list')]

    // "anders" is the largest, in the fold, so the first row is 15 of 27 and not full.
    expect(shown?.innerHTML).not.toContain('share: 100;')
    expect(hidden?.innerHTML).toContain('share: 100;')
  })

  it('folds the figures away too, and says so in the summary', () => {
    const { container } = render(
      <PredictionCrowd figures={figures} folded scores={scores}>
        76 fans voorspelden deze wedstrijd.
      </PredictionCrowd>,
    )

    expect(container.querySelector('details .hf-key-figures')).not.toBeNull()
    expect(container.querySelector('details summary')?.textContent).toBe(
      'Alle eindstanden en cijfers van de voorspellingen',
    )
  })

  it('always folds the row of the other scores away, also among fewer than three', () => {
    render(
      <PredictionCrowd
        folded
        scores={[
          { count: 3, label: '1–0' },
          { count: 9, label: 'anders', rest: true },
        ]}
      >
        12 fans voorspelden deze wedstrijd.
      </PredictionCrowd>,
    )

    expect(rowsOf('Meest voorspelde eindstanden, met hoe vaak')).toEqual(['1–03'])
    expect(rowsOf('Andere voorspelde eindstanden, met hoe vaak')).toEqual(['anders9'])
  })

  it('has no disclosure when there is nothing more', () => {
    const { container } = render(
      <PredictionCrowd folded scores={scores.slice(0, 3)}>
        35 fans voorspelden deze wedstrijd.
      </PredictionCrowd>,
    )

    expect(container.querySelector('details')).toBeNull()
  })
})
