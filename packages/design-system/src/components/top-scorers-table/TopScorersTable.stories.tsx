import { expect, userEvent } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { brokenWords } from '../data-table/linesOfWords'
import { Heading } from '../heading/Heading'
import { type TableColumn, tableColumns } from '../table-columns'
import { TopScorersTable, type TopScorersTableRow } from './TopScorersTable'

const meta = preview.meta({
  argTypes: {
    caption: { description: 'De tekst van het bijschrift, dat alleen een schermlezer krijgt.' },
    figure: { description: 'De kolom die de lijst telt, uit `tableColumns`: doelpunten, assists of minuten.' },
    rows: {
      description:
        'De plaatsen van boven naar beneden, met de doelpunten en een of meer spelers. Een rij met één speler die `matches` heeft, opent met een pijl aan het einde.',
    },
    scaleTo: {
      description:
        'De doelpunten die een hele balk vullen. Een tabel met alleen een later deel van de lijst geeft hier de doelpunten van de topscorer van de hele lijst.',
    },
    secondFigure: {
      description:
        'Een tweede kolom met cijfers na de eerste, uit `tableColumns`, zoals rood naast geel. Elke rij geeft dan haar `second`. De volgorde telt beide samen, dus de tabel heeft geen balk en geen vette kolom.',
    },
    showGoalsPerMatch: {
      description: 'Voegt de kolom doelpunten per wedstrijd toe. Elke speler krijgt dan een eigen rij.',
    },
    showYears: {
      description: 'Voegt de kolom Jaren toe, met de jaren bij de club. Elke speler krijgt dan een eigen rij.',
    },
  },
  component: TopScorersTable,
  parameters: {
    docs: {
      description: {
        component: [
          'De doelpuntenmakers van sc Heerenveen in het seizoen, als echte `table`: iedereen die scoorde, van veel naar weinig doelpunten, met de plaats, de speler en een balk bij de doelpunten.',
          'Spelers met evenveel doelpunten hebben dezelfde plaats; een korte lijst voegt ze samen in één rij, een lange lijst houdt een rij per speler. Met `figure` telt de lijst iets anders, zoals de assists of de minuten.',
          'Met `secondFigure` krijgt de tabel een tweede kolom met cijfers, zoals de gele en de rode kaarten. De plaats volgt dan beide samen, dus er is geen balk en geen vette kolom.',
          'Een speler die alleen op zijn plaats staat, kan een rij hebben die opent: met `matches` krijgt de rij een pijl aan het einde, en onder de rij staan dan de wedstrijden waarin hij scoorde, als korte regels met een link, met de minuten. Een strafschop heeft "str.", met een legenda. Zonder script is er geen pijl en blijft de tabel zoals hij was.',
          'Gaat een lijst over meer seizoenen, dan zegt de dag niet om welk toernooi het ging. Een wedstrijd kan daarom haar `competition` krijgen: die staat bij de dag, en samen staan ze boven de wedstrijd. Met `matchesCaption` krijgt de tabel onder de rij een eigen naam voor een schermlezer, zoals voor de zeges die een speler besliste.',
          'De balk is versiering die een schermlezer overslaat, en op een te smalle plek verdwijnt hij. Zonder doelpunten geeft de pagina geen tabel maar een zin in de kaart.',
          'Hij is gebouwd uit `PlaceCell`, `PlayerName` en `Bar`, met de kolommen uit `tableColumns`, in een `Card` onder een kop van niveau 2.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/TopScorersTable',
})

// A made-up list: a top scorer with eight goals (so one goal is 12.5% of the bar), two players
// with four goals who share the second place, and two more.
const rows: TopScorersTableRow[] = [
  { goals: 8, players: [{ givenName: 'Wouter', id: 1, surname: 'Proefman' }], position: 1 },
  { goals: 4, players: [{ givenName: 'Gerrit', id: 2, surname: 'Nepper' }], position: 2 },
  { goals: 4, players: [{ givenName: 'Joris', id: 3, surname: 'Testvoort' }], position: 2 },
  { goals: 2, players: [{ givenName: 'Rick', id: 4, surname: 'Demo' }], position: 4 },
  { goals: 1, players: [{ givenName: 'Pieter', id: 5, surname: 'Voorbeeld' }], position: 5 },
]

// A long list, like a season with many scorers: one player with seven goals, then levels down
// to the players with one goal, who share the last place.
const longRows: TopScorersTableRow[] = [
  { goals: 7, players: [{ givenName: 'Wouter', id: 6, surname: 'Proefman' }], position: 1 },
  { goals: 5, players: [{ givenName: 'Gerrit', id: 7, surname: 'Nepper' }], position: 2 },
  { goals: 4, players: [{ givenName: 'Rick', id: 8, surname: 'Demo' }], position: 3 },
  { goals: 4, players: [{ givenName: 'Joris', id: 9, surname: 'Testvoort' }], position: 3 },
  { goals: 3, players: [{ givenName: 'Pieter', id: 10, surname: 'Voorbeeld' }], position: 5 },
  { goals: 3, players: [{ givenName: 'Jan', id: 11, surname: 'Van der Voorbeeldstraat-Proefmans' }], position: 5 },
  { goals: 2, players: [{ givenName: 'Teun', id: 12, surname: 'Dummy' }], position: 7 },
  { goals: 2, players: [{ givenName: 'Sander', id: 13, surname: 'Monster' }], position: 7 },
  { goals: 2, players: [{ givenName: 'Lennart', id: 14, surname: 'Probeer' }], position: 7 },
  { goals: 1, players: [{ id: 15, surname: 'Kopie' }], position: 10 },
  { goals: 1, players: [{ id: 16, surname: 'Modelman' }], position: 10 },
  { goals: 1, players: [{ id: 17, surname: 'Oefenaar' }], position: 10 },
  { goals: 1, players: [{ givenName: 'Marijn', id: 18, surname: 'Sjabloon' }], position: 10 },
  { goals: 1, players: [{ givenName: 'Niels', id: 19, surname: 'Steekproef' }], position: 10 },
  { goals: 1, players: [{ id: 20, surname: 'Teststraat' }], position: 10 },
  { goals: 1, players: [{ id: 21, surname: 'Voorproef' }], position: 10 },
  { goals: 1, players: [{ id: 22, surname: 'Voorstudie' }], position: 10 },
  { goals: 1, players: [{ id: 23, surname: 'Werkstuk' }], position: 10 },
  { goals: 1, players: [{ id: 24, surname: 'Zetproef' }], position: 10 },
  { goals: 1, players: [{ id: 25, surname: 'Zonnetje' }], position: 10 },
]

// Long names: the surname with a prefix, and a row that players share. They wrap at a space or
// a hyphen in a narrow place, and only a word that is wider than the place breaks anywhere.
const longNameRows: TopScorersTableRow[] = [
  {
    goals: 4,
    players: [{ givenName: 'Jan Willem', id: 1, surname: 'Van der Voorbeeldstraat-Proefmans' }],
    position: 1,
  },
  {
    goals: 2,
    players: [
      { givenName: 'Johannes Christiaan', id: 2, surname: 'De Wit van Testvoort' },
      { givenName: 'Gerrit', id: 3, surname: 'Nepper' },
    ],
    position: 2,
  },
]

// Everybody scored once: the same goals, so the same bars and the same place.
const equalRows: TopScorersTableRow[] = rows.map((row) => ({ ...row, goals: 1, position: 1 }))

// The short form of a list: players with the same goals share a row, so there is one row for
// each place. The goals are those of each player in the row.
const sharedRows: TopScorersTableRow[] = [
  { goals: 8, players: [{ givenName: 'Wouter', id: 1, surname: 'Proefman' }], position: 1 },
  {
    goals: 4,
    players: [
      { givenName: 'Gerrit', id: 2, surname: 'Nepper' },
      { givenName: 'Joris', id: 3, surname: 'Testvoort' },
    ],
    position: 2,
  },
  { goals: 2, players: [{ givenName: 'Rick', id: 4, surname: 'Demo' }], position: 4 },
  {
    goals: 1,
    players: [
      { givenName: 'Pieter', id: 5, surname: 'Voorbeeld' },
      { givenName: 'Jan', id: 6, surname: 'Van der Meer' },
      { id: 7, surname: 'Kopie' },
      { givenName: 'Marijn', id: 8, surname: 'Sjabloon' },
      { id: 9, surname: 'Teststraat' },
      { givenName: 'Niels', id: 10, surname: 'Steekproef' },
    ],
    position: 5,
  },
]

// The same players with their goals per match, one row each: the places stay shared.
const perMatchRows: TopScorersTableRow[] = [
  { goals: 8, players: [{ givenName: 'Wouter', goalsPerMatch: '0,32', id: 1, surname: 'Proefman' }], position: 1 },
  { goals: 4, players: [{ givenName: 'Gerrit', goalsPerMatch: '0,17', id: 2, surname: 'Nepper' }], position: 2 },
  { goals: 4, players: [{ givenName: 'Joris', goalsPerMatch: '0,50', id: 3, surname: 'Testvoort' }], position: 2 },
  { goals: 2, players: [{ givenName: 'Rick', goalsPerMatch: '0,09', id: 4, surname: 'Demo' }], position: 4 },
  { goals: 1, players: [{ givenName: 'Pieter', goalsPerMatch: '1,00', id: 5, surname: 'Voorbeeld' }], position: 5 },
]

// The same players with the years they were with the club, one row each.
const yearsRows: TopScorersTableRow[] = [
  { goals: 8, players: [{ givenName: 'Wouter', id: 1, surname: 'Proefman', years: '2012–2014' }], position: 1 },
  { goals: 4, players: [{ givenName: 'Gerrit', id: 2, surname: 'Nepper', years: '2002–2012' }], position: 2 },
  { goals: 4, players: [{ givenName: 'Joris', id: 3, surname: 'Testvoort', years: '1995–2002' }], position: 2 },
  { goals: 2, players: [{ givenName: 'Rick', id: 4, surname: 'Demo', years: '2010–2012' }], position: 4 },
  { goals: 1, players: [{ givenName: 'Pieter', id: 5, surname: 'Voorbeeld', years: '2014–2022' }], position: 5 },
]

// The years under long surnames, as on a phone.
const yearsLongRows: TopScorersTableRow[] = [
  {
    goals: 113,
    players: [{ givenName: 'Wouter', id: 1, surname: 'Voorbeeldingason', years: '2012–2014' }],
    position: 1,
  },
  { goals: 87, players: [{ givenName: 'Gerrit', id: 2, surname: 'Proefmansdottir', years: '1998–2005' }], position: 2 },
  { goals: 9, players: [{ id: 3, surname: 'Testvoort', years: '1995–2002' }], position: 3 },
]

const caption = 'Doelpuntenmakers van sc Heerenveen in het seizoen 2026/27, in de Eredivisie en de KNVB Beker'

// The minutes of the same players: one row each, and the figure is the minutes.
const minutesRows: TopScorersTableRow[] = [
  { goals: 1980, players: [{ givenName: 'Wouter', id: 1, surname: 'Proefman' }], position: 1 },
  { goals: 1710, players: [{ givenName: 'Gerrit', id: 2, surname: 'Nepper' }], position: 2 },
  { goals: 1710, players: [{ givenName: 'Joris', id: 3, surname: 'Testvoort' }], position: 2 },
  { goals: 905, players: [{ givenName: 'Rick', id: 4, surname: 'Demo' }], position: 4 },
  { goals: 90, players: [{ givenName: 'Pieter', id: 5, surname: 'Voorbeeld' }], position: 5 },
]

// The cards of the same players: the yellow and the red, and the places by both together. Two
// players share the second place with another split, so each has a row; two with the same
// split share one.
const cardRows: TopScorersTableRow[] = [
  { goals: 4, players: [{ givenName: 'Wouter', id: 1, surname: 'Proefman' }], position: 1, second: 1 },
  { goals: 3, players: [{ givenName: 'Gerrit', id: 2, surname: 'Nepper' }], position: 2, second: 0 },
  { goals: 2, players: [{ givenName: 'Joris', id: 3, surname: 'Testvoort' }], position: 2, second: 1 },
  {
    goals: 2,
    players: [
      { givenName: 'Rick', id: 4, surname: 'Demo' },
      { givenName: 'Pieter', id: 5, surname: 'Voorbeeld' },
    ],
    position: 4,
    second: 0,
  },
]

const render =
  (
    maxInlineSize: string,
    tableRows: TopScorersTableRow[],
    showGoalsPerMatch = false,
    figure: TableColumn = tableColumns.goals,
  ) =>
  () => (
    <div style={{ maxInlineSize }}>
      <Card aria-labelledby="doelpuntenmakers-kop">
        <Heading id="doelpuntenmakers-kop" level={2}>
          Doelpuntenmakers
        </Heading>
        <TopScorersTable caption={caption} figure={figure} rows={tableRows} showGoalsPerMatch={showGoalsPerMatch} />
      </Card>
    </div>
  )

export const Default = meta.story({
  args: { caption, rows, showGoalsPerMatch: false },
  name: 'Doelpuntenmakers met balken',
  render: (args) => (
    <div style={{ maxInlineSize: '32rem' }}>
      <Card aria-labelledby="doelpuntenmakers-kop">
        <Heading id="doelpuntenmakers-kop" level={2}>
          Doelpuntenmakers
        </Heading>
        <TopScorersTable {...args} />
      </Card>
    </div>
  ),
})

export const Minutes = meta.story({
  name: 'Een lijst van de minuten, met het pictogram van de minuten',
  render: render('32rem', minutesRows, false, tableColumns.minutes),
})

export const Cards = meta.story({
  name: 'Twee cijferkolommen: de gele en de rode kaarten',
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole('columnheader', { name: 'geel' })).toBeVisible()
    await expect(canvas.getByRole('columnheader', { name: 'rood' })).toBeVisible()
    // The places follow both columns together, so no bar says that one of them is the order.
    await expect(canvasElement.querySelector('.hf-bar')).toBeNull()
  },
  render: () => (
    <div style={{ maxInlineSize: '32rem' }}>
      <Card aria-labelledby="kaarten-kop">
        <Heading id="kaarten-kop" level={2}>
          Kaarten
        </Heading>
        <TopScorersTable
          caption="De top 5 van de spelers met de meeste kaarten van sc Heerenveen in het seizoen 2026/27"
          figure={tableColumns.yellow}
          rows={cardRows}
          secondFigure={tableColumns.red}
        />
      </Card>
    </div>
  ),
})

export const Long = meta.story({
  name: 'Lange lijst, twintig spelers',
  render: render('32rem', longRows),
})

export const Equal = meta.story({
  name: 'Gelijke spelers, even lange balken',
  render: render('32rem', equalRows),
})

export const Shared = meta.story({
  name: 'Gelijke spelers delen een rij',
  render: render('32rem', sharedRows),
})

export const PerMatch = meta.story({
  name: 'Met de kolom doelpunten per wedstrijd, een rij per speler',
  render: render('32rem', perMatchRows, true),
})

export const Years = meta.story({
  name: 'Met de kolom Jaren, een rij per speler',
  play: async ({ canvas }) => {
    // The place is wide enough for the column, so the years are in it and not under the name.
    await expect(canvas.getByRole('columnheader', { name: 'Jaren' })).toBeVisible()
    await expect(canvas.getByRole('rowheader', { name: 'Wouter Proefman' })).toBeVisible()
    await expect(canvas.getByRole('cell', { name: '2012–2014' })).toBeVisible()
  },
  render: () => (
    <div style={{ maxInlineSize: '32rem' }}>
      <Card aria-labelledby="doelpuntenmakers-kop">
        <Heading id="doelpuntenmakers-kop" level={2}>
          Topscorers
        </Heading>
        <TopScorersTable caption={caption} rows={yearsRows} showYears />
      </Card>
    </div>
  ),
})

export const YearsNarrow = meta.story({
  name: 'Smal, met de jaren onder de naam',
  parameters: {
    docs: {
      description: {
        story:
          'Op een smalle plek, zoals een telefoon, vervalt de kolom Jaren en staan de jaren onder de naam. De naam breekt dan niet middenin een woord, en een schermlezer hoort de jaren één keer, bij de speler.',
      },
    },
  },
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready

    await expect(canvas.queryByRole('columnheader', { name: 'Jaren' })).toBeNull()
    await expect(canvas.getByRole('rowheader', { name: 'Wouter Voorbeeldingason 2012–2014' })).toBeVisible()
    // The cell of the column is gone, also for a screen reader.
    await expect(canvas.queryByRole('cell', { name: '2012–2014' })).toBeNull()

    const block = canvasElement.querySelector<HTMLElement>('.hf-table-scroll')!
    await expect(brokenWords(block.querySelectorAll('tbody th'))).toEqual([])
    await expect(block.scrollWidth).toBeLessThanOrEqual(block.clientWidth)
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth)
  },
  render: () => (
    <div style={{ maxInlineSize: '18rem' }}>
      <Card aria-labelledby="doelpuntenmakers-kop">
        <Heading id="doelpuntenmakers-kop" level={2}>
          Topscorers
        </Heading>
        <TopScorersTable caption={caption} rows={yearsLongRows} showYears />
      </Card>
    </div>
  ),
})

