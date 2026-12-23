import { render, screen, within } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { CardLink } from '../card-link/CardLink'
import { OnThisDay, type OnThisDayMatch } from './OnThisDay'

const matches: OnThisDayMatch[] = [
  { clubs: 'Testdorp FC – sc Heerenveen', outcome: 'win', score: '1–3', year: '2023' },
  { clubs: 'sc Heerenveen – Proef Boys', outcome: 'draw', score: '2–2', year: '1990' },
]

describe('OnThisDay', () => {
  it('is on the soft surface', () => {
    render(<OnThisDay intro="Twee keer." matches={matches} title="Titel" />)

    expect(screen.getByRole('region', { name: 'Titel' }).className).toBe('hf-card hf-card-soft hf-on-this-day')
  })

  it('has the date as an h2 that names the card', () => {
    render(<OnThisDay intro="Twee keer." matches={matches} title="Op deze dag: 11 november" />)

    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Op deze dag: 11 november')
    expect(screen.getByRole('region', { name: 'Op deze dag: 11 november' })).toBeTruthy()
  })

  it('has an h3 in a group of cards', () => {
    render(<OnThisDay intro="Twee keer." level={3} matches={matches} title="Op deze dag: 11 november" />)

    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe('Op deze dag: 11 november')
  })

  it('lists the year, the clubs and the result of each match, in the order given', () => {
    render(<OnThisDay intro="Twee keer." matches={matches} title="Op deze dag: 11 november" />)
    const items = within(screen.getByRole('list')).getAllByRole('listitem')

    expect(items.map((item) => item.textContent)).toEqual([
      '2023Testdorp FC – sc Heerenveen1–3',
      '1990sc Heerenveen – Proef Boys2–2',
    ])
  })

  it('writes the score of a shoot-out after the result, in short and in full words', () => {
    const { container } = render(
      <OnThisDay
        intro="Een keer."
        matches={[{ ...matches[1]!, outcome: 'win', shootOut: { first: 5, second: 4 } }]}
        title="Titel"
      />,
    )
    const score = container.querySelector('.hf-on-this-day-score')
    const shown = score?.querySelector('[aria-hidden="true"]')

    expect(shown?.textContent).toBe('(5–4 n.s.)')
    expect(shown?.querySelector('abbr')?.getAttribute('title')).toBe('Na strafschoppen')
    expect(score?.querySelector('.hf-visually-hidden')?.textContent).toBe(', na strafschoppen 5 tegen 4')
  })

  it('writes nothing of a shoot-out after another result', () => {
    const { container } = render(<OnThisDay intro="Twee keer." matches={matches} title="Titel" />)

    expect(container.textContent).not.toContain('n.s.')
    expect(container.textContent).not.toContain('strafschoppen')
  })

  it('colours each score by the outcome it is given, also when the score is level', () => {
    const { container } = render(
      <OnThisDay
        intro="Drie keer."
        matches={[...matches, { clubs: 'sc Heerenveen – Proef Boys', outcome: 'loss', score: '1–1', year: '1980' }]}
        title="Titel"
      />,
    )

    expect([...container.querySelectorAll('.hf-on-this-day-score')].map((score) => score.className)).toEqual([
      'hf-on-this-day-score hf-on-this-day-score-win',
      'hf-on-this-day-score hf-on-this-day-score-draw',
      'hf-on-this-day-score hf-on-this-day-score-loss',
    ])
  })

  it('has the link under the matches, and none without it', () => {
    const { rerender } = render(
      <OnThisDay intro="Twee keer." matches={matches} title="Titel">
        <CardLink href="/wedstrijden/zoeken?maand=11">Alle 12 wedstrijden in november</CardLink>
      </OnThisDay>,
    )
    const link = screen.getByRole('link', { name: 'Alle 12 wedstrijden in november' })

    // The paragraph of the card link stands in the card itself, not in another paragraph.
    expect(link.parentElement?.parentElement?.tagName).toBe('SECTION')

    rerender(<OnThisDay intro="Twee keer." matches={matches} title="Titel" />)

    expect(screen.queryByRole('link')).toBeNull()
  })
})

describe('the CSS of OnThisDay', () => {
  // jsdom doesn't apply rules in a cascade layer, so the test reads the text, without comments.
  const css = readFileSync(join(import.meta.dirname, 'on-this-day.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const rule = (selector: string) => {
    const start = css.indexOf(`${selector} {`)

    return css.slice(start, css.indexOf('}', start))
  }

  it('keeps the result whole, and puts it under the clubs when it does not fit beside them', () => {
    expect(rule('.hf-on-this-day-match')).toContain('flex-wrap: wrap;')
    expect(rule('.hf-on-this-day-score')).toContain('white-space: nowrap;')
    expect(rule('.hf-on-this-day-score')).toContain('margin-inline-start: auto;')
  })

  it('lets the clubs break between their words first, never narrower than their longest word', () => {
    expect(rule('.hf-on-this-day-clubs')).not.toContain('min-inline-size')
    expect(rule('.hf-on-this-day-clubs')).toContain('max-inline-size: 100%;')
  })
})
