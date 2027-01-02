import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { pitchPlaceNames, PlacePitch, type PlacePitchPlace, placePitchScale } from './PlacePitch'

const places: PlacePitchPlace[] = [
  { name: 'Linksbuiten', percentage: 58, starts: 28 },
  { name: 'Linker middenvelder', percentage: 29, starts: 14 },
  { name: 'Centrale middenvelder', percentage: 13, starts: 6 },
]

const spots = (container: HTMLElement) => [...container.querySelectorAll<HTMLElement>('.hf-place-pitch-spot')]

describe('PlacePitch', () => {
  it('says every place of the pitch in the list, in the order given', () => {
    render(<PlacePitch places={places} />)

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Linksbuiten: 58%, 28 keer',
      'Linker middenvelder: 29%, 14 keer',
      'Centrale middenvelder: 13%, 6 keer',
    ])
  })

  it('hides the drawing from a screen reader', () => {
    const { container } = render(<PlacePitch places={places} />)

    for (const spot of spots(container)) {
      expect(spot.closest('[aria-hidden="true"]')).not.toBeNull()
    }
  })

  it('draws a circle with the percentage at each place, larger for a larger share', () => {
    const { container } = render(<PlacePitch places={places} />)
    const scales = spots(container).map((spot) => Number(spot.style.getPropertyValue('--hf-place-pitch-scale')))

    expect(spots(container).map((spot) => spot.textContent)).toEqual(['58%', '29%', '13%'])
    expect(scales).toEqual([...scales].sort((a, b) => b - a))
    expect(new Set(scales).size).toBe(3)
  })

  it('gives the most starts the darkest blue, and places with as many the same one', () => {
    const shadesOf = (starts: number[]) => {
      const names = pitchPlaceNames.slice(0, starts.length)
      const { container } = render(
        <PlacePitch places={starts.map((count, at) => ({ name: names[at]!, percentage: 20, starts: count }))} />,
      )

      return spots(container).map((spot) => spot.className.replace(/.*hf-place-pitch-spot-/u, ''))
    }

    expect(shadesOf([28, 14, 6, 5])).toEqual(['first', 'second', 'other', 'other'])
    expect(shadesOf([10, 10, 4])).toEqual(['first', 'first', 'second'])
  })

  it('grows the area of a circle with the percentage', () => {
    const area = (percentage: number) => placePitchScale(percentage) ** 2

    expect(area(60) - area(40)).toBeCloseTo(area(30) - area(10))
    expect(placePitchScale(0)).toBe(1)
  })

  it('names the places in the order of the pitch, from the attack to the defence', () => {
    expect([pitchPlaceNames[0], pitchPlaceNames[1], pitchPlaceNames.at(-1)]).toEqual([
      'Linksbuiten',
      'Spits',
      'Rechtsback',
    ])
  })

  it('has a spot on the pitch for each of the eleven names', () => {
    const { container } = render(
      <PlacePitch places={pitchPlaceNames.map((name) => ({ name, percentage: 9, starts: 1 }))} />,
    )
    const where = spots(container).map((spot) =>
      ['x', 'y'].map((axis) => spot.style.getPropertyValue(`--hf-place-pitch-${axis}`)).join(' '),
    )

    expect(new Set(where).size).toBe(11)
  })
})

describe('place-pitch.css', () => {
  const css = readFileSync(join(import.meta.dirname, 'place-pitch.css'), 'utf8')

  it('has a square pitch, and circles and places that stay inside its lines', () => {
    expect(css).toMatch(/\.hf-place-pitch \.hf-place-pitch-field \{\s*aspect-ratio: 1;/u)
    // The lines stand 10 pixels in: both the size and the place of a circle count from there.
    expect(css).toContain('--hf-place-pitch-inside: calc(var(--hf-pitch-margin) + 2px);')
    expect(css).toContain('(100cqw - 2 * var(--hf-place-pitch-inside)) * 0.147 * var(--hf-place-pitch-scale)')
    expect(css).toContain('(100% - 2 * var(--hf-place-pitch-inside)) * var(--hf-place-pitch-x)')
    expect(css).toContain('(100% - 2 * var(--hf-place-pitch-inside)) * var(--hf-place-pitch-y)')
  })
})
