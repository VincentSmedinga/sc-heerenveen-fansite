import { fireEvent, screen, within } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { userEvent } from 'storybook/test'
import { describe, expect, it } from 'vitest'

import { render } from '../../test-dots'
import { tableColumns } from '../table-columns'
import {
  TopScorersTable,
  type TopScorersTableGoal,
  type TopScorersTableMatch,
  type TopScorersTableRow,
} from './TopScorersTable'

const rows: TopScorersTableRow[] = [
  { goals: 8, players: [{ givenName: 'Wouter', id: 1, surname: 'Proefman' }], position: 1 },
  { goals: 4, players: [{ givenName: 'Gerrit', id: 2, surname: 'Nepper' }], position: 2 },
  { goals: 4, players: [{ id: 'naam:Testvoort', surname: 'Testvoort' }], position: 2 },
  { goals: 1, players: [{ givenName: 'Rick', id: 4, surname: 'Demo' }], position: 4 },
]

const props = { caption: 'Doelpuntenmakers van sc Heerenveen in het seizoen 2026/27', rows }

const withMatch = ([first, ...others]: TopScorersTableRow['players'], match: TopScorersTableMatch) => {
  const players: TopScorersTableRow['players'] = [{ ...first, matches: [match] }]
  players.push(...others.map((player) => ({ ...player, matches: [match] })))

  return players
}

/** The length of the bars, in the order of the rows. */
const barLengths = (container: HTMLElement) =>
  [...container.querySelectorAll<HTMLElement>('.hf-bar')].map((bar) => bar.style.getPropertyValue('--hf-bar-share'))

/** The items of a legend: the word of each column, without the icon beside it. */
const legendOf = (container: HTMLElement) =>
  [...container.querySelectorAll('.hf-bar-legend .hf-table-legend-item')].map((item) => item.textContent?.trim())

