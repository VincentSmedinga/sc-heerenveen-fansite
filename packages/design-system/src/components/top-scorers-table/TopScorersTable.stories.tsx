import { expect, userEvent } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { DataTable } from '../data-table/DataTable'
import { brokenWords } from '../data-table/linesOfWords'
import { Heading } from '../heading/Heading'
import { type TableColumn, tableColumns } from '../table-columns'
import { Text } from '../text/Text'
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
    showMinutesPerGoal: {
      description:
        'Voegt de kolom minuten per doelpunt toe, met de `minutesPerGoal` van elke speler, en maakt beide kolommen te sorteren. De plaats is dan het nummer van de rij, en een speler zonder cijfer staat onderaan.',
    },
    showYears: {
      description: 'Voegt de kolom Jaren toe, met de jaren bij de club. Elke speler krijgt dan een eigen rij.',
    },
    thirdFigure: {
      description:
        'Een derde kolom met cijfers na de tweede, zoals het totaal van doelpunten en assists. Elke rij geeft dan haar `third`. De volgorde volgt dit totaal, dus het is de vette kolom en de tabel heeft geen balk.',
    },
  },
  component: TopScorersTable,
  parameters: {
    docs: {
      description: {
        component: [
          'De doelpuntenmakers van sc Heerenveen in het seizoen, als echte `table`: iedereen die scoorde, van veel naar weinig doelpunten, met de plaats, de speler en, als de getallen echt verschillen, een balk bij de doelpunten.',
          'Spelers met evenveel doelpunten hebben dezelfde plaats; een korte lijst voegt ze samen in één rij, een lange lijst houdt een rij per speler. Met `figure` telt de lijst iets anders, zoals de assists of de minuten.',
          'Met `secondFigure` krijgt de tabel een tweede kolom met cijfers, zoals de gele en de rode kaarten. De plaats volgt dan beide samen, dus er is geen balk en geen vette kolom.',
          'Met `thirdFigure` komt er een derde kolom bij, zoals het totaal van doelpunten en assists. De plaats volgt dat totaal, dus die kolom is vet.',
          'Met `showMinutesPerGoal` staat naast de doelpunten het cijfer minuten per doelpunt, en zijn beide kolommen te sorteren: op doelpunten met het meeste eerst, zo begint de tabel, en op minuten met het minste eerst. Een speler zonder cijfer staat altijd onderaan. De plaats volgt de kolom die sorteert, met ⋮ bij een gedeelde plaats; zonder cijfer is er bij de minuten geen plaats. Zonder script zijn de koppen gewone tekst en staat de tabel op doelpunten. In een `DataTable.More` gaan de minuten op het smalste blok achter "Toon meer".',
          'Een speler die alleen op zijn plaats staat, kan een rij hebben die opent: met `matches` krijgt de rij een pijl aan het einde. Onder de rij staan dan de wedstrijden waarin hij scoorde, als lijst met lijnen: eerst de korte wedstrijdregel, dan de dag met per doelpunt de minuut en de stand erna. Wat we niet weten, laat de regel weg. Een strafschop heeft "str.", met een legenda. Telt de lijst iets anders dan doelpunten, dan zegt `matchesNoun` wat, voor een wedstrijd waarvan we verder niets weten. In een zachte kaart heeft het opengeklapte vlak de kleur van een witte kaart. Zonder script is er geen pijl en blijft de tabel zoals hij was.',
          'Gaat een lijst over meer seizoenen, dan zegt de dag niet om welk toernooi het ging. Een wedstrijd kan daarom haar `competition` krijgen: die staat achter de dag. Met `matchesCaption` krijgt de lijst onder de rij een eigen naam voor een schermlezer, zoals voor de zeges die een speler besliste.',
          'De balk is versiering die een schermlezer overslaat. Hij staat er alleen als het hoogste getal 6 of meer is en de laatste getoonde rij hoogstens driekwart daarvan (zie de pagina Gegevens tonen). Is een volle balk een bekend geheel (`whole`), dan staat hij er altijd. En op een te smalle plek verdwijnt hij. Zonder doelpunten geeft de pagina geen tabel maar een zin in de kaart.',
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

// Everybody scored once: the same goals, so no bars and the same place.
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

// The same players with their minutes per goal; two share a figure and one has none.
const perGoalRows: TopScorersTableRow[] = [
  { goals: 8, players: [{ givenName: 'Wouter', id: 1, minutesPerGoal: 180, surname: 'Proefman' }], position: 1 },
  { goals: 4, players: [{ givenName: 'Gerrit', id: 2, minutesPerGoal: 1563, surname: 'Nepper' }], position: 2 },
  { goals: 4, players: [{ givenName: 'Joris', id: 3, minutesPerGoal: 87, surname: 'Testvoort' }], position: 2 },
  { goals: 2, players: [{ givenName: 'Rick', id: 4, surname: 'Demo' }], position: 4 },
  { goals: 1, players: [{ givenName: 'Pieter', id: 5, minutesPerGoal: 180, surname: 'Voorbeeld' }], position: 5 },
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
    showMinutesPerGoal = false,
    figure: TableColumn = tableColumns.goals,
  ) =>
  () => (
    <div style={{ maxInlineSize }}>
      <Card aria-labelledby="doelpuntenmakers-kop">
        <Heading id="doelpuntenmakers-kop" level={2}>
          Doelpuntenmakers
        </Heading>
        <TopScorersTable caption={caption} figure={figure} rows={tableRows} showMinutesPerGoal={showMinutesPerGoal} />
      </Card>
    </div>
  )

export const Default = meta.story({
  args: { caption, rows, showMinutesPerGoal: false },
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

// A made-up list of the goals, the assists and their total: the total sets the order, and at
// the same total the player with the most goals is first. Two players on the third place have
// the same goals and the same assists.
const involvementRows: TopScorersTableRow[] = [
  { goals: 6, players: [{ givenName: 'Wouter', id: 1, surname: 'Proefman' }], position: 1, second: 3, third: 9 },
  { goals: 4, players: [{ givenName: 'Gerrit', id: 2, surname: 'Nepper' }], position: 2, second: 4, third: 8 },
  { goals: 1, players: [{ givenName: 'Rick', id: 3, surname: 'Demo' }], position: 3, second: 7, third: 8 },
  {
    goals: 2,
    players: [
      { givenName: 'Pieter', id: 4, surname: 'Voorbeeld' },
      { id: 5, surname: 'Testvoort' },
    ],
    position: 4,
    second: 2,
    third: 4,
  },
]

const involvement =
  (rows: TopScorersTableRow[] = involvementRows) =>
  () => (
    <div style={{ maxInlineSize: '32rem' }}>
      <Card aria-labelledby="betrokken-kop">
        <Heading id="betrokken-kop" level={2}>
          Betrokken bij doelpunten
        </Heading>
        <TopScorersTable
          caption="De top 5 van de spelers die bij de meeste doelpunten betrokken waren bij sc Heerenveen in het seizoen 2026/27"
          figure={tableColumns.goals}
          rows={rows}
          secondFigure={tableColumns.assists}
          thirdFigure={tableColumns.goalInvolvement}
        />
      </Card>
    </div>
  )

export const Involvement = meta.story({
  name: 'Drie cijferkolommen: doelpunten, assists en doelpunten en assists',
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole('columnheader', { name: 'doelpunten en assists' })).toBeVisible()
    await expect(canvasElement.querySelector('.hf-bar')).toBeNull()
    await expect(canvasElement.querySelectorAll('td.hf-key')).toHaveLength(involvementRows.length)
  },
  render: involvement(),
})

export const InvolvementDark = meta.story({
  globals: { theme: 'dark' },
  name: 'Drie cijferkolommen, donker',
  render: involvement(),
})

// Of the made-up second player we don't know the assists, so not the total either.
const unknownRows: TopScorersTableRow[] = [
  { goals: 4, players: [{ givenName: 'Wouter', id: 1, surname: 'Proefman' }], position: 1, second: 2, third: 6 },
  { goals: 3, players: [{ givenName: 'Gerrit', id: 2, surname: 'Nepper' }], position: 2 },
  { goals: 1, players: [{ givenName: 'Rick', id: 3, surname: 'Demo' }], position: 3, second: 0, third: 1 },
]

export const UnknownFigures = meta.story({
  name: 'Een cijfer dat we niet kennen',
  parameters: {
    docs: {
      description: {
        story:
          'Kent de pagina het cijfer van de tweede of derde kolom niet, dan laat ze `second` of `third` weg. De cel heeft dan een rustig streepje, en een schermlezer hoort "niet bekend". Een 0 zegt dat er niets was, en dat weten we dan niet. De pagina zegt onder de tabel wat het streepje betekent.',
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('niet bekend')).toHaveLength(2)
  },
  render: involvement(unknownRows),
})

export const Long = meta.story({
  name: 'Lange lijst, twintig spelers',
  render: render('32rem', longRows),
})

export const Equal = meta.story({
  name: 'Gelijke spelers, zonder balken',
  render: render('32rem', equalRows),
})

export const CloseNumbers = meta.story({
  name: 'Getallen dicht bij elkaar, zonder balken',
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.hf-bar')).toBeNull()
  },
  render: () => (
    <div style={{ maxInlineSize: '32rem' }}>
      <Card aria-labelledby="dichtbij-kop">
        <Heading id="dichtbij-kop" level={2}>
          Doelpuntenmakers
        </Heading>
        <TopScorersTable
          caption="De doelpuntenmakers van sc Heerenveen"
          rows={[16, 15, 14, 13, 13].map((goals, index) => ({
            goals,
            players: [rows[index]!.players[0]],
            position: index + 1,
          }))}
        />
      </Card>
    </div>
  ),
})

export const Shared = meta.story({
  name: 'Gelijke spelers delen een rij',
  render: render('32rem', sharedRows),
})

export const MinutesPerGoal = meta.story({
  name: 'Met minuten per doelpunt, te sorteren op beide kolommen',
  play: async ({ canvas }) => {
    const names = () => canvas.getAllByRole('rowheader').map((header) => header.textContent)
    const minutes = canvas.getByRole('button', { name: 'minuten per doelpunt' })

    await userEvent.click(minutes)

    await expect(canvas.getByRole('status')).toHaveTextContent('Gesorteerd op Minuten per doelpunt, van laag naar hoog')
    await expect(names()).toEqual([
      'Joris Testvoort',
      'Wouter Proefman',
      'Pieter Voorbeeld',
      'Gerrit Nepper',
      'Rick Demo',
    ])
    // The places follow the minutes: two share the second, and one has no figure and no place.
    await expect(canvas.getByText('gedeeld 2')).toBeInTheDocument()
    await expect(canvas.getByText('geen plaats')).toBeInTheDocument()
    await expect(minutes).toHaveFocus()
  },
  render: render('32rem', perGoalRows, true),
})

export const MinutesPerGoalDark = meta.story({
  globals: { theme: 'dark' },
  name: 'Met minuten per doelpunt, donker',
  render: render('32rem', perGoalRows, true),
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
          Doelpuntenmakers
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
          Doelpuntenmakers
        </Heading>
        <TopScorersTable caption={caption} rows={yearsLongRows} showYears />
      </Card>
    </div>
  ),
})

export const MinutesBehindButton = meta.story({
  name: 'Minuten per doelpunt achter Toon meer op een smal blok',
  play: async ({ canvas }) => {
    await document.fonts.ready

    await expect(canvas.queryByRole('columnheader', { name: 'minuten per doelpunt' })).toBeNull()
    await userEvent.click(canvas.getByRole('button', { name: /^Toon meer/u }))
    await expect(canvas.getByRole('columnheader', { name: 'minuten per doelpunt' })).toBeVisible()
  },
  render: () => (
    <div style={{ maxInlineSize: '18rem' }}>
      <Card aria-labelledby="minuten-smal-kop">
        <Heading id="minuten-smal-kop" level={2}>
          Doelpuntenmakers
        </Heading>
        <DataTable.More>
          <TopScorersTable
            caption={caption}
            rows={[
              {
                goals: 8,
                players: [{ givenName: 'Wouter', id: 1, minutesPerGoal: 163, surname: 'Proefman' }],
                position: 1,
              },
              {
                goals: 4,
                players: [{ givenName: 'Gerrit', id: 2, minutesPerGoal: 287, surname: 'Nepper' }],
                position: 2,
              },
            ]}
            showMinutesPerGoal
          />
        </DataTable.More>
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

// Made-up matches of the top scorer, the newest first, with what each line can hold: a match
// away, a level score, a score behind, a penalty, added time and extra time, a match without
// minutes and one we know nothing about.
const scorerMatches = [
  {
    date: '2026-10-24',
    dateText: '24 okt 2026',
    goals: [
      { minute: 13, score: { away: 0, home: 1 } },
      { minute: 78, penalty: true, score: { away: 1, home: 2 } },
    ],
    goalsAgainst: 1,
    goalsFor: 2,
    home: true,
    opponent: 'Testdorp FC',
  },
  {
    date: '2026-10-04',
    dateText: '4 okt 2026',
    goals: [
      { minute: 7, penalty: true, score: { away: 1, home: 0 } },
      { minute: 90, score: { away: 3, home: 3 }, stoppageMinutes: 2 },
    ],
    goalsAgainst: 3,
    goalsFor: 3,
    home: false,
    opponent: 'FC Voorbeeld',
    // A cup match decided on penalties, won away: green, with the score after extra time.
    penaltiesAgainst: 4,
    penaltiesFor: 5,
  },
  {
    date: '2026-09-26',
    dateText: '26 sep 2026',
    goals: [{ minute: 105, score: { away: 1, home: 3 } }],
    goalsAgainst: 3,
    goalsFor: 2,
    home: false,
    opponent: 'Proef United',
  },
  {
    date: '2026-09-12',
    dateText: '12 sep 2026',
    goals: [{ score: { away: 0, home: 1 } }],
    goalsAgainst: 0,
    goalsFor: 1,
    home: true,
    opponent: 'Voorbeeld Boys',
  },
  {
    date: '2026-08-29',
    dateText: '29 aug 2026',
    goals: [{}, {}],
    goalsAgainst: 2,
    goalsFor: 4,
    home: true,
    opponent: 'Testclub',
  },
].map((match, index) => ({ ...match, href: `#wedstrijd-${index + 1}`, id: index + 1 }))

const matchRows: TopScorersTableRow[] = [
  {
    goals: 8,
    players: [
      {
        givenName: 'Wouter',
        id: 1,
        matches: scorerMatches,
        surname: 'Proefman',
      },
    ],
    position: 1,
  },
  ...rows.slice(1),
]

// The open block: its list with lines, with a line between the matches, that starts where the
// name starts, and nothing in it that makes the table or the page scroll sideways.
const expectListInPlace = async (canvasElement: HTMLElement, matches: number) => {
  const block = canvasElement.querySelector<HTMLElement>('.hf-table-scroll')!
  const items = canvasElement.querySelectorAll<HTMLElement>('.hf-top-scorers-panel:not([hidden]) li')

  await expect(items).toHaveLength(matches)

  const name = canvasElement.querySelector('.hf-top-scorers-expandable-row[data-open] > th')!
  const nameStart = name.getBoundingClientRect().left + parseFloat(getComputedStyle(name).paddingInlineStart)

  await expect(Math.abs(items[0]!.firstElementChild!.getBoundingClientRect().left - nameStart)).toBeLessThan(1.5)
  // The first match has no line: it would run along the top of the tinted block.
  for (const [index, item] of [...items].entries()) {
    await expect(getComputedStyle(item).borderTopWidth).toBe(index === 0 ? '0px' : '1px')
  }
  await expect(block.scrollWidth).toBeLessThanOrEqual(block.clientWidth)
  await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth)
}

// A part of the second line stands on one line of its own: the line only breaks between parts.
const expectWholeParts = async (canvasElement: HTMLElement) => {
  for (const part of canvasElement.querySelectorAll<HTMLElement>(
    '.hf-top-scorers-panel:not([hidden]) .hf-top-scorers-part',
  )) {
    await expect(part.getBoundingClientRect().height).toBeLessThan(2 * parseFloat(getComputedStyle(part).lineHeight))
  }
}

// The score after a goal is text of the second line: the colour and the weight of the line,
// not those of the result above it.
const expectPlainScores = async (canvasElement: HTMLElement) => {
  const goals = [...canvasElement.querySelectorAll<HTMLElement>('.hf-top-scorers-panel:not([hidden]) .hf-short-goal')]

  await expect(goals.length).toBeGreaterThan(0)

  for (const goal of goals) {
    const line = getComputedStyle(goal.closest('p')!)

    await expect(getComputedStyle(goal).color).toBe(line.color)
    await expect(getComputedStyle(goal).fontWeight).toBe(line.fontWeight)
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
    await expect(canvas.getByRole('list', { name: 'De wedstrijden waarin Wouter Proefman scoorde' })).toBeVisible()
    await expect(canvas.getByRole('link', { name: /Testdorp FC thuis/u })).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: /FC Voorbeeld uit.*na strafschoppen 4 tegen 5, gewonnen/u }),
    ).toBeVisible()
    await expectListInPlace(canvasElement, scorerMatches.length)
    await expectWholeParts(canvasElement)
    await expectPlainScores(canvasElement)
  },
  render: render('32rem', matchRows),
})

export const MatchesInSoftCard = meta.story({
  name: 'In een zachte kaart, met een open rij',
  parameters: {
    docs: {
      description: {
        story: 'In een zachte kaart heeft het opengeklapte vlak de kleur van een witte kaart, met de lijnen daarvan.',
      },
    },
  },
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Wedstrijden van Wouter Proefman' }))

    const card = canvasElement.querySelector<HTMLElement>('.hf-card-soft')!
    const block = canvasElement.querySelector<HTMLElement>('.hf-top-scorers-matches')!

    await expect(getComputedStyle(block).backgroundColor).not.toBe(getComputedStyle(card).backgroundColor)
    await expectListInPlace(canvasElement, scorerMatches.length)
  },
  render: () => (
    <div style={{ maxInlineSize: '32rem' }}>
      <Card aria-labelledby="doelpuntenmakers-zacht" surface="soft">
        <Heading id="doelpuntenmakers-zacht" level={2}>
          Doelpuntenmakers
        </Heading>
        <TopScorersTable caption={caption} rows={matchRows} />
      </Card>
    </div>
  ),
})