export const LongNames = meta.story({
  name: 'Lange namen breken af op een spatie',
  play: async ({ canvasElement }) => {
    await document.fonts.ready

    await expect(brokenWords(canvasElement.querySelectorAll('tbody th'))).toEqual([])
  },
  render: render('20rem', longNameRows),
})

// Made-up matches of the top scorer: each gets a short line with a link.
const scorerMatches = [
  {
    date: '2026-10-24',
    dateText: 'za 24 okt',
    goalsAgainst: 0,
    goalsFor: 2,
    home: true,
    id: 1,
    minutes: [{ text: '12’' }, { penalty: true, text: '67’' }],
    opponent: 'Testclub',
  },
  {
    date: '2026-10-10',
    dateText: 'za 10 okt',
    goalsAgainst: 4,
    goalsFor: 4,
    home: false,
    id: 2,
    minutes: [{ text: '45+2’' }],
    opponent: 'Voorbeeld Boys',
  },
  {
    date: '2026-09-26',
    dateText: 'za 26 sep',
    goalsAgainst: 1,
    goalsFor: 0,
    home: false,
    id: 3,
    minutes: [{ penalty: true }],
    opponent: 'Proef United',
  },
].map((match) => ({ ...match, href: `#wedstrijd-${match.id}` }))

const matchRows: TopScorersTableRow[] = [
  {
    goals: 8,
    players: [{ givenName: 'Wouter', id: 1, matches: scorerMatches, surname: 'Proefman' }],
    position: 1,
  },
  ...rows.slice(1),
]

