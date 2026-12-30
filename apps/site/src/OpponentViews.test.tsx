// @vitest-environment jsdom
import type { PublicClubMatch, PublicClubRecord } from '@fansite/db/queries'

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'

import type { Meeting } from './opponents'

import { matchPageKey } from './match-pages'
import {
  ClubMeetingsCard,
  ClubNewsCard,
  ClubPlacesCard,
  ClubsCard,
  ClubScoreCountsCard,
  ClubTopScorersCard,
  LastWinCard,
  RankingCard,
} from './OpponentViews'
import { legendsOf } from './test-legend'
import { testclub } from './test-opponents'

const record = (
  name: string,
  won: number,
  drawn: number,
  lost: number,
  goalsFor: number,
  goalsAgainst: number,
): PublicClubRecord => ({
  country: null,
  drawn,
  firstPlayedSeason: '2024/25',
  goalsAgainst,
  goalsFor,
  id: name.length,
  lost,
  name,
  played: won + drawn + lost,
  slug: name.toLowerCase(),
  unknown: 0,
  won,
})

// Sparta scored the most goals but has the lower goal difference; Zwolle has the highest.
const records = [record('Sparta', 4, 2, 4, 20, 15), record('Venlo', 1, 1, 5, 6, 14), record('Zwolle', 5, 0, 0, 9, 1)]

afterEach(cleanup)

const names = () => screen.getAllByRole('rowheader').map((header) => header.textContent)
const figures = (column: number) =>
  [...document.querySelectorAll(`tbody td:nth-of-type(${column})`)].map((cell) => cell.textContent)

describe('ClubsCard with results we do not know', () => {
  const unknownOnly = { ...record('Osasuna', 0, 0, 0, 0, 0), unknown: 1 }
  const partly = { ...record('Sligo', 0, 0, 1, 0, 2), unknown: 2 }
  const card = (entries: PublicClubRecord[]) => (
    <ClubsCard
      address="/tegenstanders"
      choice="all"
      competitions={['Eredivisie']}
      query=""
      records={entries}
      since="1990/91"
    />
  )
  const cellsOf = (name: string) =>
    [
      ...screen
        .getByRole('rowheader', { name: new RegExp(name) })
        .closest('tr')!
        .querySelectorAll('td'),
    ].map((cell) => cell.textContent)

  it('has a dash for each 0 of a club with only unknown results, and no 0', () => {
    render(card([unknownOnly, ...records]))

    expect(cellsOf('Osasuna')).toEqual(Array.from({ length: 6 }, () => '–niet bekend'))
    // A known 0 stays a 0.
    expect(cellsOf('Zwolle').slice(2, 4)).toEqual(['0', '0'])
  })

  it('shows what we know of a club we know a part of', () => {
    render(card([partly]))

    expect(cellsOf('Sligo')).toEqual(['1', '–niet bekend', '–niet bekend', '1', '–niet bekend', '−2'])
  })

  it('says under the table how many results we do not know and what the dash means', () => {
    const { container } = render(card([unknownOnly, partly]))

    expect(container.textContent).toContain('Van 3 wedstrijden kennen we de uitslag niet. Die tellen niet mee.')
    // What the dash means is under the legend of the table, not in the line at the foot.
    expect(container.querySelector('.hf-bar-legend')?.textContent).toContain('Een streepje: dat cijfer kennen we niet.')
  })

  it('sorts a dash last whichever way the column goes', () => {
    render(card([unknownOnly, ...records]))
    const button = screen.getByRole('button', { name: /gewonnen|winst/ })

    fireEvent.click(button)
    expect(names().at(-1)).toContain('Osasuna')
    fireEvent.click(button)
    expect(names().at(-1)).toContain('Osasuna')
  })
})