export const NoPlaces = meta.story({
  name: 'Zonder plaatsen, als we te weinig doelpuntenmakers kennen',
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelector('.hf-top-scorers-no-places')).not.toBeNull()

    // Without the column of places a row still opens, with its matches under the name.
    await userEvent.click(canvas.getByRole('button', { name: 'Wedstrijden van Wouter Proefman' }))
    await expectListInPlace(canvasElement, scorerMatches.length)
  },
  render: () => (
    <div style={{ maxInlineSize: '32rem' }}>
      <Card aria-labelledby="doelpuntenmakers-kop">
        <Heading id="doelpuntenmakers-kop" level={2}>
          Doelpuntenmakers
        </Heading>
        <Text>We kennen de maker van 16 van de 104 doelpunten.</Text>
        <TopScorersTable caption={caption} rows={matchRows} showPlaces={false} />
      </Card>
    </div>
  ),
})

// Two players share a place: with a column of its own each of them has a row, and an arrow.
const matchColumnRows: TopScorersTableRow[] = [
  {
    goals: 8,
    players: [
      {
        givenName: 'Wouter',
        id: 1,
        matches: scorerMatches,
        minutesPerGoal: 180,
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
        id: 2,
        matches: scorerMatches,
        minutesPerGoal: 245,
        surname: 'Nepper',
        years: '2012–2014',
      },
      { givenName: 'Rick', id: 3, matches: scorerMatches, minutesPerGoal: 87, surname: 'Demo', years: '2025–nu' },
    ],
    position: 2,
  },
]

