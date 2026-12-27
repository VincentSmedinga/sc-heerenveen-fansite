import { render, screen, within } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { contrast, mixOn, role, scale } from '../../tokens/colourRoles'
import { SeasonPitch, type SeasonPitchPlace } from './SeasonPitch'

const places: SeasonPitchPlace[] = Array.from({ length: 11 }, (_, index) => ({
  first: { name: { givenName: 'Voor', surname: `Speler${index + 1}` }, percentage: 100, starts: 18 },
  label: `Plek ${index + 1}`,
}))

places[7] = {
  first: { name: { givenName: 'Wim', surname: 'Schets' }, percentage: 61, starts: 11 },
  label: 'Linksbuiten',
  second: { lead: 'B.', name: { givenName: 'Bas', surname: 'Patroon' }, percentage: 22, starts: 4 },
}

const renderPitch = (formation = '4-2-3-1') =>
  render(<SeasonPitch formation={formation} matches={18} places={places} teamName="sc Heerenveen" />)

const items = (container: HTMLElement) => [...container.querySelectorAll<HTMLElement>('ol [role="listitem"]')]

describe('SeasonPitch', () => {
  it('is a list named after the team and the formation, with one sentence for each place', () => {
    const { container } = renderPitch()

    expect(screen.getByRole('list', { name: 'Opstelling sc Heerenveen, 4-2-3-1' })).toBeTruthy()
    expect(items(container)).toHaveLength(11)
    expect(items(container)[0]?.querySelector('.hf-visually-hidden')?.textContent).toBe(
      'Plek 1: Voor Speler1, 18 van 18 wedstrijden, 100%',
    )
    expect(items(container)[7]?.querySelector('.hf-visually-hidden')?.textContent).toBe(
      'Linksbuiten: Wim Schets, 11 van 18 wedstrijden, 61%. Ook Bas Patroon, 4 van 18, 22%',
    )
  })

  it.each([
    ['4-2-3-1', [[1], [2, 2], [2], [3], [1]]],
    ['3-5-2', [[1], [3], [3, 2], [2]]],
    ['4-6', [[1], [2, 2], [3, 3]]],
  ])('halves a line of four or more in %s, the larger half first', (formation, sizes) => {
    const { container } = renderPitch(formation)
    const halves = [...container.querySelectorAll('.hf-season-pitch-line')].map((line) =>
      [...line.querySelectorAll('.hf-season-pitch-half')].map((half) => half.childElementCount),
    )

    expect(halves).toEqual(sizes)
    // The wrappers have no role, so the list is that of the eleven places.
    expect(container.querySelectorAll('.hf-season-pitch-line[role="none"]')).toHaveLength(sizes.length)
    expect(items(container)).toHaveLength(11)
  })

  it('hides the drawing from a screen reader and draws the share in the disc and the ring', () => {
    const { container } = renderPitch()
    const spot = items(container)[7]!
    const drawing = spot.querySelector('.hf-pitch-player-drawing')!

    expect(drawing.getAttribute('aria-hidden')).toBe('true')
    expect(drawing.querySelector('.hf-pitch-player-number')?.textContent).toBe('61%')
    expect(
      drawing.querySelector<HTMLElement>('.hf-pitch-player-ring')?.style.getPropertyValue('--hf-ring-length'),
    ).toBe('220deg')
    expect(drawing.querySelector('.hf-pitch-player-mark')).toBeNull()
  })

  it('puts the surname under the disc and the second name with its share under that', () => {
    const { container } = renderPitch()
    const names = [...items(container)[7]!.querySelectorAll('.hf-pitch-player-surname')]

    expect(names.map((name) => name.textContent)).toEqual(['Schets', 'B. Patroon 22%'])
    expect(items(container)[0]?.querySelectorAll('.hf-pitch-player-surname')).toHaveLength(1)
  })

  it('shows our name with the formation, and explains the figures in two lines', () => {
    const { container } = renderPitch()
    const legend = screen.getByRole('list', { name: 'Uitleg van de cijfers' })

    expect(container.querySelector('.hf-match-pitch-team-name')?.textContent).toBe('sc Heerenveen4-2-3-1')
    expect(
      within(legend)
        .getAllByRole('listitem')
        .map((item) => item.lastElementChild?.textContent),
    ).toEqual([
      'De eerste naam begon in zoveel van de wedstrijden op die plek.',
      'Een tweede naam begon er in minstens 1 op de 5.',
    ])
  })

  it('stands upright on our half, with no grid of its own for a pitch that lies down', () => {
    const { container } = renderPitch()
    const field = container.querySelector<HTMLElement>('.hf-match-pitch-field')!
    const keeper = items(container)[0]!

    expect(field.classList.contains('hf-match-pitch-field-ours')).toBe(true)
    expect(container.querySelector('.hf-match-pitch')).toBeNull()
    // The goalkeeper is on the last line: at the bottom.
    expect(keeper.style.getPropertyValue('--hf-pitch-order')).toBe('80')
    expect(container.querySelectorAll('.hf-match-pitch-break[aria-hidden="true"]')).toHaveLength(5)
  })

  it.each([
    ['4-2-3-1', false],
    ['3-5-2', true],
  ])('marks a pitch with five on a line in %s', (formation, five) => {
    const { container } = renderPitch(formation)
    const field = container.querySelector('.hf-season-pitch-field')

    expect(field?.classList.contains('hf-match-pitch-five')).toBe(five)
  })

  it('has one box for each word of a long name, and keeps a prefix with its surname', () => {
    const long = [...places]
    long[0] = {
      first: { name: { givenName: 'Test', surname: 'Van der Demo Testdorpsma' }, percentage: 50, starts: 9 },
      label: 'Keeper',
    }
    const { container } = render(
      <SeasonPitch formation="4-2-3-1" matches={18} places={long} teamName="sc Heerenveen" />,
    )
    const words = [...items(container)[0]!.querySelectorAll('.hf-pitch-player-word')]

    expect(words.map((word) => word.textContent)).toEqual(['Van der Demo', 'Testdorpsma'])
    expect(items(container)[0]?.querySelector('.hf-pitch-player-surname')?.textContent).toBe('Van der Demo Testdorpsma')
  })

  it('draws nothing for a formation that can’t be drawn', () => {
    const { container } = renderPitch('4-4')

    expect(container.childElementCount).toBe(0)
  })

  it('has the facts in a table with a hidden caption and a group of rows for each place', () => {
    const { container } = render(
      <SeasonPitch.Table
        caption="Wie er per plek begon, 18 wedstrijden"
        places={[
          {
            label: 'Linksbuiten',
            players: [
              {
                name: { givenName: 'Wim', href: '/spelers/wim-schets', surname: 'Schets' },
                percentage: 61,
                starts: 11,
              },
              { name: { givenName: 'Bas', surname: 'Patroon' }, percentage: 22, starts: 4 },
            ],
          },
        ]}
      />,
    )

    expect(screen.getByRole('table', { name: 'Wie er per plek begon, 18 wedstrijden' })).toBeTruthy()
    // With large text on a phone the table scrolls on its own, and the page does not.
    expect(container.querySelector('table')?.parentElement?.classList.contains('hf-table-scroll')).toBe(true)
    expect(container.querySelector('caption')?.classList.contains('hf-visually-hidden')).toBe(true)
    expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['Speler', 'Basis', 'Aandeel'])
    expect(container.querySelector('th[scope="rowgroup"]')?.textContent).toBe('Linksbuiten')
    // Each figure has the player of its row as its header (WCAG 1.3.1).
    expect(screen.getAllByRole('rowheader').map((cell) => cell.textContent)).toEqual([
      'Linksbuiten',
      'Wim Schets',
      'Bas Patroon',
    ])
    expect(screen.getByRole('link', { name: 'Wim Schets' }).getAttribute('href')).toBe('/spelers/wim-schets')
    expect([...container.querySelectorAll('tbody tr')].at(-1)?.textContent).toBe('Bas Patroon422%')
  })
})