describe('TopScorersTable', () => {
  it('is a real table with the caption that names it, for a screen reader only', () => {
    render(<TopScorersTable {...props} />)

    expect(screen.getByRole('table', { name: props.caption })).toBeTruthy()
    expect(document.querySelector('caption')?.className).toBe('hf-visually-hidden')
  })

  it('has column headers with scope for place, player and goals, and a row header for every player', () => {
    render(<TopScorersTable {...props} />)
    const headers = screen.getAllByRole('columnheader')

    expect(headers.map((header) => header.textContent)).toEqual(['#plaats', 'Speler', 'doelpunten'])
    expect(headers.every((header) => header.getAttribute('scope') === 'col')).toBe(true)
    expect(screen.getByRole('columnheader', { name: 'plaats' })).toBeTruthy()
    expect(screen.getByRole('columnheader', { name: 'doelpunten' })).toBeTruthy()
    expect(screen.getAllByRole('rowheader').map((header) => header.textContent)).toEqual([
      'Wouter Proefman',
      'Gerrit Nepper',
      'Testvoort',
      'Rick Demo',
    ])
    expect(document.querySelectorAll('tbody th[scope="row"]')).toHaveLength(4)
  })

  it('writes the place and the goals of a player in the columns of the headers, equal players with the same place', () => {
    render(<TopScorersTable {...props} />)
    const cells = (name: RegExp) =>
      within(screen.getByRole('row', { name }))
        .getAllByRole('cell')
        .map((cell) => cell.textContent)

    expect(cells(/Proefman/u)).toEqual(['1', '8'])
    expect(cells(/Nepper/u)).toEqual(['2', '4'])
    // The second player of a place shows the sign and says the place to a screen reader.
    expect(cells(/Testvoort/u)).toEqual(['⋮gedeeld 2', '4'])
    expect(cells(/Demo/u)).toEqual(['4', '1'])
  })

  it('shows the place once and a sign on the rows that share it, which a screen reader hears as the place', () => {
    const { container } = render(<TopScorersTable {...props} />)
    const places = [...container.querySelectorAll('tbody tr > td:first-child')]

    expect(places.map((cell) => cell.textContent)).toEqual(['1', '2', '⋮gedeeld 2', '4'])
    expect(places[2]?.querySelector('[aria-hidden="true"]')?.textContent).toBe('⋮')
    expect(places[2]?.querySelector('.hf-visually-hidden')?.textContent).toBe('gedeeld 2')
    expect(places[0]?.querySelector('[aria-hidden="true"]')).toBeNull()
  })

  it('starts with a number, also when the list carries on from another table', () => {
    const { container } = render(<TopScorersTable {...props} rows={props.rows.slice(2)} />)

    expect(container.querySelector('tbody tr > td:first-child')?.textContent).toBe('2')
  })

  it('shows a row for every player it gets, however long the list is', () => {
    const many = Array.from({ length: 20 }, (_, index) => ({
      goals: index === 0 ? 8 : 1,
      players: [{ id: index, surname: `Speler ${index + 1}` }] as TopScorersTableRow['players'],
      position: index === 0 ? 1 : 2,
    }))
    const { container } = render(<TopScorersTable caption={props.caption} rows={many} />)

    expect(container.querySelectorAll('tbody tr')).toHaveLength(20)
    expect(barLengths(container)).toHaveLength(20)
  })

  it('keeps two players with the same name apart by their key, and gives each name its weights', () => {
    const twins: TopScorersTableRow[] = [
      { goals: 2, players: [{ givenName: 'Bram', id: 1, surname: 'Jansen' }], position: 1 },
      { goals: 1, players: [{ givenName: 'Kees', id: 2, surname: 'Jansen' }], position: 2 },
    ]
    const { container } = render(<TopScorersTable caption={props.caption} rows={twins} />)

    expect(screen.getAllByRole('rowheader').map((header) => header.textContent)).toEqual(['Bram Jansen', 'Kees Jansen'])
    expect(container.querySelectorAll('tbody th .hf-player-name-given')).toHaveLength(2)
    expect(container.querySelectorAll('tbody th .hf-player-name-surname')).toHaveLength(2)
  })

  describe('a row with more than one player', () => {
    const shared: TopScorersTableRow[] = [
      { goals: 6, players: [{ givenName: 'Wouter', id: 1, surname: 'Proefman' }], position: 1 },
      {
        goals: 4,
        players: [
          { givenName: 'Gerrit', id: 2, surname: 'Nepper' },
          { id: 3, surname: 'Testvoort' },
        ],
        position: 2,
      },
      {
        goals: 2,
        players: [
          { givenName: 'Rick', id: 4, surname: 'Demo' },
          { givenName: 'Jan', id: 5, surname: 'Van der Meer' },
          { id: 6, surname: 'Zonnetje' },
        ],
        position: 3,
      },
    ]

    it('has one row header with all the names, a comma and a space apart, in the order of the row', () => {
      const { container } = render(<TopScorersTable {...props} rows={shared} />)

      expect(screen.getAllByRole('rowheader').map((header) => header.textContent)).toEqual([
        'Wouter Proefman',
        'Gerrit Nepper, Testvoort',
        'Rick Demo, Jan Van der Meer, Zonnetje',
      ])
      expect(container.querySelectorAll('tbody th[scope="row"]')).toHaveLength(3)
      expect(container.querySelectorAll('tbody tr')).toHaveLength(3)
    })

    it('gives every name its weights and keeps the comma with the name before it', () => {
      const { container } = render(<TopScorersTable {...props} rows={shared} />)
      const third = container.querySelectorAll('tbody tr')[2]!

      expect(third.querySelectorAll('th .hf-player-name-surname')).toHaveLength(3)
      expect(third.querySelector('th')?.innerHTML).toBe(
        [
          '<span class="hf-joined-name"><span class="hf-player-name"><span class="hf-player-name-given">Rick</span> <span class="hf-player-name-surname">Demo</span></span>,</span> ',
          '<span class="hf-joined-name"><span class="hf-player-name"><span class="hf-player-name-given">Jan</span> <span class="hf-player-name-surname">Van der Meer</span></span>,</span> ',
          '<span class="hf-player-name"><span class="hf-player-name-surname">Zonnetje</span></span>',
        ].join(''),
      )
    })

    it('puts no unit around a name, so a name may wrap at a space like the text around it', () => {
      const { container } = render(<TopScorersTable {...props} rows={shared} />)

      expect(container.querySelector('.hf-top-scorers-name')).toBeNull()
      expect(container.querySelector('tbody tr:first-child th')?.innerHTML).toBe(
        '<span class="hf-player-name"><span class="hf-player-name-given">Wouter</span> <span class="hf-player-name-surname">Proefman</span></span>',
      )
    })

    it('gives the place and the goals once per row, and one bar per row for the goals of each player', () => {
      const { container } = render(<TopScorersTable {...props} rows={shared} />)
      const cells = (row: number) =>
        [...container.querySelectorAll('tbody tr')[row]!.querySelectorAll('td')].map((cell) => cell.textContent)

      expect(cells(1)).toEqual(['2', '4'])
      expect(cells(2)).toEqual(['3', '2'])
      expect(barLengths(container)).toEqual(['100', '66.67', '33.33'])
    })
  })

  it('shows the goals as an icon, with the full word in the title and under the table', () => {
    const { container } = render(<TopScorersTable {...props} />)

    expect(
      [...container.querySelectorAll('thead abbr, thead span[title]')].map((head) => head.getAttribute('title')),
    ).toEqual(['Plaats', 'Doelpunten'])
    expect(legendOf(container)).toEqual(['doelpunten'])
  })

  it('makes the goals bold with the class of the standings points, in the last column', () => {
    const { container } = render(<TopScorersTable {...props} />)
    const cells = [...container.querySelectorAll('tbody tr:first-child td')]

    expect(cells.at(-1)?.className).toBe('hf-numeric hf-key')
    expect(container.querySelectorAll('td.hf-key')).toHaveLength(4)
  })

  describe('the bars', () => {
    it('puts a bar in the cell of the goals of every player, as long as the share of the top scorer', () => {
      const { container } = render(<TopScorersTable {...props} />)

      expect(barLengths(container)).toEqual(['100', '50', '50', '12.5'])
      expect([...container.querySelectorAll('.hf-bar')].every((bar) => bar.parentElement?.matches('td.hf-key'))).toBe(
        true,
      )
    })

    it('hides the bars from a screen reader and adds no cell or header for them', () => {
      const { container } = render(<TopScorersTable {...props} />)

      for (const bar of container.querySelectorAll('.hf-bar')) {
        expect(bar.getAttribute('aria-hidden')).toBe('true')
        expect(bar.getAttribute('role')).toBeNull()
        expect(bar.textContent).toBe('')
      }

      expect(screen.getAllByRole('columnheader')).toHaveLength(3)
      expect(container.querySelectorAll('tbody tr:first-child td')).toHaveLength(2)
    })

    it('gives the header of the goals the space of the bar, so it stays above the numbers', () => {
      const { container } = render(<TopScorersTable {...props} />)

      expect(container.querySelector('th.hf-bar-head')?.textContent).toBe('doelpunten')
    })

    it('has no bars for equal goals', () => {
      const { container } = render(
        <TopScorersTable {...props} rows={rows.map((row) => ({ ...row, goals: 3, position: 1 }))} />,
      )

      expect(container.querySelector('.hf-bar')).toBeNull()
    })

    it.each([
      { bars: false, goals: [5, 2] },
      { bars: true, goals: [6, 2] },
      { bars: true, goals: [8, 6] },
      { bars: false, goals: [8, 7] },
      { bars: false, goals: [1800, 1656] },
      { bars: true, goals: [16, 9, 4] },
    ])('has bars only when the numbers really differ: $goals gives $bars (#2650)', ({ bars, goals }) => {
      const ranking = goals.map((value, index) => ({
        goals: value,
        players: [{ id: index, surname: `Proef ${index}` }] as [{ id: number; surname: string }],
        position: index + 1,
      }))
      const { container } = render(<TopScorersTable {...props} rows={ranking} />)

      expect(container.querySelector('.hf-bar') !== null).toBe(bars)
      expect(container.querySelector('th.hf-bar-head') !== null).toBe(bars)
    })

    it('has no bars and no space for them when nobody has a goal', () => {
      const { container } = render(<TopScorersTable {...props} rows={rows.map((row) => ({ ...row, goals: 0 }))} />)

      expect(container.querySelector('.hf-bar')).toBeNull()
      expect(container.querySelector('th.hf-bar-head')).toBeNull()
    })
  })

  it('is the place for the container query of the bars, and passes other props on', () => {
    const { container } = render(<TopScorersTable {...props} className="extra" id="topscorers" />)

    expect(container.firstElementChild?.className).toBe('hf-top-scorers hf-bar-place extra')
    expect(container.firstElementChild?.id).toBe('topscorers')
  })

  it('has no bars when a closed list shows one row (issue 2667)', () => {
    const { container } = render(<TopScorersTable {...props} shownRows={1} />)

    expect(container.querySelector('.hf-bar')).toBeNull()
  })

  it('has no bars for a list of one row', () => {
    const { container } = render(<TopScorersTable {...props} rows={props.rows.slice(0, 1)} />)

    expect(container.querySelector('.hf-bar')).toBeNull()
  })

  describe('with scaleTo', () => {
    it('makes the bars a share of the goals given instead of the top of the rows', () => {
      const later: TopScorersTableRow[] = [
        { goals: 4, players: [{ givenName: 'Gerrit', id: 2, surname: 'Nepper' }], position: 11 },
        { goals: 2, players: [{ givenName: 'Rick', id: 4, surname: 'Demo' }], position: 12 },
      ]
      const { container } = render(<TopScorersTable {...props} rows={later} scaleTo={8} />)

      expect(barLengths(container)).toEqual(['50', '25'])
    })
  })

  describe('with showYears', () => {
    const yearsRows: TopScorersTableRow[] = [
      { goals: 8, players: [{ givenName: 'Wouter', id: 1, surname: 'Proefman', years: '2012–2014' }], position: 1 },
      {
        goals: 4,
        players: [
          { givenName: 'Gerrit', id: 2, surname: 'Nepper', years: '2002–2012' },
          { givenName: 'Joris', id: 3, surname: 'Testvoort', years: '1995–2002' },
        ],
        position: 2,
      },
    ]

    it('adds the column Jaren between the player and the goals', () => {
      render(<TopScorersTable {...props} rows={yearsRows} showYears />)

      expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
        '#plaats',
        'Speler',
        'Jaren',
        'doelpunten',
      ])
    })

    it('gives every player a row of their own with the years, the place they share and the goals', () => {
      render(<TopScorersTable {...props} rows={yearsRows} showYears />)
      const row = (name: RegExp) =>
        within(screen.getByRole('row', { name }))
          .getAllByRole('cell')
          .map((cell) => cell.textContent)

      expect(row(/Wouter Proefman/)).toEqual(['1', '2012–2014', '8'])
      expect(row(/Joris Testvoort/)).toEqual(['⋮gedeeld 2', '1995–2002', '4'])
    })

    it('marks the table, so the bars give way earlier in a narrow place', () => {
      const { container } = render(<TopScorersTable {...props} rows={yearsRows} showYears />)
      const plain = render(<TopScorersTable {...props} rows={yearsRows} />)

      expect(container.firstElementChild?.classList.contains('hf-top-scorers-years')).toBe(true)
      expect(plain.container.firstElementChild?.classList.contains('hf-top-scorers-years')).toBe(false)
    })

    it('has the years in the row header too, behind the name, for a narrow place', () => {
      const { container } = render(<TopScorersTable {...props} rows={yearsRows} showYears />)
      const header = screen.getAllByRole('rowheader')[0]!

      expect(header.textContent).toBe('Wouter Proefman 2012–2014')
      expect(header.querySelector('.hf-top-scorers-folded-years')?.textContent).toBe('2012–2014')
      // The heading and the cells of the column carry the class that hides them there, so only
      // one of the two shows (bar.css).
      expect([...container.querySelectorAll('.hf-top-scorers-years-column')].map((cell) => cell.tagName)).toEqual([
        'TH',
        ...yearsRows.flatMap((row) => row.players.map(() => 'TD')),
      ])
    })

    it('has no line for the years of a player whose years are unknown', () => {
      const unknown: TopScorersTableRow[] = [
        { goals: 1, players: [{ id: 1, surname: 'Demo', years: '' }], position: 1 },
      ]
      const { container } = render(<TopScorersTable {...props} rows={unknown} showYears />)

      expect(screen.getByRole('rowheader').textContent).toBe('Demo')
      expect(container.querySelector('.hf-top-scorers-folded-years')).toBeNull()
    })

    it('keeps the plain legend of the goals', () => {
      render(<TopScorersTable {...props} rows={yearsRows} showYears />)

      expect(screen.queryByText(/D\/W/)).toBeNull()
    })
  })

  describe('with showMinutesPerGoal', () => {
    const minutesRows: TopScorersTableRow[] = [
      { goals: 8, players: [{ givenName: 'Wouter', id: 1, minutesPerGoal: 1563, surname: 'Proefman' }], position: 1 },
      {
        goals: 4,
        players: [
          { givenName: 'Gerrit', id: 2, surname: 'Nepper' },
          { givenName: 'Joris', id: 3, minutesPerGoal: 87, surname: 'Testvoort' },
        ],
        position: 2,
      },
    ]
    const table = () => render(<TopScorersTable {...props} rows={minutesRows} showMinutesPerGoal />)
    const cells = () =>
      screen
        .getAllByRole('row')
        .slice(1)
        .map((row) => [
          within(row).getByRole('rowheader').textContent,
          ...within(row)
            .getAllByRole('cell')
            .map((cell) => cell.textContent),
        ])
    const sortHeader = (name: string) => screen.getByRole('columnheader', { name })

    it('lets the minutes per goal wait behind the button on the narrowest block (#2976)', () => {
      const { container } = table()
      const marked = [...container.querySelectorAll('.hf-more-narrowest')]

      // The header, one cell for each player and the item of the legend.
      expect(marked).toHaveLength(1 + 3 + 1)
      expect(marked[0]?.tagName).toBe('TH')
      expect(marked[0]?.textContent).toContain('minuten per doelpunt')
    })

    it('adds the column after the goals, gives every player a row with the place of the goals and says a missing figure', () => {
      table()

      expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
        '#plaats',
        'Speler',
        'doelpunten',
        'minuten per doelpunt',
      ])
      expect(cells()).toEqual([
        ['Wouter Proefman', '1', '8', '1.563'],
        ['Gerrit Nepper', '2', '4', '–niet bekend'],
        ['Joris Testvoort', '⋮gedeeld 2', '4', '87'],
      ])
      expect(sortHeader('doelpunten').getAttribute('aria-sort')).toBe('descending')
      expect(sortHeader('minuten per doelpunt').getAttribute('aria-sort')).toBe('none')
    })

    it('sorts on the minutes, the fewest first, with a missing figure last in both directions, and gives the places of the minutes', () => {
      table()
      const button = screen.getByRole('button', { name: 'minuten per doelpunt' })

      fireEvent.click(button)

      expect(cells()).toEqual([
        ['Joris Testvoort', '1', '4', '87'],
        ['Wouter Proefman', '2', '8', '1.563'],
        ['Gerrit Nepper', '–geen plaats', '4', '–niet bekend'],
      ])
      expect(screen.getByRole('status').textContent).toBe('Gesorteerd op Minuten per doelpunt, van laag naar hoog')

      fireEvent.click(button)

      expect(cells().map((row) => row[0])).toEqual(['Wouter Proefman', 'Joris Testvoort', 'Gerrit Nepper'])
      expect(screen.getByRole('status').textContent).toBe('Gesorteerd op Minuten per doelpunt, van hoog naar laag')

      fireEvent.click(button)

      expect(sortHeader('doelpunten').getAttribute('aria-sort')).toBe('descending')
      expect(screen.getByRole('status').textContent).toBe('De tabel staat weer in de beginvolgorde')
    })

    it('shares a place between equal minutes, and passes over the place after it (#2611)', () => {
      const tied: TopScorersTableRow[] = [
        { goals: 8, players: [{ id: 1, minutesPerGoal: 90, surname: 'Aa' }], position: 1 },
        { goals: 4, players: [{ id: 2, minutesPerGoal: 90, surname: 'Bb' }], position: 2 },
        { goals: 3, players: [{ id: 3, minutesPerGoal: 120, surname: 'Cc' }], position: 3 },
      ]

      render(<TopScorersTable {...props} rows={tied} showMinutesPerGoal />)
      fireEvent.click(screen.getByRole('button', { name: 'minuten per doelpunt' }))

      expect(cells().map((row) => row[1])).toEqual(['1', '⋮gedeeld 1', '3'])
    })

    it('turns the goals round on their own button, and makes the sorted column bold', () => {
      const { container } = table()

      fireEvent.click(screen.getByRole('button', { name: 'doelpunten' }))

      expect(cells().map((row) => row[0])).toEqual(['Gerrit Nepper', 'Joris Testvoort', 'Wouter Proefman'])
      expect(sortHeader('doelpunten').getAttribute('aria-sort')).toBe('ascending')
      expect([...container.querySelectorAll('td.hf-key')].map((cell) => cell.textContent?.slice(0, 1))).toEqual([
        '4',
        '4',
        '8',
      ])
    })

    it('keeps a row open with its player when the order changes', () => {
      const match: TopScorersTableMatch = {
        date: '2026-10-24',
        dateText: '24 okt',
        goals: [],
        goalsAgainst: 0,
        goalsFor: 1,
        home: true,
        id: 'a',
        opponent: 'Testdorp FC',
      }
      const rowsWithMatches: TopScorersTableRow[] = minutesRows.map((row) => ({
        ...row,
        players: withMatch(row.players, match),
      }))

      render(<TopScorersTable {...props} rows={rowsWithMatches} showMinutesPerGoal />)
      fireEvent.click(screen.getByRole('button', { name: 'Wedstrijden van Joris Testvoort' }))
      fireEvent.click(screen.getByRole('button', { name: 'minuten per doelpunt' }))

      expect(
        screen.getByRole('button', { name: 'Wedstrijden van Joris Testvoort' }).getAttribute('aria-expanded'),
      ).toBe('true')
    })

    it('has no button and the goals order in the HTML of the server', () => {
      const html = renderToString(<TopScorersTable {...props} rows={minutesRows} showMinutesPerGoal />)

      expect(html).not.toContain('<button')
      expect(html).not.toContain('role="status"')
      expect(html).toContain('aria-sort="descending"')
      expect(html.indexOf('Proefman')).toBeLessThan(html.indexOf('Testvoort'))
    })

    it('keeps the bars a share of the top scorer and names both columns in the legend', () => {
      const { container } = table()

      expect(barLengths(container)).toEqual(['100', '50', '50'])
      expect(legendOf(container)).toEqual(['doelpunten', 'minuten per doelpunt'])
    })
  })

  describe('without showMinutesPerGoal', () => {
    it('is as it was: no second column, shared rows stay shared and the legend is the goals alone', () => {
      const shared: TopScorersTableRow[] = [
        {
          goals: 4,
          players: [
            { givenName: 'Gerrit', id: 2, minutesPerGoal: 245, surname: 'Nepper' },
            { givenName: 'Joris', id: 3, minutesPerGoal: 87, surname: 'Testvoort' },
          ],
          position: 1,
        },
      ]
      const { container } = render(<TopScorersTable {...props} rows={shared} />)

      expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
        '#plaats',
        'Speler',
        'doelpunten',
      ])
      expect(screen.getAllByRole('rowheader')).toHaveLength(1)
      expect(container.textContent).not.toContain('0,17')
      expect(legendOf(container)).toEqual(['doelpunten'])
    })
  })

  it('has the icon and the word of the figure it is for in the header and the legend, instead of the goals', () => {
    const { container } = render(<TopScorersTable {...props} figure={tableColumns.minutes} />)

    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      '#plaats',
      'Speler',
      'minuten',
    ])
    expect(screen.getByRole('columnheader', { name: 'minuten' })).toBeTruthy()
    expect(legendOf(container)).toEqual(['minuten'])
    expect(container.querySelector('span[title="Minuten"]')).toBeTruthy()
  })

  it('shows the text of a row in place of its figure, and keeps the bars on the figure', () => {
    const shares = rows.map((row) => ({ ...row, text: row.goals === 8 ? '100%' : '50,0%' }))
    const { container } = render(<TopScorersTable {...props} rows={shares} />)

    expect([...container.querySelectorAll('td.hf-key')].map((cell) => cell.textContent)).toEqual([
      '100%',
      '50,0%',
      '50,0%',
      '50,0%',
    ])
    expect(barLengths(container)).toEqual(['100', '50', '50', '12.5'])
  })

  it('adds a second column of figures with its own icon and word, without a bar or a bold column', () => {
    const { container } = render(
      <TopScorersTable
        {...props}
        figure={tableColumns.yellow}
        rows={[
          { goals: 2, players: [{ givenName: 'Wouter', id: 1, surname: 'Proefman' }], position: 1, second: 1 },
          { goals: 3, players: [{ givenName: 'Gerrit', id: 2, surname: 'Nepper' }], position: 1, second: 0 },
          { goals: 0, players: [{ id: 3, surname: 'Testvoort' }], position: 3, second: 1 },
        ]}
        secondFigure={tableColumns.red}
      />,
    )

    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      '#plaats',
      'Speler',
      'geel',
      'rood',
    ])
    expect(screen.getByRole('columnheader', { name: 'geel' })).toBeTruthy()
    expect(screen.getByRole('columnheader', { name: 'rood' })).toBeTruthy()
    expect(
      screen
        .getAllByRole('row')
        .slice(1)
        .map((row) =>
          within(row)
            .getAllByRole('cell')
            .map((cell) => cell.textContent),
        ),
    ).toEqual([
      ['1', '2', '1'],
      ['⋮gedeeld 1', '3', '0'],
      ['3', '0', '1'],
    ])
    expect(legendOf(container)).toEqual(['geel', 'rood'])
    expect(barLengths(container)).toEqual([])
    expect(container.querySelector('.hf-key')).toBeNull()
  })

  it('has one column of figures, bold and with bars, without a second figure', () => {
    const { container } = render(<TopScorersTable {...props} />)

    expect(container.querySelectorAll('tbody tr')[0]!.querySelectorAll('td')).toHaveLength(2)
    expect(container.querySelectorAll('.hf-key')).toHaveLength(rows.length)
    expect(barLengths(container)).toHaveLength(rows.length)
  })

  it('makes the name of a player with a page a link, and leaves the others as text', () => {
    render(
      <TopScorersTable
        {...props}
        rows={[
          {
            goals: 2,
            players: [{ givenName: 'Wouter', href: '/spelers/wouter-proefman', id: 1, surname: 'Proefman' }],
            position: 1,
          },
          { goals: 1, players: [{ givenName: 'Gerrit', id: 2, surname: 'Nepper' }], position: 2 },
        ]}
      />,
    )

    expect(screen.getByRole('link', { name: 'Wouter Proefman' }).getAttribute('href')).toBe('/spelers/wouter-proefman')
    expect(screen.getAllByRole('link')).toHaveLength(1)
  })
})