describe('ClubsCard', () => {
  const card = (choice: 'all' | 'league' = 'all', competitions = ['Eredivisie']) => (
    <ClubsCard
      address="/tegenstanders"
      choice={choice}
      competitions={competitions}
      query=""
      records={records}
      since="2022/23"
    />
  )

  it('names the league after the matches counted, in the caption and under the table', () => {
    render(card('league', ['Eredivisie', 'Eerste divisie']))

    expect(document.querySelector('caption')?.textContent).toContain('met onze uitslagen tegen elk in de competitie')
    expect(screen.getByText('Alleen de competitie, 3 clubs, sinds 2022/23')).toBeTruthy()
  })

  it('says how many clubs the table has, before the season, and in the singular for one', () => {
    const { rerender } = render(card())

    expect(screen.getByText('3 clubs, sinds 2022/23')).toBeTruthy()

    rerender(
      <ClubsCard
        address="/tegenstanders"
        choice="europe"
        competitions={['Eredivisie']}
        query=""
        records={records.slice(0, 1)}
        since="2022/23"
      />,
    )

    expect(screen.getByText('Alleen Europa, 1 club, sinds 2022/23')).toBeTruthy()
  })

  it('has no line, and no number, without a club', () => {
    render(
      <ClubsCard
        address="/tegenstanders"
        choice="all"
        competitions={['Eredivisie']}
        query=""
        records={[]}
        since="2022/23"
      />,
    )

    expect(screen.getByText('We hebben nog geen uitslagen. Kijk straks nog eens.')).toBeTruthy()
    expect(screen.queryByText(/sinds/u)).toBeNull()
  })

  it('sorts clubs with the same points on the points lost, the goal difference, the goals for and the name', () => {
    // From A to Z. All but Kampioen have 6 points. Each next club differs from the one above it
    // in one step, and the steps after it say the opposite.
    const level = [
      record('Aal', 2, 0, 1, 4, 2),
      record('Bij', 2, 0, 1, 4, 2),
      record('Doelpunten', 2, 0, 1, 9, 7),
      record('Kampioen', 3, 0, 0, 3, 0),
      record('Saldo', 2, 0, 1, 7, 2),
      record('Weinig', 2, 0, 0, 2, 1),
    ]
    const sorted = (
      <ClubsCard
        address="/tegenstanders"
        choice="all"
        competitions={['Eredivisie']}
        query=""
        records={level}
        since="2022/23"
      />
    )
    render(sorted)

    expect(names()).toEqual(['Aal', 'Bij', 'Doelpunten', 'Kampioen', 'Saldo', 'Weinig'])

    fireEvent.click(screen.getByRole('button', { name: 'punten' }))

    expect(names()).toEqual(['Kampioen', 'Weinig', 'Saldo', 'Doelpunten', 'Aal', 'Bij'])
    // The cell has the points and nothing else.
    expect(figures(5)).toEqual(['9', '6', '6', '6', '6', '6'])

    fireEvent.click(screen.getByRole('button', { name: 'punten' }))

    expect(names()).toEqual(['Aal', 'Bij', 'Doelpunten', 'Saldo', 'Weinig', 'Kampioen'])
  })

  it('shows the goal difference with its sign in the last column, and the points before it', () => {
    render(card())

    expect(figures(5)).toEqual(['14', '4', '15'])
    expect(figures(6)).toEqual(['+5', '−8', '+8'])
  })

  it('puts winst, gelijk and verlies behind the button Toon meer in a narrow card, with their items in the legend', () => {
    const { container } = render(card())

    expect(screen.getByRole('button', { name: 'Toon meer, kolommen van Alle tegenstanders' })).toBeTruthy()
    expect(
      [...container.querySelectorAll('thead th.hf-more-column')].map((header) => header.textContent?.trim()),
    ).toEqual(['winst', 'gelijk', 'verlies'])
    expect(container.querySelectorAll('tbody td.hf-more-column')).toHaveLength(records.length * 3)
    expect(container.querySelectorAll('.hf-table-legend-item.hf-more-column')).toHaveLength(3)
    expect(container.querySelectorAll('.hf-table-legend-item')).toHaveLength(6)
  })

  it('counts three for a win over seasons with two, and says so in the line under the list', () => {
    const early = records.map((entry, index) => (index === 0 ? { ...entry, firstPlayedSeason: '1994/95' } : entry))
    const { container } = render(
      <ClubsCard
        address="/tegenstanders"
        choice="all"
        competitions={['Eredivisie']}
        query=""
        records={early}
        since="1990/91"
      />,
    )

    expect(figures(5)).toEqual(['14', '4', '15'])
    expect(container.textContent).toContain('3 clubs, sinds 1990/91. Winst telt hier 3 punten, ook tot en met 1994/95.')
  })

  it('says nothing about it when every season of the list gave three', () => {
    const { container } = render(card())

    expect(container.querySelector('.hf-table-legend')?.textContent).toContain('punten (3 per winst, 1 per gelijkspel)')
    expect(container.textContent).not.toContain('1994/95')
  })

  it('shows the flag of the country before the name, as decoration in a link named by the club', () => {
    render(
      <ClubsCard
        address="/tegenstanders"
        choice="all"
        competitions={['Eredivisie']}
        query=""
        records={records.map((entry, index) => ({ ...entry, country: index === 0 ? 'NL' : index === 1 ? 'DE' : null }))}
        since="2022/23"
      />,
    )

    const links = screen.getAllByRole('link')

    expect(links.map((link) => link.textContent)).toEqual(['Sparta', 'Venlo', 'Zwolle'])
    expect(links[0]?.getAttribute('href')).toBe('/tegenstanders/sparta')
    expect(document.querySelectorAll('tbody img.hf-flag')).toHaveLength(2)
    expect([...document.querySelectorAll('tbody img.hf-flag')].every((img) => img.getAttribute('alt') === '')).toBe(
      true,
    )
    // The club without a country has an empty place of the same width, and no picture.
    expect(document.querySelectorAll('tbody span.hf-flag')).toHaveLength(1)
    // The country is read once, after the link, in words for a screen reader.
    expect(screen.getAllByRole('rowheader').map((header) => header.textContent)).toEqual([
      'Sparta, Nederland',
      'Venlo, Duitsland',
      'Zwolle',
    ])
  })

  it('has the same columns with the choice Eredivisie', () => {
    render(card('league'))

    expect(screen.getAllByRole('columnheader')).toHaveLength(7)
    expect(screen.getByRole('button', { name: 'punten' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'doelsaldo' })).toBeTruthy()
  })

  it('puts the club with the highest goal difference on top on the first click on doelsaldo, not the one with most goals', () => {
    render(card())
    fireEvent.click(screen.getByRole('button', { name: 'doelsaldo' }))

    expect(names()).toEqual(['Zwolle', 'Sparta', 'Venlo'])
    expect(screen.getByRole('columnheader', { name: 'doelsaldo' }).getAttribute('aria-sort')).toBe('descending')
    expect(screen.getByRole('status').textContent).toBe('Gesorteerd op Doelsaldo, van hoog naar laag')

    fireEvent.click(screen.getByRole('button', { name: 'doelsaldo' }))

    expect(names()).toEqual(['Venlo', 'Sparta', 'Zwolle'])
  })
})

/**
 * Eleven clubs of ten played matches: Club 00 won none, Club 10 won them all, so Club 10 is the
 * easiest and Club 00 the hardest, from 0,00 to 3,00 points per match in steps of 0,30. The
 * matches at home are the other way round, and the ones away have no club of ten matches.
 */
const ladder = (order: (index: number) => number) =>
  Array.from({ length: 11 }, (_, index) =>
    record(`Club ${String(index).padStart(2, '0')}`, order(index), 0, 10 - order(index), 0, 0),
  )
const venueRecords = {
  all: ladder((index) => index),
  away: ladder((index) => index).slice(0, 4),
  home: ladder((index) => 10 - index),
}