export const WithMatchesAndColumns = meta.story({
  name: 'Met een geopende rij, de kolom Jaren en minuten per doelpunt',
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getAllByRole('button', { name: /^Wedstrijden van/u })).toHaveLength(3)

    await userEvent.click(canvas.getByRole('button', { name: 'Wedstrijden van Wouter Proefman' }))

    await expect(canvas.getByRole('list', { name: 'De wedstrijden waarin Wouter Proefman scoorde' })).toBeVisible()
    // Every row has its own matches, so the legend is in each panel; only the open one shows.
    await expect(
      canvasElement.querySelector('.hf-top-scorers-panel:not([hidden]) .hf-top-scorers-penalty-legend'),
    ).toBeVisible()
  },
  render: () => (
    <div style={{ maxInlineSize: '32rem' }}>
      <Card aria-labelledby="doelpuntenmakers-kop">
        <Heading id="doelpuntenmakers-kop" level={2}>
          Doelpuntenmakers
        </Heading>
        <TopScorersTable caption={caption} rows={matchColumnRows} showMinutesPerGoal showYears />
      </Card>
    </div>
  ),
})

export const WithMatchesNarrow = meta.story({
  name: 'Smal, met een geopende rij: de tweede regel breekt tussen twee delen',
  parameters: {
    docs: {
      description: {
        story:
          'Ook op een smalle plek begint het blok met de wedstrijden bij de naam, en het maakt de tabel niet breder. De tweede regel breekt tussen twee delen: de dag blijft heel. Past een doelpunt niet op een regel, zoals bij grote letters, dan breekt het ook tussen minuut, stand en "str.", maar het balletje blijft bij wat erop volgt. Alleen met heel weinig ruimte neemt het blok de hele breedte.',
      },
    },
  },
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready

    await userEvent.click(canvas.getByRole('button', { name: 'Wedstrijden van Wouter Proefman' }))

    await expectListInPlace(canvasElement, scorerMatches.length)
    await expectWholeParts(canvasElement)
  },
  // As wide as the card on a phone of 320 pixels.
  render: render('18rem', matchRows),
})