describe('TopScorersTable with matches', () => {
  const matches = [
    {
      date: '2026-10-24',
      dateText: '24 okt',
      goals: [
        { minute: 12, score: { away: 0, home: 1 } },
        { minute: 67, penalty: true, score: { away: 0, home: 2 } },
      ],
      goalsAgainst: 0,
      goalsFor: 2,
      home: true,
      href: '#wedstrijd-1',
      id: 1,
      opponent: 'Testclub',
    },
    {
      date: '2026-11-01',
      dateText: '1 nov',
      // Away: the home club first, so we trail after this goal.
      goals: [{ minute: 90, score: { away: 1, home: 3 }, stoppageMinutes: 2 }],
      goalsAgainst: 3,
      goalsFor: 1,
      home: false,
      id: 2,
      opponent: 'Voorbeeld United',
    },
  ]
  const withMatches: TopScorersTableRow[] = [
    { goals: 3, players: [{ givenName: 'Wouter', id: 1, matches, surname: 'Proefman' }], position: 1 },
    { goals: 1, players: [{ givenName: 'Gerrit', id: 2, surname: 'Nepper' }], position: 2 },
    {
      goals: 1,
      players: [
        { givenName: 'Rick', id: 3, matches, surname: 'Demo' },
        { givenName: 'Pieter', id: 4, matches, surname: 'Voorbeeld' },
      ],
      position: 2,
    },
  ]
  const toggle = () => screen.getByRole('button', { name: 'Wedstrijden van Wouter Proefman' })

  it('gives only a row with one player and matches an arrow, and every row a cell for it', () => {
    const { container } = render(<TopScorersTable caption={props.caption} rows={withMatches} />)

    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(toggle().getAttribute('aria-expanded')).toBe('false')
    const dataRows = container.querySelectorAll('.hf-top-scorers-table > tbody > tr:not(.hf-top-scorers-panel)')

    expect(dataRows).toHaveLength(3)
    expect([...dataRows].map((row) => row.children.length)).toEqual([4, 4, 4])
    expect(container.querySelector('.hf-top-scorers')?.classList.contains('hf-top-scorers-expandable')).toBe(true)
    expect(container.querySelector('thead .hf-top-scorers-toggle')?.textContent).toBe('Wedstrijden')
  })

  it('keeps the matches hidden until the arrow is pressed, and hides them again', () => {
    const { container } = render(<TopScorersTable caption={props.caption} rows={withMatches} />)
    const panel = container.querySelector<HTMLElement>('.hf-top-scorers-panel')

    expect(panel?.hidden).toBe(true)
    expect(toggle().getAttribute('aria-controls')).toBe(panel?.id)

    fireEvent.click(toggle())

    expect(toggle().getAttribute('aria-expanded')).toBe('true')
    expect(panel?.hidden).toBe(false)

    fireEvent.click(toggle())

    expect(toggle().getAttribute('aria-expanded')).toBe('false')
    expect(panel?.hidden).toBe(true)
  })

  const items = (container: HTMLElement) => [
    ...container.querySelectorAll<HTMLElement>('.hf-top-scorers-panel:not(:empty) li'),
  ]

  /** What the eye reads of an element, without what only a screen reader gets. */
  const seen = (element: Element) => {
    const copy = element.cloneNode(true) as Element

    copy.querySelectorAll('.hf-visually-hidden').forEach((hidden) => hidden.remove())

    return copy.textContent?.replaceAll(/\s+/gu, ' ').trim()
  }

  /** What a screen reader hears of an element: without what is hidden from it. */
  const heard = (element: Element) => {
    const copy = element.cloneNode(true) as Element

    copy.querySelectorAll('[aria-hidden="true"]').forEach((hidden) => hidden.remove())

    return copy.textContent?.replaceAll(/\s+/gu, ' ').trim()
  }

  /** The icons of an element by what they draw, in order: the icon itself has no name. */
  const icons = (element: Element) =>
    [...element.querySelectorAll('.hf-match-icon')].map((icon) => {
      expect(icon.getAttribute('aria-hidden')).toBe('true')

      return icon.querySelector('.hf-match-icon-ball')
        ? 'goal'
        : icon.querySelector('.hf-match-icon-boot')
          ? 'assist'
          : icon.querySelector('.hf-match-icon-arrow-in')
            ? 'in'
            : 'other'
    })

  it('lists the matches with lines, with a name for a screen reader, in the order given', () => {
    const { container } = render(<TopScorersTable caption={props.caption} rows={withMatches} />)
    const list = container.querySelector<HTMLElement>('.hf-top-scorers-panel ul')!

    expect(list.getAttribute('aria-label')).toBe('De wedstrijden waarin Wouter Proefman scoorde')
    expect(list.getAttribute('role')).toBe('list')
    expect(list.classList.contains('hf-list-lines')).toBe(true)
    expect(container.querySelector('.hf-top-scorers-panel table')).toBeNull()
    expect(items(container)).toHaveLength(2)
  })

  it('counts what a match has with the noun of the player, when nothing else is known', () => {
    const two = [{ ...matches[0]!, goals: [{}, {}] }]
    const row = (matchesNoun?: string) => [
      {
        goals: 2,
        players: [{ givenName: 'Wouter', id: 1, matches: two, matchesNoun, surname: 'Proefman' }] as const,
        position: 1,
      },
    ]
    const { container, rerender } = render(<TopScorersTable caption={props.caption} rows={row() as never} />)

    expect(seen(items(container)[0]!)).toContain('2 doelpunten')

    rerender(<TopScorersTable caption={props.caption} rows={row('assists') as never} />)

    expect(seen(items(container)[0]!)).toContain('2 assists')
  })

  const assistRows = (goals: TopScorersTableGoal[]): TopScorersTableRow[] => [
    {
      goals: 2,
      players: [
        {
          givenName: 'Wouter',
          id: 1,
          matches: [{ ...matches[0]!, goals }],
          matchesEvent: 'assist',
          matchesNoun: 'assists',
          surname: 'Proefman',
        },
      ],
      position: 1,
    },
  ]

  it('puts the boot before each assist, and no ball, and says "Assist" once for each', () => {
    const { container } = render(
      <TopScorersTable caption={props.caption} rows={assistRows([{ minute: 82 }, { minute: 90 }])} />,
    )
    const line = items(container)[0]!.children[1]!

    expect(icons(line)).toEqual(['assist', 'assist'])
    expect(heard(line)).toBe('24 okt, Assist, Minuut 82, Assist, Minuut 90')
  })

  it('puts the boot once before the number of assists we know nothing else of', () => {
    const { container } = render(<TopScorersTable caption={props.caption} rows={assistRows([{}, {}])} />)
    const line = items(container)[0]!.children[1]!

    expect(icons(line)).toEqual(['assist'])
    expect(heard(line)).toBe('24 okt, 2 assists')
  })

  it('adds the boot and the word "Assist" for each assist of which we know nothing', () => {
    const [row] = assistRows([{ minute: 82 }])
    const match = { ...matches[0]!, goals: [{ minute: 82 }], unplaced: 2 }
    const { container } = render(
      <TopScorersTable
        caption={props.caption}
        rows={[{ ...row!, players: [{ ...row!.players[0], matches: [match] }] }]}
      />,
    )
    const line = items(container)[0]!.children[1]!

    expect(icons(line)).toEqual(['assist', 'assist', 'assist'])
    expect(heard(line)).toBe('24 okt, Assist, Minuut 82, Assist, Assist')
    expect(seen(line)).toBe('24 okt · 82’ · Assist · Assist')
  })

  it('passes extra time on to the short match, so the line says "n.v." (#2644)', () => {
    const extra = matches.map((match, index) => (index === 0 ? { ...match, extraTime: true } : match))
    const first = rows[0]!
    const { container } = render(
      <TopScorersTable
        caption="Doelpuntenmakers"
        rows={[{ ...first, players: [{ ...first.players[0]!, matches: extra }] }]}
      />,
    )

    expect([...container.querySelectorAll('.hf-short-match-extra-time')].map((part) => part.textContent)).toEqual([
      '\u00a0n.v.',
    ])
  })

  it('passes a match on neutral ground on to the short match (#1855)', () => {
    const final = matches.map((match, index) =>
      index === 0 ? { ...match, neutral: true, stadium: 'Teststadion' } : match,
    )
    const { container } = render(
      <TopScorersTable
        caption={props.caption}
        rows={[
          { goals: 3, players: [{ givenName: 'Wouter', id: 1, matches: final, surname: 'Proefman' }], position: 1 },
        ]}
      />,
    )
    const [first, second] = items(container)

    expect(seen(first!.children[0]!)).toBe('Testclub (Teststadion) 2–0')
    expect(heard(first!.children[0]!)).toContain('Testclub (Teststadion)')
    expect(seen(second!.children[0]!)).not.toContain('Teststadion')
  })

  it('gives each match two lines: the short match with its link, then the day and the goals', () => {
    const { container } = render(<TopScorersTable caption={props.caption} rows={withMatches} />)
    const [first, second] = items(container)

    expect([...first!.children].map((child) => child.tagName)).toEqual(['SPAN', 'P'])
    expect(seen(first!.children[0]!)).toBe('Testclub thuis 2–0')
    expect(first!.querySelector('a')?.getAttribute('href')).toBe('#wedstrijd-1')
    expect(second!.querySelector('a')).toBeNull()
    expect(first!.children[1]!.classList.contains('hf-meta')).toBe(true)
    expect(seen(first!.children[1]!)).toBe('24 okt · 12’ 1–0 · 67’ 2–0 str.')
    expect(seen(second!.children[1]!)).toBe('1 nov · 90+2’ 3–1')
    expect(first!.querySelector('time')?.getAttribute('datetime')).toBe('2026-10-24')
  })

  it('follows the shoot-out in the result and the colour of a match that had one, won or lost', () => {
    const [home, away] = matches
    // A level score, decided on penalties: won away, then lost at home.
    const shootOuts = [
      { ...away!, goalsAgainst: 2, goalsFor: 2, id: 3, penaltiesAgainst: 4, penaltiesFor: 5 },
      { ...home!, goalsAgainst: 1, goalsFor: 1, id: 4, penaltiesAgainst: 3, penaltiesFor: 2 },
    ]
    const { container } = render(
      <TopScorersTable
        caption={props.caption}
        rows={[{ goals: 2, players: [{ id: 1, matches: shootOuts, surname: 'Proefman' }], position: 1 }]}
      />,
    )
    const [won, lost] = items(container).map((item) => item.firstElementChild!)

    expect(seen(won!)).toBe('Voorbeeld United uit 2–2 (4–5 n.s.)')
    expect(heard(won!)).toContain(', 2 tegen 2, na strafschoppen 4 tegen 5, gewonnen')
    expect(won!.querySelector('.hf-short-match-win')).not.toBeNull()
    expect(seen(lost!)).toBe('Testclub thuis 1–1 (2–3 n.s.)')
    expect(heard(lost!)).toContain(', 1 tegen 1, na strafschoppen 2 tegen 3, verloren')
    expect(lost!.querySelector('.hf-short-match-loss')).not.toBeNull()
  })

  it('says per goal the minute, the score and what it means, and no middle dots', () => {
    const { container } = render(<TopScorersTable caption={props.caption} rows={withMatches} />)
    const [first, second] = items(container)

    expect(heard(first!.children[1]!)).toBe(
      '24 okt, Doelpunt, Minuut 12, stand 1 tegen 0, voor, Doelpunt, Minuut 67, stand 2 tegen 0, voor, strafschop',
    )
    expect(heard(second!.children[1]!)).toBe('1 nov, Doelpunt, Minuut 90 plus 2, stand 3 tegen 1, achter')
  })

  it('keeps each part of the second line in one piece', () => {
    const { container } = render(<TopScorersTable caption={props.caption} rows={withMatches} />)
    const parts = [...items(container)[0]!.querySelectorAll('.hf-top-scorers-part')]

    expect(parts.map((part) => seen(part))).toEqual(['24 okt', '12’ 1–0', '67’ 2–0 str.'])
  })

  const oneMatch = (goals: TopScorersTableGoal[], home = true): TopScorersTableRow[] => [
    {
      goals: 2,
      players: [{ givenName: 'Wouter', id: 1, matches: [{ ...matches[0]!, goals, home }], surname: 'Proefman' }],
      position: 1,
    },
  ]
  const metaOf = (goals: TopScorersTableGoal[], home = true) => {
    const { container } = render(<TopScorersTable caption={props.caption} rows={oneMatch(goals, home)} />)

    return { container, line: items(container)[0]!.children[1]! }
  }

  it.each([
    ['we lead at home', true, { away: 0, home: 1 }, 'voor'],
    ['we trail at home', true, { away: 1, home: 0 }, 'achter'],
    ['we lead away', false, { away: 2, home: 1 }, 'voor'],
    ['we trail away', false, { away: 1, home: 2 }, 'achter'],
    ['it is level', false, { away: 2, home: 2 }, 'gelijk'],
  ] as const)('shows the score after a goal as plain text and says it in words when %s', (_, home, score, words) => {
    const { line } = metaOf([{ minute: 5, score }], home)

    // The home club first, whichever side we are on.
    expect(seen(line)).toBe(`24 okt · 5’ ${score.home}–${score.away}`)
    // Only the piece that keeps it whole is around the score, without a colour or a weight.
    expect([...line.querySelectorAll('.hf-short-goal-piece')].map((piece) => piece.className)).toEqual([
      'hf-short-goal-piece',
      'hf-short-goal-piece',
    ])
    expect(line.querySelector('.hf-short-goal-piece *:not(svg, svg *)')).toBeNull()
    expect(heard(line)).toContain(`stand ${score.home} tegen ${score.away}, ${words}`)
  })

  it('shows the score alone for a goal without a minute, and never "minuut onbekend"', () => {
    const { container, line } = metaOf([{ score: { away: 0, home: 1 } }])

    expect(seen(line)).toBe('24 okt · 1–0')
    expect(heard(line)).toBe('24 okt, Doelpunt, Stand 1 tegen 0, voor')
    expect(container.textContent).not.toContain('onbekend')
  })

  it('shows the minute alone for a goal without a certain score', () => {
    const { line } = metaOf([{ minute: 30 }])

    expect(seen(line)).toBe('24 okt · 30’')
    expect(heard(line)).toBe('24 okt, Doelpunt, Minuut 30')
  })

  it('shows only the day, without an icon, for a single goal we know nothing of', () => {
    const { line } = metaOf([{}])

    expect(seen(line)).toBe('24 okt')
    expect(icons(line)).toEqual([])
  })

  it('puts the ball before each goal, never one with "2×", and before a penalty alone', () => {
    const { line } = metaOf([{ minute: 12 }, { score: { away: 0, home: 2 } }, { penalty: true }])

    expect(icons(line)).toEqual(['goal', 'goal', 'goal'])
    expect(line.textContent).not.toContain('×')
    expect(heard(line)).toBe('24 okt, Doelpunt, Minuut 12, Doelpunt, Stand 2 tegen 0, voor, Doelpunt, Strafschop')
    // The icon stands in the part of its goal, before the first thing it says.
    expect(
      [...line.querySelectorAll('.hf-short-goal-piece:first-child')].map(
        (piece) => piece.querySelector('svg') !== null,
      ),
    ).toEqual([true, true, true])
  })

  it('says how many goals there were when we know nothing of two or more', () => {
    const { container, line } = metaOf([{}, {}])

    expect(seen(line)).toBe('24 okt · 2 doelpunten')
    expect(heard(line)).toBe('24 okt, 2 doelpunten')
    expect(icons(line)).toEqual(['goal'])
    // The icon stays with the number; the word may go to the next line.
    expect(seen(line.querySelector('.hf-top-scorers-start')!)).toBe('2')
    expect(container.textContent).not.toContain('onbekend')
  })

  it('leaves a goal we know nothing of out beside one with a minute', () => {
    const { line } = metaOf([{ minute: 12 }, {}])

    expect(seen(line)).toBe('24 okt · 12’')
  })

  it.each([
    ['behind the score', { minute: 67, penalty: true, score: { away: 0, home: 1 } }, '67’ 1–0 str.'],
    ['behind the minute without a score', { minute: 67, penalty: true }, '67’ str.'],
    ['behind the score without a minute', { penalty: true, score: { away: 0, home: 1 } }, '1–0 str.'],
    ['alone without both', { penalty: true }, 'str.'],
  ])('writes "str." of a penalty %s', (_, goal, text) => {
    const { line } = metaOf([goal])

    expect(seen(line)).toBe(`24 okt · ${text}`)
    expect(heard(line)?.toLowerCase()).toContain('strafschop')
    expect(line.querySelector('abbr')?.getAttribute('title')).toBe('Strafschop')
  })

  it('keeps the number of goals before "str." when nothing else is known', () => {
    const { line } = metaOf([{}, { penalty: true }])

    expect(seen(line)).toBe('24 okt · 2 doelpunten · str.')
    expect(heard(line)).toBe('24 okt, 2 doelpunten, Strafschop')
    expect(icons(line)).toEqual(['goal'])
  })

  it('has the legend "str. strafschop" under the matches of a row with a penalty, and none without', () => {
    const { container, rerender } = render(<TopScorersTable caption={props.caption} rows={withMatches} />)

    expect(container.querySelector('.hf-top-scorers-penalty-legend')?.textContent).toBe('str. strafschop')

    rerender(<TopScorersTable caption={props.caption} rows={oneMatch([{ minute: 12 }])} />)

    expect(container.querySelector('.hf-top-scorers-penalty-legend')).toBeNull()
  })

  it('adds a third column of figures, which is the bold one, without a bar', () => {
    const { container } = render(
      <TopScorersTable
        {...props}
        figure={tableColumns.goals}
        rows={[
          {
            goals: 6,
            players: [{ givenName: 'Wouter', id: 1, surname: 'Proefman' }],
            position: 1,
            second: 3,
            third: 9,
          },
          { goals: 0, players: [{ id: 3, surname: 'Testvoort' }], position: 2, second: 2, third: 2 },
        ]}
        secondFigure={tableColumns.assists}
        thirdFigure={tableColumns.goalInvolvement}
      />,
    )

    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      '#plaats',
      'Speler',
      'doelpunten',
      'assists',
      'doelpunten en assists',
    ])
    expect(
      screen
        .getAllByRole('row')
        .slice(1)
        .map((row) =>
          within(row)
            .getAllByRole('cell')
            .map((cell) => cell.textContent),
        ),
    ).toEqual([
      ['1', '6', '3', '9'],
      ['2', '0', '2', '2'],
    ])
    expect(container.querySelectorAll('td.hf-key')).toHaveLength(2)
    expect([...container.querySelectorAll('td.hf-key')].map((cell) => cell.textContent)).toEqual(['9', '2'])
    expect(container.querySelector('.hf-bar')).toBeNull()
    expect(container.querySelector('.hf-bar-legend')?.textContent).toContain('doelpunten en assists')
  })

  it('shows a dash for a second and third figure that are not known, and no nought', () => {
    const { container } = render(
      <TopScorersTable
        {...props}
        figure={tableColumns.goals}
        rows={[
          { goals: 2, players: [{ id: 1, surname: 'Proefman' }], position: 1 },
          { goals: 1, players: [{ id: 2, surname: 'Testvoort' }], position: 2, second: 0, third: 1 },
        ]}
        secondFigure={tableColumns.assists}
        thirdFigure={tableColumns.goalInvolvement}
      />,
    )
    const [unknown, known] = screen
      .getAllByRole('row')
      .slice(1)
      .map((row) => within(row).getAllByRole('cell'))

    expect(unknown!.map((cell) => cell.textContent)).toEqual(['1', '2', '–niet bekend', '–niet bekend'])
    expect(known!.map((cell) => cell.textContent)).toEqual(['2', '1', '0', '1'])
    for (const cell of unknown!.slice(2)) {
      expect(cell.querySelector('[aria-hidden="true"]')?.textContent).toBe('–')
      expect(cell.querySelector('.hf-visually-hidden')?.textContent).toBe('niet bekend')
      expect(cell.className).toBe('hf-numeric hf-top-scorers-unknown')
    }
    expect(container.querySelectorAll('td.hf-key')).toHaveLength(1)
  })

  it.each([
    ['showYears', { showYears: true }, 5],
    ['thirdFigure', { secondFigure: tableColumns.assists, thirdFigure: tableColumns.goalInvolvement }, 6],
    ['showMinutesPerGoal', { showMinutesPerGoal: true }, 5],
    ['secondFigure', { secondFigure: tableColumns.red }, 5],
    ['showYears and showMinutesPerGoal', { showMinutesPerGoal: true, showYears: true }, 6],
  ])('lets the row of the matches span every column with %s', (_, options, columns) => {
    const { container } = render(<TopScorersTable caption={props.caption} rows={withMatches} {...options} />)

    expect(container.querySelectorAll('.hf-top-scorers-table > thead th')).toHaveLength(columns)
    expect(container.querySelector('.hf-top-scorers-panel > td')?.getAttribute('colspan')).toBe(String(columns))
  })

  it.each([['showYears' as const], ['showMinutesPerGoal' as const]])(
    'gives each player of a shared place an arrow with %s, because each has a row',
    (option) => {
      render(<TopScorersTable caption={props.caption} rows={withMatches} {...{ [option]: true }} />)

      expect(
        screen.getAllByRole('button', { name: /^Wedstrijden van/u }).map((button) => button.getAttribute('aria-label')),
      ).toEqual(['Wedstrijden van Wouter Proefman', 'Wedstrijden van Rick Demo', 'Wedstrijden van Pieter Voorbeeld'])
    },
  )

  it('opens and closes a row with Enter and the space bar, and keeps the focus on the arrow', async () => {
    const user = userEvent.setup()

    render(<TopScorersTable caption={props.caption} rows={withMatches} />)
    await user.tab()
    // The name has no link here, so the arrow is the first stop after the scrolling block.
    while (document.activeElement !== toggle()) {
      await user.tab()
    }

    for (const [key, expanded] of [
      ['{Enter}', 'true'],
      ['{Enter}', 'false'],
      [' ', 'true'],
      [' ', 'false'],
    ] as const) {
      await user.keyboard(key)

      expect(toggle().getAttribute('aria-expanded')).toBe(expanded)
      expect(document.activeElement).toBe(toggle())
    }
  })

  it('names the arrow with aria-label alone, without a title that says it again', () => {
    render(<TopScorersTable caption={props.caption} rows={withMatches} />)

    expect(toggle().getAttribute('title')).toBeNull()
  })

  it('leaves a table without matches as it was: no arrow column and no row for matches', () => {
    const { container } = render(<TopScorersTable {...props} />)

    expect(screen.queryAllByRole('button')).toHaveLength(0)
    expect(container.querySelector('.hf-top-scorers-toggle, .hf-top-scorers-panel')).toBeNull()
    expect(container.querySelector('.hf-top-scorers')?.classList.contains('hf-top-scorers-expandable')).toBe(false)
  })

  describe('with the competition and a caption of their own', () => {
    const competitionRows: TopScorersTableRow[] = [
      {
        goals: 2,
        players: [
          {
            givenName: 'Wouter',
            id: 1,
            matches: matches.map((match, index) => ({
              ...match,
              competition: index === 0 ? 'KNVB Beker' : 'UEFA Cup',
            })),
            matchesCaption: 'De zeges die Wouter Proefman besliste',
            surname: 'Proefman',
          },
        ],
        position: 1,
      },
    ]

    it('says the competition after the day, before the goals', () => {
      const { container } = render(<TopScorersTable caption={props.caption} rows={competitionRows} />)

      expect(items(container).map((item) => seen(item.children[1]!))).toEqual([
        '24 okt · KNVB Beker · 12’ 1–0 · 67’ 2–0 str.',
        '1 nov · UEFA Cup · 90+2’ 3–1',
      ])
    })

    it('names the list under the row with the name it is given', () => {
      const { container } = render(<TopScorersTable caption={props.caption} rows={competitionRows} />)

      expect(container.querySelector('.hf-top-scorers-panel ul')?.getAttribute('aria-label')).toBe(
        'De zeges die Wouter Proefman besliste',
      )
      expect(toggle().getAttribute('aria-label')).toBe('Wedstrijden van Wouter Proefman')
    })
  })

  describe('with the minute the player came on', () => {
    const cameOnRows = (cameOn: { minute: number; stoppageMinutes?: number }): TopScorersTableRow[] => [
      {
        goals: 2,
        players: [{ givenName: 'Wouter', id: 1, matches: [{ ...matches[0]!, cameOn }], surname: 'Proefman' }],
        position: 1,
      },
    ]

    it.each([
      [{ minute: 70 }, '70’', 'ingevallen in minuut 70'],
      [{ minute: 45, stoppageMinutes: 2 }, '45+2’', 'ingevallen in minuut 45 plus 2'],
    ])('says it after the day, before the goals', (cameOn, shown, spoken) => {
      const { container } = render(<TopScorersTable caption={props.caption} rows={cameOnRows(cameOn)} />)
      const line = items(container)[0]!.children[1]!

      expect(seen(line)).toBe(`24 okt · ${shown} · 12’ 1–0 · 67’ 2–0 str.`)
      expect(heard(line)).toBe(
        `24 okt, ${spoken}, Doelpunt, Minuut 12, stand 1 tegen 0, voor, ` +
          'Doelpunt, Minuut 67, stand 2 tegen 0, voor, strafschop',
      )
      expect(icons(line)).toEqual(['in', 'goal', 'goal'])
    })

    it('keeps the arrow of coming on in one piece with its minute', () => {
      const { container } = render(<TopScorersTable caption={props.caption} rows={cameOnRows({ minute: 70 })} />)
      const parts = [...items(container)[0]!.querySelectorAll('.hf-top-scorers-part')]

      expect(seen(parts[1]!)).toBe('70’')
      expect(icons(parts[1]!)).toEqual(['in'])
      expect(parts[1]!.classList.contains('hf-top-scorers-moment')).toBe(false)
    })
  })

  it('sends no arrow without JavaScript, and keeps the matches hidden', () => {
    const html = renderToString(<TopScorersTable caption={props.caption} rows={withMatches} />)

    expect(html).not.toContain('<button')
    expect(html).toMatch(/<tr class="hf-top-scorers-panel" hidden/u)
  })
})

