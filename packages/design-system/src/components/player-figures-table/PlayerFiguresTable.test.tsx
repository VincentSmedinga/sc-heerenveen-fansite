import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { type PlayerFiguresRow, PlayerFiguresTable } from './PlayerFiguresTable'

const rows: PlayerFiguresRow[] = [
  {
    assists: 2,
    givenName: 'Wouter',
    goals: 5,
    id: 1,
    minutes: 1710,
    red: 0,
    started: 18,
    substituted: 1,
    substitutedOff: 1,
    surname: 'Proefman',
    yellow: 3,
  },
  {
    assists: 0,
    givenName: 'Gerrit',
    goals: 0,
    id: 2,
    minutes: 0,
    red: 0,
    started: 0,
    substituted: 0,
    substitutedOff: 0,
    surname: 'Nepper',
    yellow: 0,
  },
  {
    assists: 1,
    goals: 1,
    id: 'naam:Testvoort',
    minutes: 905,
    red: 1,
    started: 8,
    substituted: 4,
    substitutedOff: 2,
    surname: 'Testvoort',
    yellow: 2,
  },
]

const props = { caption: 'Alle spelers in de wedstrijdgegevens van sc Heerenveen in het seizoen 2026/27', rows }

describe('PlayerFiguresTable', () => {
  it('is a real table with the caption that names it, for a screen reader only', () => {
    render(<PlayerFiguresTable {...props} />)

    expect(screen.getByRole('table', { name: props.caption })).toBeTruthy()
    expect(document.querySelector('caption')?.className).toBe('hf-visually-hidden')
  })

  it('has column headers with scope, the icons of tableColumns for the eye and the words for a screen reader', () => {
    render(<PlayerFiguresTable {...props} />)

    const headers = screen.getAllByRole('columnheader')

    expect(headers.map((header) => header.textContent)).toEqual([
      '#plaats',
      'Speler',
      'minuten',
      'basis',
      'gewisseld',
      'ingevallen',
      'doelpunten',
      'assists',
      'geel',
      'rood',
    ])
    expect(headers.slice(2).every((header) => header.querySelectorAll('svg[aria-hidden="true"]').length === 1)).toBe(
      true,
    )
    expect(headers.every((header) => header.getAttribute('scope') === 'col')).toBe(true)
    expect(screen.getByRole('columnheader', { name: 'gewisseld' })).toBeTruthy()
    expect(screen.queryByRole('columnheader', { name: 'gespeeld' })).toBeNull()
    expect(screen.getByRole('columnheader', { name: 'ingevallen' })).toBeTruthy()
  })

  it('has a row header with the name of each player as one name, and his figures in the order of the columns', () => {
    render(<PlayerFiguresTable {...props} />)

    expect(screen.getAllByRole('rowheader').map((header) => header.textContent)).toEqual([
      'Wouter Proefman',
      'Gerrit Nepper',
      'Testvoort',
    ])
    expect(
      within(screen.getByRole('row', { name: /Proefman/u }))
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['1', '1.710', '18', '1', '1', '5', '2', '3', '0'])
    // A player of the bench who did not come on has a row with zeros.
    expect(
      within(screen.getByRole('row', { name: /Nepper/u }))
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['2', '0', '0', '0', '0', '0', '0', '0', '0'])
    expect(document.querySelectorAll('tbody th[scope="row"]')).toHaveLength(3)
  })

  it('keeps the order it is given, and makes the minutes bold as the key figure', () => {
    const { container } = render(<PlayerFiguresTable {...props} rows={[...rows].reverse()} />)

    expect(screen.getAllByRole('rowheader').map((header) => header.textContent)).toEqual([
      'Testvoort',
      'Gerrit Nepper',
      'Wouter Proefman',
    ])
    expect(container.querySelectorAll('td.hf-key')).toHaveLength(3)
    expect([...container.querySelectorAll('td.hf-key')].map((cell) => cell.textContent)).toEqual(['905', '0', '1.710'])
  })

  it('says under the table what the icons are, in the order of the columns, and how two yellow cards count', () => {
    const { container } = render(<PlayerFiguresTable {...props} />)

    expect([...container.querySelectorAll('.hf-table-legend-item')].map((item) => item.textContent?.trim())).toEqual([
      'minuten',
      'basis',
      'gewisseld',
      'ingevallen',
      'doelpunten',
      'assists',
      'geel',
      'rood',
    ])
    // How the cards count is the line of the card, not part of the legend (#2950).
    expect(container.querySelector('.hf-bar-legend')?.textContent).not.toContain('Twee keer geel')
  })

  it('lets the assists and then the goals wait on the narrowest blocks (#2976)', () => {
    render(<PlayerFiguresTable {...props} />)

    const classOf = (name: string) => screen.getByRole('columnheader', { name }).className

    // The goals show from a card of 360 pixels on, and the assists only from 390.
    expect(classOf('minuten')).not.toContain('hf-more')
    expect(classOf('doelpunten')).toContain('hf-more-narrowest')
    expect(classOf('assists')).toContain('hf-more-narrower')
    expect(classOf('basis')).toContain('hf-more-column')
  })

  it('has no bars', () => {
    const { container } = render(<PlayerFiguresTable {...props} />)

    expect(container.querySelector('.hf-bar')).toBeNull()
  })

  it('numbers the rows in the first column, in the order it is given (#1998)', () => {
    const { container } = render(<PlayerFiguresTable {...props} rows={[...rows].reverse()} />)

    expect(screen.getByRole('columnheader', { name: 'plaats' })).toBeTruthy()
    expect([...container.querySelectorAll('tbody td.hf-rank')].map((cell) => cell.textContent)).toEqual(['1', '2', '3'])
    expect(container.querySelector('tbody tr')?.firstElementChild?.className).toBe('hf-numeric hf-rank')
  })
})

