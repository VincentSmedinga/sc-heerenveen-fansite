import { render, screen, within } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { CardLink } from '../card-link/CardLink'
import { OnThisDay, type OnThisDayMatch } from './OnThisDay'

const matches: OnThisDayMatch[] = [
  {
    id: 1,
    match: { goalsAgainst: 1, goalsFor: 3, home: false, href: '/wedstrijden/een', opponent: 'Testdorp FC' },
    year: '2023',
  },
  {
    id: 2,
    match: { extraTime: true, goalsAgainst: 2, goalsFor: 2, home: true, opponent: 'Proef Boys' },
    year: '1990',
  },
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

  it('lists the year and the match as a ShortMatch, in the order given', () => {
    render(<OnThisDay intro="Twee keer." matches={matches} title="Op deze dag: 11 november" />)
    const items = within(screen.getByRole('list')).getAllByRole('listitem')

    expect(items.map((item) => item.textContent)).toEqual([
      '2023Testdorp FC uit 1–3, 1 tegen 3, gewonnen',
      '1990Proef Boys thuis 2–2, 2 tegen 2, na verlenging, gelijkgespeeld\u00a0n.v.',
    ])
    expect(items.map((item) => item.querySelector('a')?.getAttribute('href'))).toEqual(['/wedstrijden/een', undefined])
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

    expect(screen.queryByRole('link', { name: /wedstrijden in november/ })).toBeNull()
  })
})

describe('the CSS of OnThisDay', () => {
  // jsdom doesn't apply rules in a cascade layer, so the test reads the text, without comments.
  const css = readFileSync(join(import.meta.dirname, 'on-this-day.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const rule = (selector: string) => {
    const start = css.indexOf(`${selector} {`)

    return css.slice(start, css.indexOf('}', start))
  }

  it('keeps the year in its own column and lets the match go under it', () => {
    expect(rule('.hf-on-this-day-match')).toContain('flex-wrap: wrap;')
    expect(rule('.hf-on-this-day-match > .hf-short-match')).toContain('max-inline-size: 100%;')
    expect(rule('.hf-on-this-day-match > .hf-short-match')).not.toContain('min-inline-size')
  })
})