/** The line under a ranking card for Alle: eleven clubs meet the minimum, five have a place. */
const everyVenue = 'Sinds 2022/23, tegen clubs met minstens 5 gespeelde wedstrijden. Daaraan voldoen 11 tegenstanders.'

/** The names in the rows of a table, in order. */
const namesIn = (table: Element | null) => [...(table?.querySelectorAll('tbody th') ?? [])].map((th) => th.textContent)
const tables = () => [...document.querySelectorAll('table')]
const chooseVenue = (name: 'Alle' | 'Thuis' | 'Uit') => fireEvent.click(screen.getByRole('button', { name }))

describe.each([
  {
    caption: 'waartegen sc Heerenveen gemiddeld de meeste punten per wedstrijd haalt, van hoog naar laag',
    homeFirst: 'Club 00',
    id: 'het-makkelijkst',
    make: (props: { choice?: 'all' | 'league'; query?: string; records?: typeof venueRecords }) => (
      <RankingCard
        address="/tegenstanders"
        choice={props.choice ?? 'all'}
        competitions={['Eredivisie']}
        query={props.query ?? ''}
        records={props.records ?? venueRecords}
        since="2022/23"
      />
    ),
    places: ['Club 10', 'Club 09', 'Club 08', 'Club 07', 'Club 06'],
    points: ['3,00', '2,70', '2,40', '2,10', '1,80'],
    title: 'Het makkelijkst',
  },
  {
    caption: 'waartegen sc Heerenveen gemiddeld de minste punten per wedstrijd haalt, van laag naar hoog',
    homeFirst: 'Club 10',
    id: 'het-moeilijkst',
    make: (props: { choice?: 'all' | 'league'; query?: string; records?: typeof venueRecords }) => (
      <RankingCard
        address="/tegenstanders"
        choice={props.choice ?? 'all'}
        competitions={['Eredivisie']}
        low
        query={props.query ?? ''}
        records={props.records ?? venueRecords}
        since="2022/23"
      />
    ),
    places: ['Club 00', 'Club 01', 'Club 02', 'Club 03', 'Club 04'],
    points: ['0,00', '0,30', '0,60', '0,90', '1,20'],
    title: 'Het moeilijkst',
  },
])('$title', ({ caption, homeFirst, id, make, places, points, title }) => {
  it('has the title as its heading, with the anchor of the title, and says what the figure is', () => {
    render(make({}))

    const heading = screen.getByRole('heading', { level: 2, name: title })

    expect(heading.id).toBe(id)
    expect(screen.getByText('Gemiddeld aantal punten per wedstrijd')).toBeTruthy()
  })

  it('shows the first five places with two decimals and a comma, in one table without a button', () => {
    render(make({}))

    const first = tables()[0]
    const column = () =>
      [...(tables()[0]?.querySelectorAll('tbody td:nth-of-type(1)') ?? [])].map((cell) => cell.textContent)

    expect(tables()).toHaveLength(1)
    expect(namesIn(first ?? null)).toEqual(places)
    expect(column()).toEqual(['1', '2', '3', '4', '5'])
    expect([...(first?.querySelectorAll('td.hf-key') ?? [])].map((cell) => cell.textContent)).toEqual(points)
    expect(first?.querySelector('caption')?.textContent).toBe(`De eerste 5 clubs ${caption}`)
    // Eleven clubs count, and the last six are left out.
    expect(screen.queryByRole('button', { name: /meer|Herstel/ })).toBeNull()
    expect(document.querySelector('details, [aria-live]')).toBeNull()
  })

  it('says that it counts three for a win when a counted club goes back to a season with two', () => {
    const early = venueRecords.all.map((entry) => ({ ...entry, firstPlayedSeason: '1990/91' }))

    render(make({ records: { ...venueRecords, all: early } }))

    expect(document.body.textContent).toContain('Punten: 3 voor winst en 1 voor gelijk, ook tot en met 1994/95.')
    // The venue Thuis has clubs of later seasons only.
    chooseVenue('Thuis')
    expect(document.body.textContent).not.toContain('1994/95')
  })

  it('cannot be sorted, and has real column headers and a link named by the club', () => {
    render(make({}))

    expect(document.querySelector('[aria-sort]')).toBeNull()
    expect([...(tables()[0]?.querySelectorAll('thead th') ?? [])].map((header) => header.textContent)).toEqual([
      '#plaats',
      'Club',
      'punten per wedstrijd',
      'gespeeld',
    ])
    expect(screen.getByRole('link', { name: places[0] ?? '' }).getAttribute('href')).toBe(
      `/tegenstanders/${(places[0] ?? '').toLowerCase()}`,
    )
  })

  it('has the choice Alle, Thuis and Uit, with Alle pressed, in a group named after the card', () => {
    render(make({}))

    const group = screen.getByRole('group', { name: `${title}: waar we speelden` })

    expect(
      within(group)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['Alle', 'Thuis', 'Uit'])
    expect(screen.getByRole('button', { name: 'Alle' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: 'Thuis' }).getAttribute('aria-pressed')).toBe('false')
  })

  it('shows the matches at home for Thuis, and names the choice in the caption and the line under it', () => {
    render(make({}))
    chooseVenue('Thuis')

    expect(screen.getByRole('button', { name: 'Thuis' }).getAttribute('aria-pressed')).toBe('true')
    expect(namesIn(tables()[0] ?? null)[0]).toBe(homeFirst)
    expect(tables()[0]?.querySelector('caption')?.textContent).toBe(`De eerste 5 clubs ${caption}, thuis`)
    expect(
      screen.getByText(
        'Sinds 2022/23, tegen clubs met minstens 5 gespeelde thuiswedstrijden. Daaraan voldoen 11 tegenstanders.',
      ),
    ).toBeTruthy()

    chooseVenue('Alle')

    expect(namesIn(tables()[0] ?? null)).toEqual(places)
    expect(screen.getByText(everyVenue)).toBeTruthy()
  })

  it('has a line for a screen reader that is empty at first and says which choice was made', () => {
    render(make({}))

    const venueStatus = () => screen.getByRole('status')
    const status = venueStatus()

    expect(status.textContent).toBe('')

    chooseVenue('Thuis')

    expect(venueStatus()).toBe(status)
    expect(status.textContent).toBe('Thuis gekozen')
  })

  it('shows the clubs that count, though fewer than five, in the table', () => {
    render(make({}))
    chooseVenue('Uit')

    expect(namesIn(tables()[0] ?? null)).toHaveLength(4)
    expect(tables()[0]?.querySelector('caption')?.textContent).toBe(`De eerste 4 clubs ${caption}, uit`)
    expect(screen.getByText(/ gespeelde uitwedstrijden\. Daaraan voldoen 4 tegenstanders\.$/u)).toBeTruthy()
  })

  it('names one club in the singular', () => {
    render(make({ records: { ...venueRecords, all: venueRecords.all.slice(0, 1) } }))

    expect(tables()[0]?.querySelector('caption')?.textContent).toBe(`De club ${caption}`)
  })

  it('says one sentence, and shows no table, when no club counts', () => {
    render(make({ records: { ...venueRecords, all: [] } }))

    expect(screen.getByText('Nog geen club met minstens 5 gespeelde wedstrijden.')).toBeTruthy()
    expect(tables()).toEqual([])
    expect(screen.getByRole('heading', { level: 2, name: title })).toBeTruthy()
  })

  it('names the Eredivisie in the caption, and keeps the choice in every link', () => {
    render(make({ choice: 'league', query: '?competitie=eredivisie' }))

    expect(tables()[0]?.querySelector('caption')?.textContent).toBe(`De eerste 5 clubs ${caption}, in de Eredivisie`)
    expect(
      [...document.querySelectorAll('a')].every((link) =>
        link.getAttribute('href')?.includes('?competitie=eredivisie'),
      ),
    ).toBe(true)
    expect(screen.getByRole('link', { name: 'Naar alle tegenstanders' }).getAttribute('href')).toMatch(
      /\?competitie=eredivisie#alle-tegenstanders$/u,
    )
  })

  it('names the legend and what the card is based on', () => {
    render(make({}))

    expect(legendsOf(document.body.innerHTML)).toEqual(['punten per wedstrijd, gespeeld'])
    expect(screen.getByText(everyVenue)).toBeTruthy()
  })

  it('shows Alle and no buttons without JavaScript, since the buttons would do nothing', () => {
    const html = renderToString(make({}))

    expect(html).toContain(`id="${id}"`)
    expect(html).not.toContain('aria-pressed')
    expect(html).not.toContain('<button')
    expect(html).toContain(places[0])
    expect(html).not.toContain('Toon 5 meer')
    expect(html.match(/<tbody>.*?<\/tbody>/s)?.[0].match(/<tr/g)).toHaveLength(5)
  })
})