describe('TopScorersTable without places', () => {
  it('has no column of the places, in the head or in a row', () => {
    render(<TopScorersTable {...props} showPlaces={false} />)

    expect(screen.queryByText('plaats')).toBeNull()
    expect(screen.getAllByRole('columnheader').map((head) => head.textContent)[0]).toBe('Speler')
    expect(within(screen.getAllByRole('row')[1]!).getAllByRole('cell')).toHaveLength(1)
  })
})

describe('TopScorersTable with a whole', () => {
  const rows = [
    { goals: 900, players: [{ id: 1, surname: 'Een' }], position: 1 },
    { goals: 100, players: [{ id: 2, surname: 'Twee' }], position: 2 },
  ] satisfies Parameters<typeof TopScorersTable>[0]['rows']
  const shares = (whole?: number) => {
    const { container } = render(<TopScorersTable caption="Minuten" rows={[...rows]} whole={whole} />)

    return [...container.querySelectorAll<HTMLElement>('.hf-bar')].map((bar) =>
      bar.style.getPropertyValue('--hf-bar-share'),
    )
  }

  it('makes each bar as long as its share of the whole, and without it of the top', () => {
    expect(shares(1000)).toEqual(['90', '10'])
    expect(shares()).toEqual(['100', '11.11'])
  })

  it.each([
    { name: 'close numbers', rows: [rows[0]!, { ...rows[1]!, goals: 800 }], shownRows: undefined },
    { name: 'one row', rows: [rows[0]!], shownRows: undefined },
    { name: 'a closed list of one row', rows: [...rows], shownRows: 1 },
  ])('always has bars: $name (#2787)', (table) => {
    const { container } = render(
      <TopScorersTable caption="Minuten" rows={table.rows} shownRows={table.shownRows} whole={1000} />,
    )

    expect(container.querySelectorAll('.hf-bar')).toHaveLength(table.rows.length)
    expect(container.querySelector('th.hf-bar-head')).not.toBeNull()
  })
})
