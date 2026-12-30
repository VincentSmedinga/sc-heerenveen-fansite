import { act, fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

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
  const list = () => screen.getByRole('list', { name: 'Meest voorspelde eindstanden, met hoe vaak' })
  // The rows that the style element of the ShowAll around the list doesn't hide.
  const shownRows = (container: HTMLElement) => {
    const rule = container.querySelector('style')?.textContent ?? ''
    const selector = /\{\s*(\[data-show-all.+?) \{ display: none;/u.exec(rule)?.[1]
    const gone = new Set(selector === undefined ? [] : container.querySelectorAll(selector))

    return within(list())
      .getAllByRole('listitem')
      .filter((row) => !gone.has(row))
      .map((row) => row.textContent)
  }
  const click = (name: string) => {
    act(() => {
      fireEvent.click(screen.getByRole('button', { name }))
    })
  }

  it('shows in the short form three scores and the one that was played, and the rest on a button', () => {
    Element.prototype.scrollIntoView = vi.fn()
    const { container } = render(
      <PredictionCrowd folded scores={scores}>
        76 fans voorspelden deze wedstrijd.
      </PredictionCrowd>,
    )
    const first = ['2–115', '2–211', '1–29', '3–0 (uitslag)4']

    expect(shownRows(container)).toEqual(first)
    expect(screen.getByRole('button').textContent).toBe('Toon alle voorspellingen')
    click('Toon alle voorspellingen')
    // One list, the rows of before first and "anders" last, and each score once.
    expect(screen.getAllByRole('list')).toHaveLength(1)
    expect(shownRows(container)).toEqual([...first, '3–16', 'anders27'])
    expect(screen.getByRole('button').textContent).toBe('Toon minder')
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('draws every bar on the same scale', () => {
    const { container } = render(
      <PredictionCrowd folded scores={scores}>
        76 fans voorspelden deze wedstrijd.
      </PredictionCrowd>,
    )

    // "anders" is the largest, so the first row is 15 of 27 and not full.
    expect(container.querySelectorAll('.hf-bar-list')).toHaveLength(1)
    expect(
      [...container.querySelectorAll('.hf-bar-list-fill')].filter((fill) =>
        fill.getAttribute('style')?.includes('100'),
      ),
    ).toHaveLength(1)
  })

  it('adds the figures with the button, and says so', () => {
    const { container } = render(
      <PredictionCrowd figures={figures} folded scores={scores}>
        76 fans voorspelden deze wedstrijd.
      </PredictionCrowd>,
    )
    const later = container.querySelector('.hf-show-all-later')

    expect(later?.querySelector('.hf-key-figures')).not.toBeNull()
    expect(container.querySelector('style')?.textContent).toContain('.hf-show-all-later')
    expect(screen.getByRole('button').textContent).toBe('Toon alle eindstanden en cijfers')
  })

  it('says "Toon de cijfers" when only the figures come with the button', () => {
    render(
      <PredictionCrowd figures={figures} folded scores={scores.slice(0, 3)}>
        35 fans voorspelden deze wedstrijd.
      </PredictionCrowd>,
    )

    expect(screen.getByRole('button').textContent).toBe('Toon de cijfers')
  })

  it('always leaves the row of the other scores for the button, also among fewer than three', () => {
    const { container } = render(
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

    expect(shownRows(container)).toEqual(['1–03'])
    expect(screen.getByRole('button').textContent).toBe('Toon alle voorspellingen')
  })

  it('has no button when there is nothing more', () => {
    const { container } = render(
      <PredictionCrowd folded scores={scores.slice(0, 3)}>
        35 fans voorspelden deze wedstrijd.
      </PredictionCrowd>,
    )

    expect(screen.queryByRole('button')).toBeNull()
    expect(container.querySelector('style')).toBeNull()
  })
})