describe.each([
  { choice: 'all', minimum: 5 },
  { choice: 'league', minimum: 5 },
  { choice: 'playoffs', minimum: 2 },
  { choice: 'cup', minimum: 3 },
  { choice: 'europe', minimum: 2 },
] as const)('the ranking cards with the choice $choice', ({ choice, minimum }) => {
  const enough = record('Genoeg', minimum, 0, 0, 0, 0)
  const tooFew = record('Weinig', minimum - 1, 0, 0, 0, 0)
  const card = (low: boolean, records: PublicClubRecord[]) => (
    <RankingCard
      address="/tegenstanders"
      choice={choice}
      competitions={['Eredivisie']}
      low={low}
      query=""
      records={{ all: records, away: records, home: records }}
      since="2022/23"
    />
  )

  describe.each([
    ['Het makkelijkst', false],
    ['Het moeilijkst', true],
  ])('%s', (_title, low) => {
    it.each([
      ['Alle', 'gespeelde wedstrijden'],
      ['Thuis', 'gespeelde thuiswedstrijden'],
      ['Uit', 'gespeelde uitwedstrijden'],
    ] as const)(`counts a club from ${minimum} matches for %s, and says so under the table`, (venue, matches) => {
      render(card(low, [enough, tooFew]))
      chooseVenue(venue)

      expect(namesIn(tables()[0] ?? null)).toEqual(['Genoeg'])
      expect(
        screen.getByText(
          new RegExp(`tegen clubs met minstens ${minimum} ${matches}\\. Daaraan voldoet 1 tegenstander\\.$`, 'u'),
        ),
      ).toBeTruthy()
    })

    it.each([
      ['Alle', 'gespeelde wedstrijden'],
      ['Thuis', 'gespeelde thuiswedstrijden'],
      ['Uit', 'gespeelde uitwedstrijden'],
    ] as const)(`names ${minimum} for %s in the sentence when no club has that many`, (venue, matches) => {
      render(card(low, [tooFew]))
      chooseVenue(venue)

      expect(screen.getByText(`Nog geen club met minstens ${minimum} ${matches}.`)).toBeTruthy()
      expect(screen.queryByText(/Daaraan/u)).toBeNull()
      expect(tables()).toEqual([])
    })
  })
})

