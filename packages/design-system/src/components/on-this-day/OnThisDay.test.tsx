import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { CardLink } from '../card-link/CardLink'
import { OnThisDay } from './OnThisDay'

const matches = [
  { clubs: 'Testdorp FC – sc Heerenveen', score: '1–3', year: '2023' },
  { clubs: 'sc Heerenveen – Proef Boys', score: '2–1', year: '1990' },
]

describe('OnThisDay', () => {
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
      '1990sc Heerenveen – Proef Boys2–1',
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