// The match is the row header of its line, and looks as the cells beside it: not bold, and
// wrapping the same way, also with the rules for row headers of the table around it.
const expectRowHeadersLikeCells = async (canvasElement: HTMLElement) => {
  const lines = canvasElement.querySelectorAll('.hf-top-scorers-panel:not([hidden]) tbody > tr')

  await expect(lines).toHaveLength(scorerMatches.length)

  for (const line of lines) {
    const header = getComputedStyle(line.querySelector('th[scope="row"]')!)
    const cell = getComputedStyle(line.querySelector('td.hf-top-scorers-match-minutes')!)

    for (const property of [
      'font-weight',
      'hyphens',
      'max-inline-size',
      'overflow-wrap',
      'padding',
      'vertical-align',
      'white-space',
    ]) {
      await expect(`${property}: ${header.getPropertyValue(property)}`).toBe(
        `${property}: ${cell.getPropertyValue(property)}`,
      )
    }

    await expect(header.textAlign).toBe('start')
  }
}

export const WithMatches = meta.story({
  name: 'Met een rij die opent, met de wedstrijden van de speler',
  play: async ({ canvas, canvasElement }) => {
    const button = canvas.getByRole('button', { name: 'Wedstrijden van Wouter Proefman' })

    await expect(button).toHaveAttribute('aria-expanded', 'false')
    // The other rows have no matches, so they have no arrow.
    await expect(canvas.getAllByRole('button')).toHaveLength(1)

    await userEvent.click(button)

    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect(canvas.getByRole('table', { name: 'De wedstrijden waarin Wouter Proefman scoorde' })).toBeVisible()
    await expect(canvas.getByRole('link', { name: /Testclub thuis/u })).toBeVisible()
    await expect(canvas.getByRole('rowheader', { name: /Testclub thuis/u })).toBeVisible()
    await expectRowHeadersLikeCells(canvasElement)
  },
  render: render('32rem', matchRows),
})