it('shows a dash that reads as niet bekend for assists that are not known (#2609)', () => {
  render(<PlayerFiguresTable {...props} rows={[{ ...rows[0]!, assists: undefined }]} />)

  expect(screen.getByText('niet bekend').closest('td')?.className).toContain('hf-player-figures-missing')
})

it('shows a dash for each figure of a player we have no line-up of (#2834)', () => {
  const row = { goals: 2, id: 1, red: 0, surname: 'Proefman', yellow: 1 }

  render(<PlayerFiguresTable {...props} rows={[row]} />)

  // Minutes, line-ups, times off, times on and assists.
  expect(screen.getAllByText('niet bekend')).toHaveLength(5)
})

describe('PlayerFiguresTable without line-ups (#2804)', () => {
  const goalRows = [{ goals: 3, id: 1, red: 0, surname: 'Proefman', yellow: 1 }]
  const heads = () => screen.getAllByRole('columnheader').map((head) => head.textContent)
  const legend = (container: HTMLElement) => container.querySelector('.hf-bar-legend')?.textContent

  it('has only the place, the player, the goals and the cards, with the goals as the key figure', () => {
    const { container } = render(<PlayerFiguresTable caption="Alle spelers" lineUps={false} rows={goalRows} />)

    expect(heads()).toEqual(['#plaats', 'Speler', 'doelpunten', 'geel', 'rood'])
    expect([...container.querySelectorAll('tbody td.hf-key')].map((cell) => cell.textContent)).toEqual(['3'])
    expect(legend(container)).not.toMatch(/minuten|basis|gewisseld|ingevallen|assists/u)
    expect(legend(container)).toContain('geel')
    expect(legend(container)).toContain('rood')
  })

  it('keeps the goals and the cards on a narrow card: no column goes behind the button (#2812)', () => {
    const { container } = render(<PlayerFiguresTable caption="Alle spelers" lineUps={false} rows={goalRows} />)

    expect(container.querySelector('.hf-more-column')).toBeNull()
  })

  it('leaves the cards out of the table and the legend when they are not known', () => {
    const { container } = render(
      <PlayerFiguresTable caption="Alle spelers" cards={false} lineUps={false} rows={goalRows} />,
    )

    expect(heads()).toEqual(['#plaats', 'Speler', 'doelpunten'])
    expect(legend(container)).not.toMatch(/kaart|geel/u)
    expect(container.querySelector('.hf-more-column')).toBeNull()
  })
})