// Made-up wins that a player decided, over several seasons: each with its year and competition,
// and the goal that decided it.
const decidedWins = [
  {
    competition: 'Eredivisie',
    date: '2012-04-07',
    dateText: '7 apr 2012',
    goals: [{ minute: 88 }],
    goalsAgainst: 1,
    goalsFor: 2,
    home: true,
    opponent: 'Testclub',
  },
  {
    competition: 'KNVB Beker',
    date: '2009-03-14',
    dateText: '14 mrt 2009',
    goals: [{ minute: 90, stoppageMinutes: 2 }],
    goalsAgainst: 1,
    goalsFor: 2,
    home: false,
    opponent: 'Voorbeeld Boys',
  },
  {
    competition: 'UEFA Cup',
    date: '2004-09-30',
    dateText: '30 sep 2004',
    goals: [{ minute: 57, penalty: true }],
    goalsAgainst: 2,
    goalsFor: 3,
    home: true,
    opponent: 'Proef United',
  },
].map((match, index) => ({ ...match, href: `#wedstrijd-${index + 1}`, id: index + 1 }))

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
  name: 'Met een geopende rij over meer seizoenen, met het jaartal en de competitie',
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready

    await userEvent.click(canvas.getByRole('button', { name: 'Wedstrijden van Wouter Proefman' }))

    await expect(canvas.getByRole('list', { name: 'De zeges die Wouter Proefman besliste' })).toBeVisible()
    await expect(canvas.getByRole('link', { name: /Voorbeeld Boys uit/u })).toBeVisible()
    await expectListInPlace(canvasElement, decidedWins.length)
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