// Two players share a place: with a column of its own each of them has a row, and an arrow.
const matchColumnRows: TopScorersTableRow[] = [
  {
    goals: 8,
    players: [
      {
        givenName: 'Wouter',
        goalsPerMatch: '0,50',
        id: 1,
        matches: scorerMatches,
        surname: 'Proefman',
        years: '2024–nu',
      },
    ],
    position: 1,
  },
  {
    goals: 4,
    players: [
      {
        givenName: 'Gerrit',
        goalsPerMatch: '0,25',
        id: 2,
        matches: scorerMatches,
        surname: 'Nepper',
        years: '2012–2014',
      },
      { givenName: 'Rick', goalsPerMatch: '0,20', id: 3, matches: scorerMatches, surname: 'Demo', years: '2025–nu' },
    ],
    position: 2,
  },
]

export const WithMatchesAndColumns = meta.story({
  name: 'Met een geopende rij, de kolom Jaren en de doelpunten per wedstrijd',
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getAllByRole('button')).toHaveLength(3)

    await userEvent.click(canvas.getByRole('button', { name: 'Wedstrijden van Wouter Proefman' }))

    await expect(canvas.getByRole('table', { name: 'De wedstrijden waarin Wouter Proefman scoorde' })).toBeVisible()
    // Every row has its own matches, so the legend is in each panel; only the open one shows.
    await expect(
      canvasElement.querySelector('.hf-top-scorers-panel:not([hidden]) .hf-top-scorers-penalty-legend'),
    ).toBeVisible()
  },
  render: () => (
    <div style={{ maxInlineSize: '32rem' }}>
      <Card aria-labelledby="doelpuntenmakers-kop">
        <Heading id="doelpuntenmakers-kop" level={2}>
          Topscorers
        </Heading>
        <TopScorersTable caption={caption} rows={matchColumnRows} showGoalsPerMatch showYears />
      </Card>
    </div>
  ),
})