describe('season-pitch.css', () => {
  const css = readFileSync(join(import.meta.dirname, 'season-pitch.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

  it('has a smaller disc only on a narrow field, and never one that shrinks with its column', () => {
    expect(css).toContain('--hf-pitch-dot: 3rem;')
    expect(css).toMatch(
      /@container hf-match-pitch-field not \(min-width: 12rem\) \{\s*\.hf-season-pitch \.hf-match-pitch-team \{\s*--hf-pitch-dot: 2\.5rem;/u,
    )
    expect(css).not.toContain('--hf-season-pitch-column')
    expect(css).not.toContain('cqi')
  })

  it('keeps the words of the legend whole: the text goes under its key when it does not fit', () => {
    expect(css).toMatch(/flex: 1 1 8em;/u)
  })

  it('writes the second name in the secondary colour and never lies down', () => {
    expect(css).toMatch(/\.hf-season-pitch-second \{[^}]*color: var\(--hf-colour-text-secondary\);/u)
    expect(css).not.toContain('hf-match-pitch (')
    // A name in the table breaks only between words, whatever PlayerName does elsewhere.
    expect(css).toMatch(/\.hf-player-name \{\s*overflow-wrap: break-word;\s*\}/u)
    expect(css).not.toMatch(/^\s*min-width:/mu)
  })

  // The label of a name is 82% of the grass over the grass or its stripe, so it lies between
  // the two, and the stripe is between green-100 and green-200 in light.
  it.each(['light', 'dark'] as const)('has a second name that reaches 4.5:1 on the grass in %s', (theme) => {
    for (const ground of ['background-pitch', 'background-surface-strong', 'background-surface']) {
      expect(contrast(role('text-secondary')[theme], role(ground)[theme]), ground).toBeGreaterThanOrEqual(4.5)
    }
  })

  // The grass is pale green in light and deep green in dark, and its stripe lies half a step
  // towards the neighbouring green (#2298).
  it.each(['light', 'dark'] as const)(
    'has grass and a stripe in green in %s that carry the lines and the text',
    (theme) => {
      const ground = role('background-pitch')[theme]
      const stripe = mixOn(
        scale(theme === 'light' ? 'green-100' : 'green-950'),
        scale(theme === 'light' ? 'green-200' : 'green-900'),
        0.5,
      )

      expect(ground).toBe(scale(theme === 'light' ? 'green-100' : 'green-950'))
      for (const on of [ground, stripe]) {
        // The lines and the discs need 3:1, the names and the numbers 4.5:1.
        expect(contrast(role('line-graphic-surface')[theme], on)).toBeGreaterThanOrEqual(3)
        expect(contrast(role('background-button')[theme], on)).toBeGreaterThanOrEqual(3)
        expect(contrast(role('outcome-win')[theme], on)).toBeGreaterThanOrEqual(3)
        expect(contrast(role('text-default')[theme], on)).toBeGreaterThanOrEqual(4.5)
        expect(contrast(role('text-secondary')[theme], on)).toBeGreaterThanOrEqual(4.5)
      }
    },
  )
})
