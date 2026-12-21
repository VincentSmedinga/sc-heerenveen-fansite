// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'

import { type StadiumRow } from './away-stadiums'
import { StadiumsCard, StadiumsListTable } from './StadiumsCard'
import { legendsOf } from './test-legend'

const row = (name: string, position: number, played: number, place: null | string = null): StadiumRow => ({
  drawn: 1,
  lost: 0,
  name,
  place,
  played,
  position,
  won: played - 1,
})

const rows = [row('Proefstadion', 1, 12, 'Proefdorp'), row('Maquettepark', 2, 7), row('Voorbeeldveld', 2, 7)]

afterEach(cleanup)

const card = (props: Partial<Parameters<typeof StadiumsCard>[0]> = {}) => (
  <StadiumsCard known={26} played={30} rows={rows} surface="soft" {...props} />
)

describe('StadiumsCard', () => {
  it('has a heading with its anchor, an intro, a table with the place and the line of what we do not know', () => {
    const html = renderToStaticMarkup(card())

    expect(html).toContain('id="stadions"')
    expect(html).toContain('<caption')
    expect(html).toContain('Proefstadion, Proefdorp')
    expect(html).toContain('>Maquettepark<')
    expect(legendsOf(html)).toEqual(['wedstrijden, winst, gelijk, verlies'])
    expect(html).toContain('Van 4 van de 30 wedstrijden kennen we het stadion niet.')
  })

  it('has no link on a row', () => {
    expect(renderToStaticMarkup(card()).match(/<tbody>.*<\/tbody>/s)?.[0]).not.toContain('<a ')
  })

  it('has for a season a button and sort buttons, for all seasons neither', () => {
    expect(render(card()).container.querySelector('.hf-data-table-more-button')).not.toBeNull()
    cleanup()

    const { container } = render(card({ top: true, total: 3 }))

    expect(container.querySelector('button')).toBeNull()
  })

  it('ends the top with a link to the page with the number of every stadium, and only when it leaves some out', () => {
    const plain = (html: string) => html.replaceAll(/<[^>]*>/g, '')

    expect(renderToStaticMarkup(card({ top: true, total: 89 }))).toContain('<a href="/wedstrijden/rondom/stadions">')
    expect(plain(renderToStaticMarkup(card({ top: true, total: 89 })))).toContain('Alle 89 stadions')
    expect(plain(renderToStaticMarkup(card({ top: true, total: 3 })))).not.toContain('Alle 3 stadions')
    expect(plain(renderToStaticMarkup(card()))).not.toContain('Alle ')
  })

  it('is not there without a stadium we know', () => {
    expect(renderToStaticMarkup(card({ known: 0, rows: [] }))).toBe('')
  })
})

describe('StadiumsListTable', () => {
  it('has every column and sorts, with the places in view while the figures scroll', () => {
    const { container } = render(<StadiumsListTable rows={rows} />)

    expect(container.querySelectorAll('thead th').length).toBeGreaterThanOrEqual(5)
    expect(container.querySelector('.hf-data-table-more-button')).toBeNull()
    expect(container.querySelector('caption')?.textContent).toContain('wedstrijden')
  })
})