// Made-up matches in which a player scored after coming on from the bench.
const substituteMatches = [
  {
    cameOn: { minute: 70 },
    date: '2026-10-24',
    dateText: '24 okt 2026',
    goals: [{ minute: 78, score: { away: 1, home: 2 } }],
    goalsAgainst: 1,
    goalsFor: 2,
    home: true,
    opponent: 'Testdorp FC',
  },
  {
    cameOn: { minute: 45, stoppageMinutes: 2 },
    date: '2026-10-04',
    dateText: '4 okt 2026',
    goals: [
      { minute: 60, score: { away: 0, home: 1 } },
      { minute: 90, penalty: true, score: { away: 0, home: 2 }, stoppageMinutes: 3 },
    ],
    goalsAgainst: 2,
    goalsFor: 0,
    home: false,
    opponent: 'FC Voorbeeld',
  },
].map((match, index) => ({ ...match, href: `#wedstrijd-${index + 1}`, id: index + 1 }))

/** The list of one substitute, with the name a screen reader gets. */
const substitute = (givenName: string, surname: string, id: number) => ({
  givenName,
  id,
  matches: substituteMatches,
  matchesCaption: `De wedstrijden waarin ${givenName} ${surname} als invaller scoorde`,
  surname,
})

// Two players share the first place, each on a row of their own, so each row opens.
const substituteRows: TopScorersTableRow[] = [
  { goals: 3, players: [substitute('Wouter', 'Proefman', 1)], position: 1 },
  { goals: 3, players: [substitute('Gerrit', 'Nepper', 2)], position: 1 },
]

