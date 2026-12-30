// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'

import { type RefereeRow } from './referees'
import { RefereesCard, RefereesListTable } from './RefereesCard'
import { legendsOf } from './test-legend'

const row = (name: string, position: number, played: number, sortName: string): RefereeRow => ({
  drawn: 1,
  givenName: name.split(' ')[0]!,
  lost: 0,
  name,
  played,
  position,
  sortName,
  surname: name.split(' ').slice(1).join(' '),
  won: played - 1,
  years: '2001–2019',
})

const rows = [
  row('Bas Nijhuis', 1, 44, 'Nijhuis'),
  row('Danny Makkelie', 2, 41, 'Makkelie'),
  row('Pol van Boekel', 2, 41, 'Boekel'),
]

afterEach(cleanup)

const card = (props: Partial<Parameters<typeof RefereesCard>[0]> = {}) => (
  <RefereesCard known={85} played={90} rows={rows} surface="soft" {...props} />
)

describe('RefereesCard', () => {
  it('has a heading with its anchor, an intro and a table with the years and the matches', () => {
    const html = renderToStaticMarkup(card())

    expect(html).toContain('id="scheidsrechters-in-nederland"')
    expect(html).toContain('Deze scheidsrechters floten ons het vaakst.')
    expect(html).toContain('<caption')
    expect(html).toContain('<span class="hf-player-name-surname">van Boekel</span>')
    expect(html).toContain('>2001–2019<')
    expect(legendsOf(html)).toEqual(['wedstrijden, winst, gelijk, verlies'])
    expect(html).not.toContain('punten')
    expect(html).toContain('Van 5 van de 90 wedstrijden kennen we de scheidsrechter niet.')
  })

  it('shows a shared place as ⋮, which a screen reader hears as "gedeeld 2"', () => {
    const html = renderToStaticMarkup(card())

    expect(html).toContain('<span aria-hidden="true">⋮</span><span class="hf-visually-hidden">gedeeld 2</span>')
  })

  it('names in the link where it goes, with the number of matches', () => {
    const html = renderToStaticMarkup(
      card({ refereeLink: () => ({ count: 44, href: '/wedstrijden/zoeken?scheidsrechter=Bas' }) }),
    )

    expect(html).toContain('href="/wedstrijden/zoeken?scheidsrechter=Bas"')
    expect(html).toContain(', toon de 44 wedstrijden onder Bas Nijhuis')
  })

  it('has for a season a button for won, drawn and lost, and sorts with the places', () => {
    const { container } = render(card())

    expect(container.querySelector('.hf-data-table-more-button')).not.toBeNull()
    expect(container.querySelectorAll('thead button')).toHaveLength(6)
    fireEvent.click(container.querySelector('thead button')!)
    expect([...container.querySelectorAll('tbody td.hf-rank')].map((cell) => cell.textContent)).toEqual(['2', '2', '1'])
  })

  it('does not sort for all seasons, with won, drawn and lost behind a button too (#2747)', () => {
    const { container } = render(card({ top: true, total: 99 }))

    expect(container.querySelector('.hf-data-table-more-button')).not.toBeNull()
    expect(container.querySelectorAll('thead button')).toHaveLength(0)
    expect(container.querySelector('.hf-data-table-more')?.hasAttribute('data-ready')).toBe(true)
    expect(container.querySelectorAll('th.hf-more-column')).toHaveLength(3)
  })

  it('lets the years wait behind the button on the narrowest card only (#2976)', () => {
    const { container } = render(card())
    const years = [...container.querySelectorAll('thead th')].find((header) => header.textContent === 'Jaren')

    expect(years?.className).toContain('hf-more-narrowest')
  })

  it('ends the top of all seasons with a link to the page of all, without a choice', () => {
    const html = renderToStaticMarkup(card({ top: true, total: 1099 }))

    expect(html).toMatch(
      /<a [^>]*href="\/wedstrijden\/rondom\/scheidsrechters\/nederland"[^>]*>(?:<[^>]*>)*Alle 1\.099 /,
    )
  })

  it('has no link when the card shows them all, or on the card of a season', () => {
    expect(renderToStaticMarkup(card({ top: true, total: 3 }))).not.toContain('scheidsrechters/nederland')
    expect(renderToStaticMarkup(card({ total: 99 }))).not.toContain('scheidsrechters/nederland')
  })

  it('is nothing without a referee', () => {
    expect(renderToStaticMarkup(card({ known: 0, rows: [] }))).toBe('')
  })
})

describe('RefereesListTable', () => {
  it('has every column, sorts and keeps the names in view', () => {
    const { container } = render(<RefereesListTable rows={rows} />)

    expect(container.querySelector('.hf-data-table-sticky-place')).not.toBeNull()
    expect(container.querySelector('.hf-more-column')).toBeNull()
    expect(container.querySelectorAll('thead button')).toHaveLength(6)
    expect(container.querySelector('thead th')?.textContent).toBe('#plaats')
  })

  it('sorts a name on the family name', () => {
    const { container } = render(<RefereesListTable rows={rows} />)

    fireEvent.click(container.querySelector('thead button')!)
    expect([...container.querySelectorAll('tbody th')].map((cell) => cell.textContent)).toEqual([
      'Pol van Boekel',
      'Danny Makkelie',
      'Bas Nijhuis',
    ])
  })
})