describe('LastWinCard', () => {
  const places = [
    { days: 2762, lastWin: '2019-04-21', name: 'FC Twente', slug: 'fc-twente' },
    { days: 985, lastWin: '2024-03-02', name: 'Ajax', slug: 'ajax' },
    { days: null, lastWin: null, name: 'Nooit FC', slug: 'nooit-fc' },
    { days: null, lastWin: null, name: 'Zonder Pagina', slug: null },
  ]
  const homePlaces = [
    { days: 400, lastWin: '2025-10-08', name: 'Ajax', slug: 'ajax' },
    { days: 100, lastWin: '2026-08-11', name: 'FC Twente', slug: 'fc-twente' },
    { days: null, lastWin: null, name: 'Nooit FC', slug: 'nooit-fc' },
  ]
  const awayPlaces = [
    { days: 50, lastWin: '2026-09-30', name: 'Nooit FC', slug: 'nooit-fc' },
    ...homePlaces.slice(0, 2),
  ]
  const choices = { all: places, away: awayPlaces, home: homePlaces }

  it('shows the clubs in the order given, with the days and the links keeping the choice', () => {
    const { container } = render(
      <LastWinCard address="/tegenstanders" places={choices} query="?competitie=eredivisie" />,
    )

    expect(screen.getByRole('heading', { level: 2, name: 'Laatste zege' })).toBeTruthy()
    expect(screen.getByText('Alleen wedstrijden in de Eredivisie tellen, thuis en uit samen.')).toBeTruthy()
    expect(
      screen.getByRole('table', {
        name: 'De clubs in de Eredivisie, van de langste tijd sinds onze laatste zege tegen hen tot de kortste, thuis en uit samen',
      }),
    ).toBeTruthy()
    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual(['Club', 'Dagen geleden'])
    expect(names()).toEqual(['FC Twente', 'Ajax', 'Nooit FC', 'Zonder Pagina'])
    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/tegenstanders/fc-twente?competitie=eredivisie',
      '/tegenstanders/ajax?competitie=eredivisie',
      '/tegenstanders/nooit-fc?competitie=eredivisie',
    ])
    // A club without a page is a row header that is no link.
    expect(screen.getByRole('rowheader', { name: 'Zonder Pagina' }).querySelector('a')).toBeNull()
    // The date of the last win is not on the card.
    expect(container.querySelector('time')).toBeNull()
    expect(screen.queryByText('21 april 2019')).toBeNull()
    // The days are aligned to the end, with the bar after them, in the same cell.
    const cell = screen.getByText('2.762', { exact: false }).closest('td')

    expect(cell?.className).toBe('hf-numeric')
    expect(cell?.textContent).toBe('2.762')
    expect(cell?.lastElementChild?.className).toBe('hf-bar hf-chart-tone-plain')
    expect(screen.getByRole('columnheader', { name: 'Dagen geleden' }).className).toBe('hf-numeric')
    expect(screen.getAllByText('Nog nooit gewonnen')).toHaveLength(2)
    // The bar is as long as the days are of the longest wait, and a club never beaten has none.
    const bars = [...container.querySelectorAll('.hf-bar')]

    expect(bars.map((bar) => bar.getAttribute('aria-hidden'))).toEqual(['true', 'true'])
    expect(bars.map((bar) => (bar as HTMLElement).style.getPropertyValue('--hf-bar-share'))).toEqual(['100', '35.66'])
  })

  it('has the choice Alle, Thuis and Uit, with Alle pressed, in a group with a name', () => {
    render(<LastWinCard address="/tegenstanders" places={choices} query="" />)

    const group = screen.getByRole('group', { name: 'Laatste zege: waar we wonnen' })

    expect(
      within(group)
        .getAllByRole('button')
        .map((button) => [button.textContent, button.getAttribute('aria-pressed')]),
    ).toEqual([
      ['Alle', 'true'],
      ['Thuis', 'false'],
      ['Uit', 'false'],
    ])
  })

  it('shows the clubs, the line, the caption and the bars of the choice, and goes back to Alle', () => {
    const { container } = render(<LastWinCard address="/tegenstanders" places={choices} query="" />)
    const shares = () =>
      [...container.querySelectorAll('.hf-bar')].map((bar) =>
        (bar as HTMLElement).style.getPropertyValue('--hf-bar-share'),
      )

    chooseVenue('Thuis')

    expect(names()).toEqual(['Ajax', 'FC Twente', 'Nooit FC'])
    expect(screen.getByText('Alleen wedstrijden in de Eredivisie tellen, alleen de thuiswedstrijden.')).toBeTruthy()
    expect(screen.getByRole('table').querySelector('caption')?.textContent).toMatch(/, alleen de thuiswedstrijden$/)
    expect(screen.getByRole('button', { name: 'Thuis' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getAllByText('Nog nooit gewonnen')).toHaveLength(1)
    // The bars are of the longest wait of this choice, and the club never beaten has none.
    expect(shares()).toEqual(['100', '25'])

    chooseVenue('Uit')

    expect(names()).toEqual(['Nooit FC', 'Ajax', 'FC Twente'])
    expect(screen.getByText('Alleen wedstrijden in de Eredivisie tellen, alleen de uitwedstrijden.')).toBeTruthy()
    expect(screen.queryByText('Nog nooit gewonnen')).toBeNull()

    chooseVenue('Alle')

    expect(names()).toEqual(['FC Twente', 'Ajax', 'Nooit FC', 'Zonder Pagina'])
  })

  it('shows Alle and no buttons without JavaScript', () => {
    const html = renderToString(<LastWinCard address="/tegenstanders" places={choices} query="" />)

    expect(html).not.toContain('<button')
    expect(html).toContain('thuis en uit samen')
    expect(html).not.toContain('alleen de thuiswedstrijden')
  })

  it('is not there without places', () => {
    const { container } = render(<LastWinCard address="/tegenstanders" places={undefined} query="" />)

    expect(container.textContent).toBe('')
  })
})

