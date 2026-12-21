import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { PitchSketch, type PitchSketchPlayer, pitchSketchSentence, pitchSketchSpots } from './PitchSketch'

const defender: PitchSketchPlayer = {
  line: 'verdediger',
  name: 'Thijs van Testma',
  shirtNumber: 4,
  shortName: 'Van Testma',
}

const places = [
  { ...defender, line: 'keeper' as const, name: 'Rick Demo', shirtNumber: null, shortName: 'Demo' },
  defender,
  { ...defender, name: 'Gerrit Nepper', note: 'telt niet mee', shirtNumber: 21, shortName: 'Nepper' },
  null,
]

const discs = (container: HTMLElement) => [...container.querySelectorAll<HTMLElement>('.hf-pitch-sketch-player')]

describe('pitchSketchSpots', () => {
  it('puts each line at its distance from our goal line, and one player on it in the middle', () => {
    const lines = ['keeper', 'verdediger', 'middenvelder', 'aanvaller'] as const

    expect(pitchSketchSpots(lines.map((line) => ({ line })))).toEqual([
      { x: 10, y: 50 },
      { x: 37, y: 50 },
      { x: 56, y: 50 },
      { x: 76, y: 50 },
    ])
  })

  it('puts two players on a line at 28% and 72%, in the order of the places, and none for an empty one', () => {
    expect(pitchSketchSpots([{ line: 'aanvaller' }, { line: 'verdediger' }, null, { line: 'aanvaller' }])).toEqual([
      { x: 76, y: 28 },
      { x: 37, y: 50 },
      null,
      { x: 76, y: 72 },
    ])
  })
})

describe('pitchSketchSentence', () => {
  it('has the whole name, the line and the shirt number', () => {
    expect(pitchSketchSentence(defender, 1)).toBe('Thijs van Testma, verdediger, rugnummer 4')
  })

  it('leaves out the number of a player without one, and ends with the note', () => {
    expect(pitchSketchSentence({ ...defender, shirtNumber: null }, 1)).toBe('Thijs van Testma, verdediger')
    expect(pitchSketchSentence({ ...defender, note: 'telt niet mee' }, 1)).toBe(
      'Thijs van Testma, verdediger, rugnummer 4, telt niet mee',
    )
  })

  it('names an empty place by its number', () => {
    expect(pitchSketchSentence(null, 4)).toBe('Plek 4, nog te kiezen')
  })
})

describe('PitchSketch', () => {
  it('is one picture with a text alternative that names every place, with its line and shirt number', () => {
    render(<PitchSketch label="Je vier op het veld" places={places} />)

    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
      'Je vier op het veld: Rick Demo, keeper; Thijs van Testma, verdediger, rugnummer 4; Gerrit Nepper, verdediger, rugnummer 21, telt niet mee; Plek 4, nog te kiezen',
    )
  })

  it('has no controls and nothing a screen reader reads twice', () => {
    const { container } = render(<PitchSketch label="Je vier op het veld" places={places} />)

    expect(container.querySelectorAll('a, button, input, [tabindex]')).toHaveLength(0)
    expect(container.querySelectorAll('.hf-pitch-sketch-player:not([aria-hidden="true"])')).toHaveLength(0)
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
    expect(container.querySelector('.hf-pitch-sketch-fallback')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('has the names again under the pitch for the eye, with the line or the note, and "nog te kiezen"', () => {
    const { container } = render(<PitchSketch label="Je vier op het veld" places={places} />)

    expect([...container.querySelectorAll('.hf-pitch-sketch-fallback li')].map((item) => item.textContent)).toEqual([
      'Demokeeper',
      '4Van Testmaverdediger',
      '21Neppertelt niet mee',
      'nog te kiezen',
    ])
  })

  it('draws a disc with the shirt number and the name under it for each player, on his spot', () => {
    const { container } = render(<PitchSketch label="Je vier op het veld" places={places} />)

    expect(
      discs(container).map((player) => [
        player.querySelector('.hf-pitch-sketch-disc')?.textContent,
        player.querySelector('.hf-pitch-sketch-name')?.textContent,
        player.style.insetInlineStart,
        player.style.insetBlockStart,
      ]),
    ).toEqual([
      ['', 'Demo', '10%', '50%'],
      ['4', 'Van Testma', '37%', '28%'],
      ['21', 'Nepper', '37%', '72%'],
    ])
  })

  it('draws a player who does not count with a dashed open disc and a struck name', () => {
    const { container } = render(<PitchSketch label="Je vier op het veld" places={places} />)
    const [, , struck] = discs(container)

    expect(struck?.querySelector('.hf-pitch-sketch-disc-struck')).not.toBeNull()
    expect(struck?.querySelector('[data-struck]')?.textContent).toBe('Nepper')
    expect(discs(container)[1]?.querySelector('[data-struck]')).toBeNull()
  })

  it('draws no disc for an empty place', () => {
    const { container } = render(<PitchSketch label="Je vier op het veld" places={[null, null, null, null]} />)

    expect(discs(container)).toHaveLength(0)
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('Plek 1, nog te kiezen; Plek 2')
  })
})

describe('pitch-sketch.css', () => {
  const css = readFileSync(join(import.meta.dirname, 'pitch-sketch.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

  it('is a half of 11 to 10 lying down, at most 18 rem wide', () => {
    expect(css).toMatch(/\.hf-pitch-sketch-field \{\s*aspect-ratio: 11 \/ 10;/u)
    expect(css).toMatch(/border-radius: 0\.5rem 0 0 0\.5rem;\s*box-sizing: border-box;/u)
    expect(css).toMatch(/max-inline-size: 18rem/u)
  })

  it('keeps a name within a fifth of the pitch, so it never runs under the name of the next line', () => {
    expect(css).toMatch(/\.hf-pitch-sketch-name \{[^}]*max-inline-size: 20cqw/u)
  })

  it('keeps a rim in the colour of text round every disc in forced colours', () => {
    expect(css).toMatch(/forced-colors: active[\s\S]*\.hf-pitch-sketch-disc \{[^}]*border-color: CanvasText;/u)
  })
})