export const WithSubstituteMatches = meta.story({
  name: 'Smal, met de wedstrijden waarin een invaller scoorde',
  parameters: {
    docs: {
      description: {
        story:
          'Voor wat een speler deed na het invallen zegt een wedstrijd ook wanneer die erin kwam, met de pijl van het invallen. De pijl blijft bij zijn minuut als de regel afbreekt, en spelers met evenveel doelpunten hebben elk een eigen rij die opent.',
      },
    },
  },
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready

    await userEvent.click(canvas.getByRole('button', { name: 'Wedstrijden van Wouter Proefman' }))

    const list = canvas.getByRole('list', { name: 'De wedstrijden waarin Wouter Proefman als invaller scoorde' })

    await expect(list).toBeVisible()
    // A screen reader hears the minute in words, and not the short form that is seen.
    await expect(list).toHaveTextContent('ingevallen in minuut 70')
    await expectListInPlace(canvasElement, substituteMatches.length)
    await expectWholeParts(canvasElement)
  },
  // As wide as the card on a phone of 320 pixels.
  render: render('18rem', substituteRows),
})

// Made-up matches in which a player gave an assist, one with two of them we know nothing of.
const assistMatches = [
  {
    date: '2026-12-06',
    dateText: '6 dec 2026',
    goals: [{ minute: 82, score: { away: 1, home: 2 } }],
    goalsAgainst: 1,
    goalsFor: 2,
    home: true,
    opponent: 'Testdorp FC',
  },
  {
    date: '2026-11-29',
    dateText: '29 nov 2026',
    goals: [{}, {}],
    goalsAgainst: 2,
    goalsFor: 3,
    home: false,
    opponent: 'FC Voorbeeld',
  },
  // Of one assist we don't know the goal: it has no minute.
  {
    date: '2026-11-22',
    dateText: '22 nov 2026',
    goals: [],
    goalsAgainst: 0,
    goalsFor: 1,
    home: true,
    opponent: 'SV Proefveld',
    unplaced: 1,
  },
].map((match, index) => ({ ...match, href: `#wedstrijd-${index + 1}`, id: index + 1 }))