export const WithMatchesNarrow = meta.story({
  name: 'Smal, met een geopende rij: de dag boven de wedstrijd',
  parameters: {
    docs: {
      description: {
        story:
          'Op een smalle plek staat de dag boven de wedstrijd, en bij grote letters staan ook de minuten eronder. Het blok met de wedstrijden maakt de tabel niet breder.',
      },
    },
  },
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready

    const block = canvasElement.querySelector<HTMLElement>('.hf-table-scroll')!

    await userEvent.click(canvas.getByRole('button', { name: 'Wedstrijden van Wouter Proefman' }))

    await expect(canvas.queryByRole('columnheader', { name: 'Datum' })).toBeNull()
    await expect(canvas.getByRole('columnheader', { name: 'Minuten' })).toBeVisible()
    await expect(block.scrollWidth).toBeLessThanOrEqual(block.clientWidth)
    await expectRowHeadersLikeCells(canvasElement)
  },
  render: render('16rem', matchRows),
})

// Made-up wins that a player decided, over several seasons: each with its year and competition.
const decidedWins = [
  { competition: 'Eredivisie', date: '2012-04-07', dateText: 'za 7 apr 2012', minutes: [{ text: '88’' }] },
  { competition: 'KNVB Beker', date: '2009-03-14', dateText: 'za 14 mrt 2009', minutes: [{ text: '90+2’' }] },
  {
    competition: 'UEFA Cup',
    date: '2004-09-30',
    dateText: 'do 30 sep 2004',
    minutes: [{ penalty: true, text: '57’' }],
  },
].map((match, index) => ({
  ...match,
  goalsAgainst: 1,
  goalsFor: 2,
  home: index !== 1,
  href: `#wedstrijd-${index + 1}`,
  id: index + 1,
  opponent: ['Testclub', 'Voorbeeld Boys', 'Proef United'][index]!,
}))

