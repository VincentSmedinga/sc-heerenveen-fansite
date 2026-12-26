// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { SquadAge } from './squad-age'

import { noBirthDates, SquadAgeCard, tooFewBirthDates } from './SquadAgeCard'

// Five made-up seasons: the third is probably not complete, the fourth has no birth date.
const age: SquadAge = {
  missing: 1,
  players: 12,
  seasons: [
    { average: 24.3, incomplete: false, known: 3, players: 4, season: '1990/91' },
    { average: 24, incomplete: false, known: 3, players: 3, season: '1991/92' },
    { average: 23.1, incomplete: true, known: 3, players: 3, season: '1992/93' },
    { average: undefined, incomplete: false, known: 0, players: 2, season: '1993/94' },
    { average: 21.7, incomplete: false, known: 3, players: 3, season: '1994/95' },
  ],
}

// Only 1990/91 has no page.
const seasonHref = (season: string) => (season === '1990/91' ? undefined : `/spelers/${season.replace('/', '-')}`)

const card = () => render(<SquadAgeCard age={age} seasonHref={seasonHref} />).container
const layerOf = (container: HTMLElement) => container.querySelector<HTMLElement>('.hf-bar-chart-pointer')!
const tooltipOf = (container: HTMLElement) => container.querySelector<HTMLElement>('.hf-tooltip')

beforeEach(() => {
  // A chart 500 pixels wide: a place of 100 pixels for each season.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    bottom: 64,
    height: 64,
    left: 0,
    right: 500,
    toJSON: () => ({}),
    top: 0,
    width: 500,
    x: 0,
    y: 0,
  })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('SquadAgeCard', () => {
  it('draws a line without bars, dotted for a squad that is probably not complete', () => {
    const container = card()

    expect(container.querySelector('.hf-bar-chart-bar')).toBeNull()
    // The line runs from 1990/91 to 1991/92. The dotted stretch joins 1991/92 to 1992/93, and
    // stops there, because 1993/94 has no point.
    expect(container.querySelector('.hf-bar-chart-trend-line')?.getAttribute('d')).toMatch(/^M0\.5 /)
    expect(container.querySelector('.hf-bar-chart-trend-apart')?.getAttribute('d')).toMatch(/^M1\.5 [^M]*$/)
  })

  it('starts the axis just under the lowest average, with that number at the ground', () => {
    const numbers = [...card().querySelectorAll<HTMLElement>('.hf-bar-chart-scale-number')]

    expect(numbers.map((number) => number.textContent)).toEqual(['21', '22', '23', '24', '25'])
    expect(numbers[0]?.style.getPropertyValue('--hf-bar-chart-at')).toBe('0')
  })

  it('has a tooltip with the season and the age, and none at a season without an age', () => {
    const container = card()

    fireEvent.pointerMove(layerOf(container), { clientX: 50, pointerType: 'mouse' })
    expect(tooltipOf(container)?.textContent).toBe('1990/91: 24,3 jaar')

    fireEvent.pointerMove(layerOf(container), { clientX: 250, pointerType: 'mouse' })
    expect(tooltipOf(container)?.textContent).toBe('1992/93: 23,1 jaar')

    // 1993/94 has no point, so the nearest is 1994/95.
    fireEvent.pointerMove(layerOf(container), { clientX: 360, pointerType: 'mouse' })
    expect(tooltipOf(container)?.textContent).toBe('1994/95: 21,7 jaar')
  })

  it('links each season of the table that has a page, and no link in the chart', () => {
    const container = card()
    const links = [...container.querySelectorAll('tbody a')]

    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Spelers van 1994/95', '/spelers/1994-95'],
      ['Spelers van 1993/94', '/spelers/1993-94'],
      ['Spelers van 1992/93', '/spelers/1992-93'],
      ['Spelers van 1991/92', '/spelers/1991-92'],
    ])
    expect(container.querySelector('.hf-bar-chart a')).toBeNull()
  })

  it('has a quiet dash in the table for a season without an age', () => {
    expect(card().querySelector('tbody')?.textContent).toContain('1993/942–niet bekend')
    expect(card().textContent).toContain('Een streepje: van dat seizoen kennen we te weinig geboortedatums.')
  })

  it('has a dash in the table for a season with one or two known birth dates, and no point', () => {
    const container = render(
      <SquadAgeCard
        age={{
          ...age,
          seasons: [...age.seasons, { average: undefined, incomplete: false, known: 2, players: 3, season: '1995/96' }],
        }}
        seasonHref={seasonHref}
      />,
    ).container

    expect(container.querySelector('tbody')?.textContent).toContain('1995/963–niet bekend')
  })

  it('has the columns Seizoen, Spelers and Leeftijd, with Spelers behind Toon meer on the narrowest screens', () => {
    const container = card()

    expect([...container.querySelectorAll('thead th')].map((header) => header.textContent)).toEqual([
      'Seizoen',
      'Spelers',
      'Leeftijd',
    ])
    expect(container.querySelector('.hf-data-table-more')).not.toBeNull()
    expect(container.querySelector('th.hf-more-narrow')).toBeNull()
    expect(container.querySelector('th.hf-more-narrowest')?.textContent).toBe('Spelers')
  })

  it('says that we know too few birth dates when no squad has three, and that we know none without one', () => {
    const few = { ...age, seasons: age.seasons.map((season) => ({ ...season, average: undefined, known: 1 })) }
    const none = { ...age, seasons: age.seasons.map((season) => ({ ...season, average: undefined, known: 0 })) }

    expect(render(<SquadAgeCard age={few} seasonHref={seasonHref} />).container.textContent).toContain(tooFewBirthDates)
    cleanup()
    expect(render(<SquadAgeCard age={none} seasonHref={seasonHref} />).container.textContent).toContain(noBirthDates)
  })

  it('is not there without a season', () => {
    expect(
      render(<SquadAgeCard age={{ missing: 0, players: 0, seasons: [] }} seasonHref={seasonHref} />).container
        .innerHTML,
    ).toBe('')
  })
})