const assistRows: TopScorersTableRow[] = [
  {
    goals: 4,
    players: [
      {
        givenName: 'Wouter',
        id: 1,
        matches: assistMatches,
        matchesCaption: 'De wedstrijden waarin Wouter Proefman een assist gaf',
        matchesEvent: 'assist',
        matchesNoun: 'assists',
        surname: 'Proefman',
      },
    ],
    position: 1,
  },
]

export const WithAssistMatches = meta.story({
  name: 'Met de wedstrijden waarin een speler een assist gaf',
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready

    await userEvent.click(canvas.getByRole('button', { name: 'Wedstrijden van Wouter Proefman' }))

    const list = canvas.getByRole('list', { name: 'De wedstrijden waarin Wouter Proefman een assist gaf' })

    await expect(list).toHaveTextContent('Assist, ')
    await expectListInPlace(canvasElement, assistMatches.length)
    await expectWholeParts(canvasElement)
  },
  render: () => (
    <div style={{ maxInlineSize: '18rem' }}>
      <Card aria-labelledby="assists-kop">
        <Heading id="assists-kop" level={2}>
          Assists
        </Heading>
        <TopScorersTable caption="De spelers met de meeste assists" figure={tableColumns.assists} rows={assistRows} />
      </Card>
    </div>
  ),
})