const decidedRows: TopScorersTableRow[] = [
  {
    goals: 3,
    players: [
      {
        givenName: 'Wouter',
        id: 1,
        matches: decidedWins,
        matchesCaption: 'De zeges die Wouter Proefman besliste',
        surname: 'Proefman',
        years: '2004–2012',
      },
    ],
    position: 1,
  },
  { goals: 1, players: [{ givenName: 'Gerrit', id: 2, surname: 'Nepper', years: '2002–2003' }], position: 2 },
]

export const WithCompetitions = meta.story({
  name: 'Met een geopende rij over meer seizoenen, met de competitie bij de dag',
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready

    await userEvent.click(canvas.getByRole('button', { name: 'Wedstrijden van Wouter Proefman' }))

    const table = canvas.getByRole('table', { name: 'De zeges die Wouter Proefman besliste' })

    await expect(table).toBeVisible()
    // The day and the competition are in the row header, above the match, and not in a column.
    await expect(canvas.queryByRole('columnheader', { name: 'Datum' })).toBeNull()
    await expect(canvas.getByRole('rowheader', { name: /za 14 mrt 2009 · KNVB Beker.*Voorbeeld Boys/u })).toBeVisible()

    // The column headers are for a screen reader only.
    await expect(canvas.getByRole('columnheader', { name: 'Minuten' }).getBoundingClientRect().height).toBeLessThan(4)

    // A minute stands beside its match, on the last line of the row header.
    const row = canvasElement.querySelector('.hf-top-scorers-panel:not([hidden]) tbody > tr')!
    const bottomOf = (selector: string) => row.querySelector(selector)!.getBoundingClientRect().bottom

    await expect(
      Math.abs(bottomOf('.hf-short-match') - bottomOf('td.hf-top-scorers-match-minutes .hf-top-scorers-minute')),
    ).toBeLessThan(4)

    const block = canvasElement.querySelector<HTMLElement>('.hf-table-scroll')!

    await expect(block.scrollWidth).toBeLessThanOrEqual(block.clientWidth)
  },
  render: () => (
    <div style={{ maxInlineSize: '32rem' }}>
      <Card aria-labelledby="matchwinnaars-kop">
        <Heading id="matchwinnaars-kop" level={2}>
          Matchwinnaars
        </Heading>
        <TopScorersTable
          caption="De spelers die de meeste zeges van sc Heerenveen beslisten"
          figure={{ icon: 'goal', name: 'zeges beslist' }}
          rows={decidedRows}
          showYears
        />
      </Card>
    </div>
  ),
})
