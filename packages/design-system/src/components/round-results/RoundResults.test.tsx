import { render, screen, within } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { RoundResults, type RoundResultsMatch } from './RoundResults'

const matches: RoundResultsMatch[] = [
  { awayClub: 'Proef Boys', awayGoals: 1, homeClub: 'Testdorp FC', homeGoals: 3 },
  { awayClub: 'Oefenstad', awayGoals: 2, homeClub: 'Voorbeeld United', homeGoals: 2 },
]

// jsdom doesn't apply container queries, so the test reads the file, without the comments.
const css = readFileSync(join(import.meta.dirname, 'round-results.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

describe('RoundResults', () => {
  it('is a section named by its h2', () => {
    render(<RoundResults matches={matches} title="Speelronde 14" />)

    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Speelronde 14')
    expect(screen.getByRole('region', { name: 'Speelronde 14' })).toBeTruthy()
  })

  it('lists one item per match, in the order given, with the score between the clubs', () => {
    const { container } = render(<RoundResults matches={matches} title="Speelronde 14" />)
    const rows = [...container.querySelectorAll('.hf-round-results-row')]

    expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(2)
    expect(rows.map((row) => row.textContent)).toEqual(['Testdorp FC 3–1 Proef Boys', 'Voorbeeld United 2–2 Oefenstad'])
    expect(rows.every((row) => row.getAttribute('aria-hidden') === 'true')).toBe(true)
  })

  it('reads the home club, then the away club, then the score in words', () => {
    const { container } = render(<RoundResults matches={matches} title="Speelronde 14" />)

    expect([...container.querySelectorAll('li .hf-visually-hidden')].map((part) => part.textContent)).toEqual([
      'Testdorp FC tegen Proef Boys, uitslag 3 tegen 1',
      'Voorbeeld United tegen Oefenstad, uitslag 2 tegen 2',
    ])
  })

  it('has the note under the list in meta text, and nothing when there is none', () => {
    const { container, rerender } = render(
      <RoundResults matches={matches} note="Nog 4 wedstrijden te spelen." title="Speelronde 14" />,
    )

    expect(container.querySelector('ul + p.hf-meta')?.textContent).toBe('Nog 4 wedstrijden te spelen.')

    rerender(<RoundResults matches={matches} title="Speelronde 14" />)

    expect(container.querySelector('p.hf-meta')).toBeNull()
  })

  it('has nothing to click', () => {
    const { container } = render(<RoundResults matches={matches} title="Speelronde 14" />)

    expect(container.querySelectorAll('a, button, [tabindex]')).toHaveLength(0)
  })

  it('makes the list the container of its own width, by a name', () => {
    expect(css).toMatch(/\.hf-round-results-list \{\s*container: hf-round-results \/ inline-size;/u)
  })

  it('has the rows in the small text, with a narrow gap beside the score', () => {
    expect(css).toMatch(/\.hf-round-results-list \{[^}]*font-size: var\(--hf-meta-font-size\);/u)
    expect(css).toMatch(/\.hf-round-results-row \{[^}]*column-gap: var\(--hf-space-xs\);/u)
  })

  it('turns a row into running text below 15em of the list, and never by the width of the window', () => {
    expect(css).not.toMatch(/@media/u)
    expect(css).toMatch(
      /@container hf-round-results \(inline-size < 15em\) \{\s*\.hf-round-results-row \{\s*display: block;/u,
    )
  })

  it('keeps the score together and never gives a club a hyphen', () => {
    expect(css).toMatch(/\.hf-round-results-score \{[^}]*white-space: nowrap;/u)
    expect(css).toMatch(/\.hf-round-results-row \{[^}]*hyphens: manual;/u)
    expect(css).not.toMatch(/hyphens: auto/u)
  })
})