describe('ClubMeetingsCard', () => {
  const meetings = testclub.matches.filter(
    (match): match is Meeting => match.goalsFor !== null && match.goalsAgainst !== null,
  )

  it('makes the line of a match with a page the link to it, and leaves the other lines plain', () => {
    const [first] = meetings
    const pages = new Map([
      [matchPageKey(first!), { href: '/wedstrijden/2026-27/een-dag-testclub', live: false, preview: false }],
    ])
    const { container } = render(
      <ClubMeetingsCard meetings={meetings} now={new Date('2026-11-16T12:00:00Z')} pages={pages} upcoming={[]} />,
    )
    const links = [...container.querySelectorAll('a.hf-match-link')]

    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/wedstrijden/2026-27/een-dag-testclub'])
    expect(links[0]?.textContent).toMatch(/, wedstrijd, \d{1,2} [a-z]+ \d{4}$/)
    expect(container.textContent).not.toContain('Het verslag')
  })

  it('has no link for a line when the pages could not be read', () => {
    const { container } = render(
      <ClubMeetingsCard meetings={meetings} now={new Date('2026-11-16T12:00:00Z')} upcoming={[]} />,
    )

    expect(container.querySelector('a.hf-match-link')).toBeNull()
  })

  describe('the choice Alle, Thuis or Uit', () => {
    const now = new Date('2026-11-16T12:00:00Z')
    const planned = (round: string, matchDate: string) => ({
      ...meetings[0]!,
      goalsAgainst: null,
      goalsFor: null,
      id: round.length + 1000,
      matchDate,
      round,
      status: 'scheduled' as const,
    })
    const hrefs = { all: '/x', away: '/x?waar=uit', home: '/x?waar=thuis' }

    it('has the three choices as links, with the chosen one marked, when it is given addresses', () => {
      render(<ClubMeetingsCard meetings={meetings} now={now} upcoming={[]} venue="home" venueHrefs={hrefs} />)

      const group = screen.getByRole('group', { name: 'Waar we speelden' })
      const links = within(group).getAllByRole('link')

      expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
        ['Alle', '/x'],
        ['Thuis', '/x?waar=thuis'],
        ['Uit', '/x?waar=uit'],
      ])
      expect(links[1]?.getAttribute('aria-current')).toBe('page')
      expect(screen.getByText('Alleen de thuiswedstrijden')).toBeTruthy()
    })

    it('says which choice the list shows for Uit, and says nothing extra for Alle', () => {
      const { rerender } = render(
        <ClubMeetingsCard meetings={meetings} now={now} upcoming={[]} venue="away" venueHrefs={hrefs} />,
      )

      expect(screen.getByText('Alleen de uitwedstrijden')).toBeTruthy()

      rerender(<ClubMeetingsCard meetings={meetings} now={now} upcoming={[]} venue="all" venueHrefs={hrefs} />)

      expect(screen.queryByText(/^Alleen de/u)).toBeNull()
    })

    it('has no choice without addresses', () => {
      render(<ClubMeetingsCard meetings={meetings} now={now} upcoming={[]} />)

      expect(screen.queryByRole('group', { name: 'Waar we speelden' })).toBeNull()
    })

    it('puts the matches to come with the one furthest away first, above the played matches', () => {
      const { container } = render(
        <ClubMeetingsCard
          meetings={meetings}
          now={now}
          upcoming={[planned('Eerstvolgende', '2026-11-20'), planned('Ver weg', '2027-03-01')]}
        />,
      )
      const text = container.textContent ?? ''

      expect(text.indexOf('Ver weg')).toBeGreaterThan(-1)
      expect(text.indexOf('Ver weg')).toBeLessThan(text.indexOf('Eerstvolgende'))
    })
  })
})

describe('ClubScoreCountsCard', () => {
  const meetings = testclub.matches.filter(
    (match): match is Meeting => match.goalsFor !== null && match.goalsAgainst !== null,
  )

  it('names each table with the count, and heads it with the outcome and keer', () => {
    render(<ClubScoreCountsCard meetings={meetings} name="Testclub" slug="testclub" />)

    const table = screen.getByRole('table', { name: 'Winst, 3 keer' })

    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual(['Winst', 'keer'])
    // Only the outcome shows: the counts say what they are (#2721).
    expect(within(table).getByText('keer').classList.contains('hf-visually-hidden')).toBe(true)
    expect(screen.getByRole('table', { name: 'Gelijk, 1 keer' })).toBeTruthy()
    expect(screen.getByRole('table', { name: 'Verlies, 1 keer' })).toBeTruthy()
  })

  it('names the table of competitions and gives it the matches of each competition', () => {
    render(<ClubScoreCountsCard meetings={meetings} name="Testclub" slug="testclub" />)

    const table = screen.getByRole('table', { name: /^De competities van deze wedstrijden/ })

    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual(['Competitie', 'gespeeld'])
    expect(
      within(table)
        .getAllByRole('row')
        .map((row) => row.textContent),
    ).toEqual(['Competitiegespeeld', 'Eredivisie4', 'KNVB Beker1'])
  })

  it('is nothing without a match', () => {
    const { container } = render(<ClubScoreCountsCard meetings={[]} name="Testclub" slug="testclub" />)

    expect(container.innerHTML).toBe('')
  })
})

