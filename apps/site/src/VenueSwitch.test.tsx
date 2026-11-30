// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { VenueSwitch } from './VenueSwitch'

afterEach(cleanup)

/** The icon of the button with this name, which is the word alone. */
const iconOf = (name: string) => screen.getByRole('button', { name }).querySelector('svg')

/** How the buttons Thuis and Uit are drawn: filled, or only the line. */
const fills = () => ['Thuis', 'Uit'].map((name) => iconOf(name)?.getAttribute('fill'))

/** The shapes of an icon, without how they are filled. */
const shapesOf = (name: string) =>
  [...(iconOf(name)?.querySelectorAll('path') ?? [])].map((path) => path.getAttribute('d'))

describe('VenueSwitch', () => {
  const show = () =>
    render(<VenueSwitch label="Waar we speelden" panels={{ all: 'alle', away: 'uit', home: 'thuis' }} />)

  it('has a house on Thuis and a bus on Uit, hidden from a screen reader, and no icon on Alle', () => {
    show()

    expect(iconOf('Alle')).toBeNull()
    expect(iconOf('Thuis')?.getAttribute('aria-hidden')).toBe('true')
    expect(iconOf('Uit')?.getAttribute('aria-hidden')).toBe('true')
    // The door and the roof of the house, and the wheels and mirrors of the bus.
    expect(shapesOf('Thuis')).toContain('M2 7.75l6-5 6 5')
    expect(shapesOf('Uit')).toContain('M5.25 12v1.75M10.75 12v1.75M1.75 5.25v2M14.25 5.25v2')
  })

  it('fills the icon of the pressed button only', () => {
    show()

    expect(fills()).toEqual(['none', 'none'])

    fireEvent.click(screen.getByRole('button', { name: 'Thuis' }))
    expect(fills()).toEqual(['currentColor', 'none'])

    fireEvent.click(screen.getByRole('button', { name: 'Uit' }))
    expect(fills()).toEqual(['none', 'currentColor'])
  })
})
