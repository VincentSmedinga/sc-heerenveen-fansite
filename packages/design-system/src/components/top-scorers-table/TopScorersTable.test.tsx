import { fireEvent, render, screen, within } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { userEvent } from 'storybook/test'
import { describe, expect, it } from 'vitest'

import { tableColumns } from '../table-columns'
import { TopScorersTable, type TopScorersTableMinute, type TopScorersTableRow } from './TopScorersTable'

const rows: TopScorersTableRow[] = [
  { goals: 8, players: [{ givenName: 'Wouter', id: 1, surname: 'Proefman' }], position: 1 },
  { goals: 4, players: [{ givenName: 'Gerrit', id: 2, surname: 'Nepper' }], position: 2 },
  { goals: 4, players: [{ id: 'naam:Testvoort', surname: 'Testvoort' }], position: 2 },
  { goals: 1, players: [{ givenName: 'Rick', id: 4, surname: 'Demo' }], position: 4 },
]

const props = { caption: 'Doelpuntenmakers van sc Heerenveen in het seizoen 2026/27', rows }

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
      goals: index === 0 ? 2 : 1,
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
      { goals: 3, players: [{ givenName: 'Wouter', id: 1, surname: 'Proefman' }], position: 1 },
      {
        goals: 2,
        players: [
          { givenName: 'Gerrit', id: 2, surname: 'Nepper' },
          { id: 3, surname: 'Testvoort' },
        ],
        position: 2,
      },
      {
        goals: 1,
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

      expect(cells(1)).toEqual(['2', '2'])
      expect(cells(2)).toEqual(['3', '1'])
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

    it('makes equal goals equal bars', () => {
      const { container } = render(
        <TopScorersTable {...props} rows={rows.map((row) => ({ ...row, goals: 3, position: 1 }))} />,
      )

      expect(barLengths(container)).toEqual(['100', '100', '100', '100'])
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

  describe('with showGoalsPerMatch', () => {
    const perMatchRows: TopScorersTableRow[] = [
      { goals: 8, players: [{ givenName: 'Wouter', goalsPerMatch: '0,32', id: 1, surname: 'Proefman' }], position: 1 },
      {
        goals: 4,
        players: [
          { givenName: 'Gerrit', goalsPerMatch: '0,17', id: 2, surname: 'Nepper' },
          { givenName: 'Joris', goalsPerMatch: '0,50', id: 3, surname: 'Testvoort' },
        ],
        position: 2,
      },
    ]

    it('adds the column doelpunten per wedstrijd after the goals, named "doelpunten per wedstrijd" for a screen reader', () => {
      render(<TopScorersTable {...props} rows={perMatchRows} showGoalsPerMatch />)

      expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
        '#plaats',
        'Speler',
        'doelpunten',
        'doelpunten per wedstrijd',
      ])
      expect(screen.getByRole('columnheader', { name: 'doelpunten per wedstrijd' }).getAttribute('scope')).toBe('col')
    })

    it('gives every player a row of their own, with the place they share, and the figure as text', () => {
      render(<TopScorersTable {...props} rows={perMatchRows} showGoalsPerMatch />)
      const row = (name: RegExp) =>
        within(screen.getByRole('row', { name }))
          .getAllByRole('cell')
          .map((cell) => cell.textContent)

      expect(screen.getAllByRole('rowheader').map((header) => header.textContent)).toEqual([
        'Wouter Proefman',
        'Gerrit Nepper',
        'Joris Testvoort',
      ])
      expect(row(/Gerrit Nepper/)).toEqual(['2', '4', '0,17'])
      expect(row(/Joris Testvoort/)).toEqual(['⋮gedeeld 2', '4', '0,50'])
    })

    it('keeps the bars a share of the top scorer', () => {
      const { container } = render(<TopScorersTable {...props} rows={perMatchRows} showGoalsPerMatch />)

      expect(barLengths(container)).toEqual(['100', '50', '50'])
    })

    it('says in the legend what doelpunten per wedstrijd is, with the icons of both columns', () => {
      const { container } = render(<TopScorersTable {...props} rows={perMatchRows} showGoalsPerMatch />)

      expect(legendOf(container)).toEqual(['doelpunten', 'doelpunten per wedstrijd.'])
      expect(container.querySelector('.hf-bar-legend')?.textContent).toContain(
        '. Doelpunten per wedstrijd: de doelpunten gedeeld door de wedstrijden die de speler speelde, ook als invaller, volgens de selectie op Wikipedia.',
      )
      // The full stop is part of the last item, so it never stands alone on a line.
      expect(container.querySelector('.hf-table-legend-item:last-child .hf-table-legend-stop')?.textContent).toBe('.')
    })
  })

  describe('without showGoalsPerMatch', () => {
    it('is as it was: no column per match, shared rows stay shared and the legend is the goals alone', () => {
      const shared: TopScorersTableRow[] = [
        {
          goals: 4,
          players: [
            { givenName: 'Gerrit', goalsPerMatch: '0,17', id: 2, surname: 'Nepper' },
            { givenName: 'Joris', goalsPerMatch: '0,50', id: 3, surname: 'Testvoort' },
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
      dateText: 'za 24 okt',
      goalsAgainst: 0,
      goalsFor: 2,
      home: true,
      href: '#wedstrijd-1',
      id: 1,
      minutes: [{ text: '12’' }, { penalty: true, text: '67’' }],
      opponent: 'Testclub',
    },
    {
      date: '2026-11-01',
      dateText: 'zo 1 nov',
      goalsAgainst: 3,
      goalsFor: 1,
      home: false,
      id: 2,
      minutes: [{ text: '90+2’' }],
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

  it('shows each match with its day, its short line and its minutes, under a table that names them', () => {
    const { container } = render(<TopScorersTable caption={props.caption} rows={withMatches} />)
    const table = container.querySelector<HTMLElement>('.hf-top-scorers-panel table')!
    const lines = [...table.querySelectorAll(':scope > tbody > tr')].map((row) =>
      [...row.children].map((cell) => cell.textContent?.replaceAll(/\s+/gu, ' ').trim()),
    )

    expect(table.querySelector('caption')?.textContent).toBe('De wedstrijden waarin Wouter Proefman scoorde')
    expect(lines[0]?.[0]).toBe('za 24 okt')
    expect(lines[0]?.[1]).toContain('Testclub thuis 2–0')
    expect(lines[0]?.[2]).toBe('12’, 67’ str., strafschop')
    expect(lines[1]?.[2]).toBe('90+2’')
    expect(lines[1]?.[1]).toContain('Voorbeeld United uit 3–1')
    expect(table.querySelector('time')?.getAttribute('datetime')).toBe('2026-10-24')
    expect(table.querySelector('a')?.getAttribute('href')).toBe('#wedstrijd-1')
    expect([...table.querySelectorAll('thead th')].map((cell) => cell.textContent)).toEqual([
      'Datum',
      'Wedstrijd',
      'Minuten',
    ])
  })

  it('names each match with a row header, and leaves the day and the minutes plain cells', () => {
    const { container } = render(<TopScorersTable caption={props.caption} rows={withMatches} />)
    const lines = [...container.querySelectorAll('.hf-top-scorers-panel table > tbody > tr')]

    expect(lines.map((line) => [...line.children].map((cell) => cell.tagName))).toEqual([
      ['TD', 'TH', 'TD'],
      ['TD', 'TH', 'TD'],
    ])
    expect(lines.map((line) => line.querySelector('th')?.getAttribute('scope'))).toEqual(['row', 'row'])
    expect(lines[0]?.querySelector('th')?.textContent).toContain('Testclub thuis 2–0')
    expect(lines[1]?.querySelector('th')?.textContent).toContain('Voorbeeld United uit 3–1')
  })

  const minuteCells = (container: HTMLElement) => [
    ...container.querySelectorAll<HTMLElement>('td.hf-top-scorers-match-minutes'),
  ]

  it('writes "str." after a penalty, says "strafschop" to a screen reader and keeps the two on one line', () => {
    const { container } = render(<TopScorersTable caption={props.caption} rows={withMatches} />)
    const [first] = minuteCells(container)
    const [plain, penalty] = [...first!.querySelectorAll('.hf-top-scorers-minute')]

    expect(plain?.textContent).toBe('12’')
    expect(penalty?.querySelector('[aria-hidden="true"] abbr')?.getAttribute('title')).toBe('Strafschop')
    expect(penalty?.querySelector('[aria-hidden="true"]')?.textContent).toBe(' str.')
    expect(penalty?.querySelector('.hf-visually-hidden')?.textContent).toBe(', strafschop')
    expect(penalty?.firstChild?.textContent).toBe('67’')
  })

  const oneMatch = (minutes: TopScorersTableMinute[]): TopScorersTableRow[] => [
    {
      goals: 2,
      players: [{ givenName: 'Wouter', id: 1, matches: [{ ...matches[0]!, minutes }], surname: 'Proefman' }],
      position: 1,
    },
  ]

  it('says "minuut onbekend" for a goal without a minute, and only holds the last word to "str."', () => {
    const { container } = render(
      <TopScorersTable caption={props.caption} rows={oneMatch([{ text: '12’' }, { penalty: true }])} />,
    )
    const [cell] = minuteCells(container)

    expect(cell?.textContent).toBe('12’, minuut onbekend str., strafschop')
    expect(cell?.querySelectorAll('.hf-top-scorers-minute')[1]?.firstChild?.textContent).toBe('onbekend')
  })

  it('has the legend "str.: strafschop" under the matches of a row with a penalty, and none without', () => {
    const { container, rerender } = render(<TopScorersTable caption={props.caption} rows={withMatches} />)

    expect(container.querySelector('.hf-top-scorers-penalty-legend')?.textContent).toBe('str.: strafschop')

    rerender(<TopScorersTable caption={props.caption} rows={oneMatch([{ text: '12’' }])} />)

    expect(container.querySelector('.hf-top-scorers-penalty-legend')).toBeNull()
  })

  it.each([
    ['showYears', { showYears: true }, 5],
    ['showGoalsPerMatch', { showGoalsPerMatch: true }, 5],
    ['secondFigure', { secondFigure: tableColumns.red }, 5],
    ['showYears and showGoalsPerMatch', { showGoalsPerMatch: true, showYears: true }, 6],
  ])('lets the row of the matches span every column with %s', (_, options, columns) => {
    const { container } = render(<TopScorersTable caption={props.caption} rows={withMatches} {...options} />)

    expect(container.querySelectorAll('.hf-top-scorers-table > thead th')).toHaveLength(columns)
    expect(container.querySelector('.hf-top-scorers-panel > td')?.getAttribute('colspan')).toBe(String(columns))
  })

  it.each([['showYears' as const], ['showGoalsPerMatch' as const]])(
    'gives each player of a shared place an arrow with %s, because each has a row',
    (option) => {
      render(<TopScorersTable caption={props.caption} rows={withMatches} {...{ [option]: true }} />)

      expect(screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual([
        'Wedstrijden van Wouter Proefman',
        'Wedstrijden van Rick Demo',
        'Wedstrijden van Pieter Voorbeeld',
      ])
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

    it('says the competition with the day, above the match, in place of a column of the day', () => {
      const { container } = render(<TopScorersTable caption={props.caption} rows={competitionRows} />)
      const table = container.querySelector<HTMLElement>('.hf-top-scorers-panel table')!

      expect([...table.querySelectorAll('thead th')].map((cell) => cell.textContent)).toEqual(['Wedstrijd', 'Minuten'])
      // The column headers are not shown: a screen reader still gets them.
      expect(table.querySelectorAll('thead th > .hf-visually-hidden')).toHaveLength(2)
      expect(
        [...table.querySelectorAll('tbody th[scope="row"] > .hf-top-scorers-folded-day')].map((day) => day.textContent),
      ).toEqual(['za 24 okt · KNVB Beker', 'zo 1 nov · UEFA Cup'])
      expect(table.querySelectorAll('tbody > tr > *')).toHaveLength(4)
      expect(container.querySelector('.hf-top-scorers-matches-stacked')).not.toBeNull()
    })

    it('names the table under the row with the caption it is given', () => {
      const { container } = render(<TopScorersTable caption={props.caption} rows={competitionRows} />)

      expect(container.querySelector('.hf-top-scorers-panel caption')?.textContent).toBe(
        'De zeges die Wouter Proefman besliste',
      )
      expect(toggle().getAttribute('aria-label')).toBe('Wedstrijden van Wouter Proefman')
    })

    it('is as it was without them: a column of the day, shown headers and no separator', () => {
      const { container } = render(<TopScorersTable caption={props.caption} rows={withMatches} />)
      const table = container.querySelector<HTMLElement>('.hf-top-scorers-panel table')!

      expect(table.querySelector('thead .hf-visually-hidden')).toBeNull()
      expect(table.textContent).not.toContain('·')
      expect(container.querySelector('.hf-top-scorers-matches-stacked')).toBeNull()
    })
  })

  it('sends no arrow without JavaScript, and keeps the matches hidden', () => {
    const html = renderToString(<TopScorersTable caption={props.caption} rows={withMatches} />)

    expect(html).not.toContain('<button')
    expect(html).toMatch(/<tr class="hf-top-scorers-panel" hidden/u)
  })
})