describe('ClubTopScorersCard', () => {
  // The five matches of Testclub: a cup tie without a goal of ours, and in the Eredivisie one
  // 3–0 with the scorers Vroeg (a penalty), Midden and Laat, and three whose scorers we lack.
  const { matches } = testclub
  const card = (choice: 'all' | 'league', list = matches) => (
    <ClubTopScorersCard choice={choice} matches={list} name="Testclub" slug="testclub" />
  )

  it('has the heading with the name of the club, a table with a caption for a screen reader, and the line', () => {
    render(card('league'))

    expect(screen.getByRole('heading', { level: 2, name: 'Doelpuntenmakers tegen Testclub' })).toBeTruthy()
    expect(screen.getByText('3 spelers hebben gescoord')).toBeTruthy()
    expect(
      screen.getByRole('table', {
        name: 'Doelpuntenmakers van sc Heerenveen tegen Testclub, in de Eredivisie',
      }),
    ).toBeTruthy()
    expect(screen.getAllByRole('columnheader').every((header) => header.getAttribute('scope') === 'col')).toBe(true)
    expect(screen.getAllByRole('rowheader').map((header) => header.textContent)).toEqual(['Laat, Midden, Vroeg'])
  })

  it('says how many matches have scorers only because three of the four matches of the Eredivisie lack their scorers', () => {
    render(card('league'))

    expect(screen.getByText('Van 3 van de 4 wedstrijden kennen we de doelpuntenmakers niet.')).toBeTruthy()
  })

  it('follows the choice: with all the matches the cup tie counts, and the caption names the cup', () => {
    render(card('all'))

    expect(
      screen.getByRole('table', {
        name: 'Doelpuntenmakers van sc Heerenveen tegen Testclub, in de Eredivisie en de KNVB Beker',
      }),
    ).toBeTruthy()
    expect(screen.getByText('Van 3 van de 5 wedstrijden kennen we de doelpuntenmakers niet.')).toBeTruthy()
    // The goal of the opponent in the cup tie is nobody's goal of ours: three share one row.
    expect(screen.getAllByRole('rowheader').map((header) => header.textContent)).toEqual(['Laat, Midden, Vroeg'])
  })

  it('says nothing about the scorers when every match has them', () => {
    const complete = matches.filter((match) => match.goals.length > 0 || match.goalsFor === 0)

    render(card('all', complete))

    expect(screen.queryByText(/kennen we/u)).toBeNull()
  })

  it('counts a penalty, and counts neither an own goal of an opponent nor a goal of the opponent', () => {
    const own = { ...matches[1]!.goals[0]!, ours: true, ownGoal: true, penalty: false, player: 'Eigen' }
    const theirs = { ...matches[1]!.goals[0]!, ours: false, penalty: false, player: 'Tegen' }
    const mixed: PublicClubMatch[] = [
      { ...matches[1]!, goals: [...matches[1]!.goals, own, theirs] },
      ...matches.slice(2),
    ]

    render(card('league', mixed))

    expect(screen.getAllByRole('rowheader').map((header) => header.textContent)).toEqual(['Laat, Midden, Vroeg'])
  })

  it('cuts the list to the top five, and the line says so', () => {
    // Six players with six, five, four, three, two and one goals: the sixth is left out.
    const goals = ['A', 'B', 'C', 'D', 'E', 'F'].flatMap((player, index) =>
      Array.from({ length: 6 - index }, (_, minute) => ({
        ...matches[1]!.goals[0]!,
        minute: minute + 1,
        penalty: false,
        player,
      })),
    )
    const many: PublicClubMatch[] = [{ ...matches[1]!, goals }, ...matches.slice(2)]

    render(card('league', many))

    expect(screen.getByText('De top 5 van 6 spelers die scoorden')).toBeTruthy()
    expect(screen.getAllByRole('rowheader').map((header) => header.textContent)).toEqual(['A', 'B', 'C', 'D', 'E'])
    expect(
      screen.getByRole('table', {
        name: 'De top 5 van de doelpuntenmakers van sc Heerenveen tegen Testclub, in de Eredivisie',
      }),
    ).toBeTruthy()
  })

  describe('the link to the page with every scorer', () => {
    // Six players with six, five, four, three, two and one goals, in the Eredivisie 3–0 match.
    const manyOf = (players: string[]): PublicClubMatch[] => [
      {
        ...matches[1]!,
        goals: players.flatMap((player, index) =>
          Array.from({ length: players.length - index }, (_, minute) => ({
            ...matches[1]!.goals[0]!,
            minute: minute + 1,
            penalty: false,
            player,
          })),
        ),
      },
      ...matches.slice(2),
    ]

    it('is the last line when the top 5 leaves players out, says how many there are, and keeps the choice', () => {
      render(card('league', manyOf(['A', 'B', 'C', 'D', 'E', 'F'])))

      const link = screen.getByRole('link', { name: 'Alle 6 spelers die tegen Testclub scoorden' })

      expect(link.getAttribute('href')).toBe('/tegenstanders/testclub/doelpuntenmakers?competitie=eredivisie')
      expect(link.closest('section')?.lastElementChild?.contains(link)).toBe(true)
    })

    it('has no choice in the address for all competitions', () => {
      render(card('all', manyOf(['A', 'B', 'C', 'D', 'E', 'F'])))

      expect(screen.getByRole('link', { name: /^Alle 6 spelers/u }).getAttribute('href')).toBe(
        '/tegenstanders/testclub/doelpuntenmakers',
      )
    })

    it('counts the players of the choice, as the line "De top 5 van" does', () => {
      render(card('league', manyOf(['A', 'B', 'C', 'D', 'E', 'F', 'G'])))

      expect(screen.getByText('De top 5 van 7 spelers die scoorden')).toBeTruthy()
      expect(screen.getByRole('link', { name: 'Alle 7 spelers die tegen Testclub scoorden' })).toBeTruthy()
    })

    it('is not on the image to share', () => {
      const { container } = render(card('league', manyOf(['A', 'B', 'C', 'D', 'E', 'F'])))

      expect(container.querySelector('[data-hf-card-share-skip] a')).toBeTruthy()
    })

    it('is not there when the top 5 shows everybody, nor without a scorer', () => {
      const { unmount } = render(card('league', manyOf(['A', 'B', 'C', 'D', 'E'])))

      expect(screen.queryByRole('link')).toBeNull()
      unmount()
      render(
        card(
          'league',
          matches.map((match) => ({ ...match, goals: [] })),
        ),
      )
      expect(screen.queryByRole('link')).toBeNull()
    })

    it('stays, with a sentence, when the first place is too large to name (#2611)', () => {
      // Six players with one goal each share the first place.
      const sharing = manyOf(['A']).map((match, index) =>
        index === 0
          ? { ...match, goals: ['A', 'B', 'C', 'D', 'E', 'F'].map((player) => ({ ...match.goals[0]!, player })) }
          : match,
      )

      render(card('league', sharing))

      expect(screen.getByText('6 spelers met één doelpunt')).toBeTruthy()
      expect(screen.queryByRole('table')).toBeNull()
      expect(screen.getByRole('link', { name: 'Alle 6 spelers die tegen Testclub scoorden' })).toBeTruthy()
    })
  })

  it('has the sentence in place of the table when the chosen matches have no scorers', () => {
    const silent = matches.map((match) => ({ ...match, goals: [] }))

    render(card('league', silent))

    expect(screen.getByText('We hebben geen doelpuntenmakers van deze wedstrijden.')).toBeTruthy()
    expect(screen.queryByRole('table')).toBeNull()
  })
})

