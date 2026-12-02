// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { SquadAge } from './squad-age'

import { SquadAgeCard } from './SquadAgeCard'

// Five made-up seasons: the third is probably not complete, the fourth has no birth date.
const age: SquadAge = {
  missing: 1,
  players: 12,
  seasons: [
    { average: 24.33, incomplete: false, known: 3, players: 4, season: '1990/91' },
    { average: 23.95, incomplete: false, known: 3, players: 3, season: '1991/92' },
    { average: 23.1, incomplete: true, known: 3, players: 3, season: '1992/93' },
    { average: undefined, incomplete: false, known: 0, players: 2, season: '1993/94' },
    { average: 21.66, incomplete: false, known: 3, players: 3, season: '1994/95' },
  ],
}

const card = () => render(<SquadAgeCard age={age} />).container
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

  it('says Onbekend in the table for a season without an age', () => {
    expect(card().querySelector('tbody')?.textContent).toContain('1993/9402Onbekend')
  })

  it('is not there without a season', () => {
    expect(render(<SquadAgeCard age={{ missing: 0, players: 0, seasons: [] }} />).container.innerHTML).toBe('')
  })
})