describe('ClubPlacesCard', () => {
  const places = [
    { competition: 'Eredivisie' as const, ours: 8, season: '2025/26', theirs: 16 },
    { competition: 'Eredivisie' as const, ours: 4, season: '2022/23', theirs: 11 },
  ]

  it('says the places don’t follow the choice of competition, when one is not in the Eredivisie', () => {
    render(
      <ClubPlacesCard
        current="2026/27"
        name="Testclub"
        places={[...places, { competition: 'Eerste divisie', ours: 2, season: '1992/93', theirs: 5 }]}
        seasons={['2025/26', '2022/23', '1992/93', '1991/92']}
      />,
    )

    expect(document.body.textContent).toContain(
      'Alleen de competitie, ook bij een andere keuze. De plekken zijn die in de Eredivisie, tenzij de voetnoot iets anders zegt.',
    )
    expect(document.body.textContent).not.toContain('wedstrijden en de Eredivisie')
  })

  it('sorts the seasons as dates: the oldest first, and says so', () => {
    render(
      <ClubPlacesCard
        current="2026/27"
        name="Testclub"
        places={places}
        seasons={['2025/26', '2022/23', '1992/93', '1991/92']}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Seizoen' }))

    expect(names()).toEqual(['Eindstand van 2022/23', 'Eindstand van 2025/26'])
    expect(screen.getByRole('status').textContent).toBe('Gesorteerd op Seizoen, van oud naar nieuw')
  })

  it('names the club in the heading and the caption, and says it counts the Eredivisie alone', () => {
    render(
      <ClubPlacesCard
        current="2026/27"
        name="Testclub"
        places={places}
        seasons={['2025/26', '2022/23', '1992/93', '1991/92']}
      />,
    )

    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('De plek van Testclub en de onze')
    expect(
      screen.getByRole('table', {
        name: 'De plek in de competitie waarin Testclub en sc Heerenveen eindigden, per seizoen',
      }),
    ).toBeTruthy()
    expect(screen.getByText('Alleen de Eredivisie')).toBeTruthy()
  })

  it('gives the places of a season outside the Eredivisie a footnote with the league', () => {
    render(
      <ClubPlacesCard
        current="2026/27"
        name="Testclub"
        places={[{ competition: 'Eerste divisie', ours: 3, season: '1991/92', theirs: 9 }]}
        seasons={['2025/26', '2022/23', '1992/93', '1991/92']}
      />,
    )

    // A screen reader hears the footnote at each place, and no asterisk.
    expect(screen.getByRole('cell', { name: /^3 ?, Eerste divisie$/u })).toBeTruthy()
    expect(screen.getByRole('cell', { name: /^9 ?, Eerste divisie$/u })).toBeTruthy()
    expect(document.querySelector('.hf-table-footnote')?.textContent).toBe('* Eerste divisie')
    expect(screen.getByText(/tenzij de voetnoot iets anders zegt/u)).toBeTruthy()
    expect(screen.queryByText('Alleen de Eredivisie')).toBeNull()
  })

  it('leaves a season without matches of ours as text', () => {
    render(<ClubPlacesCard current="2026/27" name="Testclub" places={places} seasons={['2025/26']} />)

    expect(
      within(screen.getByRole('table'))
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Eindstand van 2025/26'])
    expect(names()).toEqual(['Eindstand van 2025/26', '2022/23'])
  })

  it('has a row for each season with the seasons as row headers, in the order given', () => {
    render(
      <ClubPlacesCard
        current="2026/27"
        name="Testclub"
        places={places}
        seasons={['2025/26', '2022/23', '1992/93', '1991/92']}
      />,
    )

    const table = screen.getByRole('table')

    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual(['Seizoen', 'Onze plek', 'Hun plek'])
    expect(
      within(table)
        .getAllByRole('rowheader')
        .map((header) => header.textContent),
    ).toEqual(['Eindstand van 2025/26', 'Eindstand van 2022/23'])
    expect(
      within(table)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(['/wedstrijden/2025-26#eindstand', '/wedstrijden/2022-23#eindstand'])
    expect(
      within(table)
        .getAllByRole('row')
        .slice(1)
        .map((row) =>
          within(row)
            .getAllByRole('cell')
            .map((cell) => cell.textContent),
        ),
    ).toEqual([
      ['8', '16'],
      ['4', '11'],
    ])
  })

  it('is nothing without a season in which both were in the table', () => {
    const { container } = render(
      <ClubPlacesCard
        current="2026/27"
        name="Testclub"
        places={[]}
        seasons={['2025/26', '2022/23', '1992/93', '1991/92']}
      />,
    )

    expect(container.innerHTML).toBe('')
  })
})

describe('ClubNewsCard', () => {
  it('ends with a link to the news search on the name of the club', () => {
    render(
      <ClubNewsCard
        headlines={[
          {
            paywalled: false,
            publishedAt: new Date('2026-10-20T10:00:00Z'),
            sourceName: 'Proefkrant',
            title: 'Een kop',
            url: 'https://example.test/kop',
          },
        ]}
        name="FC Test & Proef"
        now={new Date('2026-10-23T10:00:00Z')}
      />,
    )

    const links = screen.getAllByRole('link')

    expect(links.at(-1)?.textContent).toBe('Meer nieuws over FC Test & Proef')
    expect(links.at(-1)?.getAttribute('href')).toBe('/nieuws/zoeken?q=FC%20Test%20%26%20Proef')
  })
})
