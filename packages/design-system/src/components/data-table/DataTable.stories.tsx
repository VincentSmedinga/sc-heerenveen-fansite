import type { ReactNode } from 'react'

import { expect, userEvent, waitFor, within } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { formatNumber } from '../../number'
import { BarChart } from '../bar-chart/BarChart'
import { Bar, BarPlace } from '../bar/Bar'
import { Card } from '../card/Card'
import { keepOpenTables, widenStage } from '../card/openTables'
import { Disclosure } from '../disclosure/Disclosure'
import { Heading } from '../heading/Heading'
import { Link } from '../link/Link'
import { PlayerName } from '../player-name/PlayerName'
import { ShortMatch } from '../short-match/ShortMatch'
import { signedNumber, tableColumns, tableLegend } from '../table-columns'
import { Text } from '../text/Text'
import { DataTable, type DataTableProps, type DataTableRow, type DataTableTextRow } from './DataTable'
import { brokenWords, linesOfWords } from './linesOfWords'

// Made-up clubs, so the table has enough rows to look for the extremes.
type Figures = [played: number, won: number, drawn: number, lost: number, goalsFor: number, goalsAgainst: number]

const club = (header: string, [played, won, drawn, lost, goalsFor, goalsAgainst]: Figures): DataTableRow => ({
  cells: [
    played,
    won,
    drawn,
    lost,
    won * 3 + drawn,
    { sortValue: goalsFor - goalsAgainst, text: signedNumber(goalsFor - goalsAgainst) },
  ],
  header,
  href: '#club',
})

const manyClubs: DataTableRow[] = [
  club('Testclub', [12, 7, 3, 2, 21, 12]),
  club('FC Voorbeeld', [9, 2, 3, 4, 8, 11]),
  club('Proefstad SV', [3, 1, 1, 1, 3, 3]),
  club('Teststad Boys', [18, 11, 4, 3, 35, 17]),
  club('VV Maquette', [2, 0, 0, 2, 1, 5]),
  club('Oefendorp FC', [6, 3, 1, 2, 9, 7]),
  club('Fictief United', [15, 6, 5, 4, 20, 19]),
  club('Zonderland', [1, 1, 0, 0, 2, 0]),
  club('Ajax Test', [22, 5, 4, 13, 18, 41]),
  club('Nepclub ’s-Gravenvoorbeeld', [7, 4, 1, 2, 11, 6]),
  club('Elders Combinatie', [5, 2, 2, 1, 7, 5]),
  club('Álbum Rangers', [4, 1, 2, 1, 4, 4]),
]

const flowColumns = [tableColumns.played, tableColumns.won, tableColumns.drawn, tableColumns.lost, tableColumns.points]
const clubColumns = [
  tableColumns.played,
  tableColumns.won,
  tableColumns.drawn,
  tableColumns.lost,
  tableColumns.points,
  tableColumns.goalDifference,
]
const clubLegend = tableLegend(clubColumns)

// The columns of two tables side by side: a name and five figures, three behind the button.
const besideColumns = flowColumns.map((column) => ({
  ...column,
  more: column.icon === 'won' || column.icon === 'drawn' || column.icon === 'lost',
}))

const sortableColumns: DataTableProps['columns'] = [
  'Club',
  ...clubColumns.map((column) => ({ ...column, key: column.icon === 'points' })),
]

const meta = preview.meta({
  args: {
    caption: 'De tegenstanders van sc Heerenveen, met onze uitslagen tegen elk',
    columns: sortableColumns,
    rows: manyClubs,
  },
  component: DataTable,
  parameters: {
    docs: {
      description: {
        component: [
          'Een tabel met getallen, als echte `table`: een lijst van dingen met elk een paar getallen. De eerste kolom heeft de rijkoppen, zoals een dag of een club, en de andere kolommen hebben getallen die recht onder elkaar staan.',
          'Het bijschrift (`caption`) zegt wat erin staat, maar alleen een schermlezer krijgt het: zet dus een kop boven de tabel, bijvoorbeeld in een kaart.',
          'Tussen twee cijferkolommen staat overal evenveel ruimte. Past een tabel niet, dan verbergt hij een kolom achter "Toon meer" (`DataTable.More`) en wordt hij niet krapper. Past de volle tabel dan nog niet, bijvoorbeeld na die knop, zonder JavaScript of met grote tekst, dan schuift hij opzij in zijn eigen vlak, ook met het toetsenbord. De pagina schuift niet. Staan alle kolommen er, dan breekt een naam in de eerste kolom alleen tussen woorden of bij een streepje, tenzij een woord breder is dan het vlak. Met grote tekst in een smal vlak, zoals letters van 200% op een telefoon, breekt de naam van een speler zonder vlag niet middenin, ook niet als hij breder is dan de kaart: de tabel schuift dan. Op papier schuift er niets en staan alle kolommen er; met JavaScript wordt een te brede tabel kleiner.',
          'Heeft een ranglijst al haar kolommen nodig, zoals een stand over veel seizoenen, kies dan `stickyColumns`: `#` en de namen blijven links staan en alleen de cijfers schuiven. Een cijfer zegt niets als je niet meer ziet over wie het gaat. Blijft er naast de namen te weinig ruimte over voor de cijfers, zoals met grote tekst op een telefoon, dan staat er niets vast en schuift de hele tabel. In zo’n tabel breekt een woord nooit middenin: de kolom is zo breed als het langste woord.',
          'Een seizoen, zoals 2025/26, breekt nergens af: de tabel houdt het zelf heel in een tekst van een rijkop of cel.',
          'Past een tabel met veel kolommen niet met hele woorden, geef een kolom dan uit `tableColumns`: de kop toont het pictogram, een schermlezer hoort het hele woord, en de pagina zet een legenda onder de tabel (`tableLegend`) met het pictogram en het woord. Een kolom die niet in `tableColumns` staat, kan een `abbreviation` hebben.',
          'Hoort een kolom bij de staafjes van een grafiek ernaast, geef haar kop dan een `marker`: het vierkantje van `BarChart.Swatch` dat voor de woorden staat, zoals in de legenda. Het is een versiering, dus de kop blijft de woorden zeggen.',
          'Elke tabel sorteert op zijn kolommen: de bezoeker zoekt een uiterste, zoals de meeste toeschouwers. Een klik sorteert, een tweede klik keert om en een derde zet de tabel terug in de volgorde van de pagina. Sorteren werkt met JavaScript; zonder blijft de tabel in de volgorde van `rows`.',
          'Een tabel gaat er alleen met een reden uit, met `sortable={false}`: een ranglijst, een lijst in twee tabellen, een tabel met een totaalrij of een gaprij, of een korte reeks in een eigen volgorde. Een tabel met een rangorde (`position`) zonder `sortablePlaces`, een totaalrij of een gaprij, of in een `DataTable.Group`, geeft een fout als hij niet `sortable={false}` zegt. Een kolom die geen volgorde heeft, zoals een kolom met alleen een koppeling, gaat er uit met `sortable: false`.',
          'Tekst sorteert met de Nederlandse regels en een lege cel staat achteraan. Geef een cel met een datum of een stand een `sortValue`, en een rij met een voorvoegsel een `sortHeader`, zodat "van Basten" onder de B staat.',
          'Sorteert een kolom op datum, zet dan `date` op de kolom en geef elke rij de datum als `2026-11-01`: als `sortValue` van de cel, of als `sortHeader` voor de eerste kolom. De eerste klik zet de oudste bovenaan, en de schermlezer hoort "van oud naar nieuw" of "van nieuw naar oud" in plaats van "van A tot Z".',
          'Hoort er uitleg bij één rij of waarde, zoals "Eerste divisie" bij een plek, geef de rij of de cel dan een `footnote` (in een tabel met tekst alleen de cel): in de tabel staat een sterretje, onder de legenda de uitleg, en een schermlezer hoort de uitleg bij de rij of de cel. Zo blijft de tabel smal.',
          'Is de rijkop alleen context, zoals een seizoen of een wedstrijd, zet dan `contextRowHeaders`: de rijkop staat dan in gewoon gewicht. Een naam als rijkop blijft halfvet.',
          'In een tabel is vet voor één ding: het kerngetal, de kolom met `key` of, in een tabel die sorteert, de kolom waarop de bezoeker sorteerde. Vet is nooit het enige teken.',
          'Een lange lijst die op elke kolom sorteert, kan rijnummers hebben (`rowNumbers`): ze tellen de rijen op het scherm en blijven bij de plek, niet bij de speler. Met `defaultSort` begint de tabel gesorteerd, ook zonder JavaScript, en geeft de derde klik die volgorde terug; een kolom met `startLow` begint met het kleinste getal. Een cel met `missing` is een rustig streepje met een verborgen woord, dat bij het sorteren achteraan staat.',
          'Heeft de tabel zo veel kolommen dat een telefoon ze niet allemaal toont, deel ze dan in groepen (`groups`): waar het blok te smal is, kiest een rij knoppen welke groep er staat, en de legenda volgt de keuze.',
          'Met `appearance="text"` is het een tabel met tekst, zoals een lijst van wedstrijden. De stand van de competitie heeft een eigen component, `StandingsTable`.',
          "Heeft een kolom van zo'n tabel getallen, zoals punten, aantallen of een gemiddelde, zet dan `numeric` op de kolom: de kop en de cijfers staan dan rechts, onder elkaar. Niet voor een datum, een seizoen, een uitslag of tekst met een getal erin.",
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Weergave/DataTable',
})

// Made-up numbers: a few days, and a path that is far too long for a phone.
const days: DataTableRow[] = [
  { cells: [1204, 3519], header: 'ma 26 okt 2026' },
  { cells: [48, 120], header: 'zo 25 okt 2026' },
  { cells: [0, 0], header: 'za 24 okt 2026' },
  { cells: [64, 211], header: 'vr 23 okt 2026' },
]

const pages: DataTableRow[] = [
  { cells: [2000], header: '/' },
  { cells: [310], header: '/podcasts' },
  { cells: [12], header: '/redactie/een-heel-lang-pad/dat-de-pagina-niet-breder-mag-maken/zonder-spaties' },
]

const clubs: DataTableRow[] = [
  { cells: [4, 2, 1, 1, 7, '+2'], header: 'Testclub', href: '#testclub' },
  { cells: [3, 0, 1, 2, 1, '−4'], header: 'FC Voorbeeld', href: '#fc-voorbeeld' },
  { cells: [1, 1, 0, 0, 3, '+2'], header: 'Proefstad SV', href: '#proefstad-sv' },
]

/**
 * The block round a table scrolls sideways only. A block that can scroll up or down, if only by
 * a pixel, catches the swipe that was meant for the page.
 */
const expectNoScrollUpOrDown = async (block: HTMLElement) => {
  await expect(block).toHaveClass('hf-table-scroll')
  await expect(getComputedStyle(block).overflowY).toBe('hidden')
  await expect(block.scrollHeight).toBe(block.clientHeight)
}

const renderSortable = (maxInlineSize: string) => (args: DataTableProps) => (
  <div style={{ maxInlineSize }}>
    <Card aria-labelledby="sorteerbaar-kop">
      <Heading id="sorteerbaar-kop" level={2}>
        Alle tegenstanders
      </Heading>
      <DataTable {...args} />
      <Text appearance="meta">{clubLegend}</Text>
    </Card>
  </div>
)

export const Default = meta.story({
  name: 'Tabel',
  render: renderSortable('40rem'),
})

const renderDays = (maxInlineSize: string) => () => (
  <div style={{ maxInlineSize }}>
    <Card aria-labelledby="dagen-kop">
      <Heading id="dagen-kop" level={2}>
        Per dag
      </Heading>
      <DataTable
        caption="Unieke bezoekers en paginaweergaven per dag, de nieuwste dag bovenaan"
        columns={['Dag', 'Unieke bezoekers', 'Weergaven']}
        rows={days}
      />
    </Card>
  </div>
)

const renderPages = (maxInlineSize: string) => () => (
  <div style={{ maxInlineSize }}>
    <Card aria-labelledby="paginas-kop">
      <Heading id="paginas-kop" level={2}>
        Meest bekeken pagina’s
      </Heading>
      <DataTable
        caption="De meest bekeken pagina’s, met het aantal weergaven"
        columns={['Pagina', 'Weergaven']}
        rows={pages}
      />
    </Card>
  </div>
)

export const Days = meta.story({
  name: 'Drie kolommen',
  render: renderDays('40rem'),
})

const results: DataTableRow[] = [
  { cells: [8, 5, 2, 1, 17], header: 'Wij scoren eerst' },
  { cells: [4, 1, 1, 2, 4], header: 'De tegenstander scoort eerst' },
]

const renderAbbreviations = () => (
  <div style={{ maxInlineSize: '20rem' }}>
    <Card aria-labelledby="pictogrammen-kop">
      <Heading id="afkortingen-kop" level={2}>
        Na het eerste doelpunt
      </Heading>
      <DataTable
        caption="Wat er gebeurt na het eerste doelpunt"
        columns={['Eerste doelpunt', ...flowColumns]}
        legend={tableLegend(flowColumns)}
        rows={results}
      />
    </Card>
  </div>
)

export const Abbreviations = meta.story({
  name: 'Kolommen met een pictogram',
  render: renderAbbreviations,
})

export const ColumnsWithSwatch = meta.story({
  name: 'Kolommen met het vierkantje van een grafiek',
  render: () => (
    <div style={{ maxInlineSize: '20rem' }}>
      <Card aria-labelledby="vierkantje-kop">
        <Heading id="vierkantje-kop" level={2}>
          Doelpunten in een wedstrijd
        </Heading>
        <DataTable
          caption="Aantal wedstrijden met 0, 1 of 2 doelpunten gemaakt en gekregen"
          columns={[
            'Doelpunten',
            { marker: <BarChart.Swatch tone="plain" />, name: 'Gemaakt' },
            { marker: <BarChart.Swatch tone="negative" />, name: 'Gekregen' },
          ]}
          rows={[
            { cells: [7, 9], header: '0' },
            { cells: [10, 12], header: '1' },
            { cells: [9, 8], header: '2' },
          ]}
          sortable={false}
        />
      </Card>
    </div>
  ),
})

const shortResults: DataTableRow[] = [
  { cells: [3, 1, 1, 1, 4], header: 'Voor' },
  { cells: [2, 0, 1, 1, 1], header: 'Gelijk' },
  { cells: [1, 0, 0, 1, 0], header: 'Achter' },
]

const renderStacked = () => (
  <div style={{ maxInlineSize: '28rem' }}>
    <Card aria-labelledby="onder-elkaar-kop">
      <Heading id="onder-elkaar-kop" level={2}>
        Hoe de wedstrijden verlopen
      </Heading>
      <DataTable
        caption="Wat er gebeurt na het eerste doelpunt"
        columns={['Eerste doelpunt', ...flowColumns]}
        rows={results}
      />
      <DataTable
        caption="Wat er gebeurt bij de rust"
        columns={['Bij de rust', ...flowColumns]}
        legend={tableLegend(flowColumns)}
        rows={shortResults}
      />
    </Card>
  </div>
)

export const StackedTables = meta.story({
  name: 'Twee tabellen onder elkaar',
  render: renderStacked,
})

export const ThreeTables = meta.story({
  name: 'Drie tabellen van uitslagen, met een lege plek',
  render: () => (
    <Card>
      <DataTable.Group rowLength={7}>
        <DataTable
          caption="Winst, 4 keer"
          columns={['Winst', { hidden: true, name: 'keer' }]}
          rows={[
            { cells: ['3×'], header: '3–1', href: '#' },
            { cells: ['1×'], header: '2–0', href: '#' },
          ]}
          sortable={false}
        />
        {/* No match ended level: its place stays empty, so Verlies stays on the right. */}
        <DataTable.EmptyPlace />
        <DataTable
          caption="Verlies, 3 keer"
          columns={['Verlies', { hidden: true, name: 'keer' }]}
          rows={[
            { cells: ['2×'], header: '2–4', href: '#' },
            { cells: ['1×'], header: '0–2', href: '#' },
          ]}
          sortable={false}
        />
      </DataTable.Group>
    </Card>
  ),
})

export const ThreeTablesWithOthers = meta.story({
  name: 'Drie tabellen met de andere rijen in woorden',
  render: () => (
    <Card>
      <DataTable.Group rowLength={7}>
        <DataTable
          caption="Winst, 11 keer"
          columns={['Winst', { hidden: true, name: 'keer' }]}
          others="en 8 andere uitslagen, elk 1×"
          rows={[{ cells: ['3×'], header: '1–0', href: '#' }]}
          sortable={false}
        />
        <DataTable
          caption="Gelijk, 4 keer"
          columns={['Gelijk', { hidden: true, name: 'keer' }]}
          rows={[{ cells: ['4×'], header: '2–2', href: '#' }]}
          sortable={false}
        />
        <DataTable
          caption="Verlies, 8 keer"
          columns={['Verlies', { hidden: true, name: 'keer' }]}
          others="8 uitslagen, elk 1×"
          rows={[]}
          sortable={false}
        />
      </DataTable.Group>
    </Card>
  ),
})

export const LongRowHeader = meta.story({
  name: 'Een lange rijkop breekt af',
  render: renderPages('20rem'),
})

const scoring: DataTableRow[] = [
  { cells: [10, 20], header: 'Precies goed' },
  { cells: [5, 10], header: 'Uitslag goed' },
  { cells: [2, 5], header: 'Eén doelpuntental goed' },
]

export const NarrowColumn = meta.story({
  name: 'Een smalle kolom breekt de rijkop op spaties',
  render: () => (
    <div style={{ maxInlineSize: '16rem' }}>
      <DataTable
        caption="Wat een voorspelling oplevert"
        columns={['Onderdeel', 'Rust', 'Eind']}
        rows={scoring}
        sortable={false}
      />
    </div>
  ),
})

export const ShortRowHeaders = meta.story({
  name: 'Een korte rijkop op een smal blok',
  parameters: {
    docs: {
      description: {
        story:
          'Een rij met een `abbreviation` toont die waar de tabel weinig ruimte heeft, zoals `ma` voor maandag. Een schermlezer hoort altijd het hele woord.',
      },
    },
  },
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready

    await expect(canvasElement.querySelector('.hf-data-table-row-short')).toBeVisible()
    await expect(canvas.getByRole('rowheader', { name: 'woensdag' })).toBeInTheDocument()
  },
  render: () => (
    <div style={{ maxInlineSize: '16rem' }}>
      <DataTable
        caption="Wedstrijden per dag van de week"
        columns={['Dag', 'gewonnen', 'gelijk', 'verloren']}
        rows={[
          { abbreviation: 'wo', cells: [12, 5, 7], header: 'woensdag' },
          { abbreviation: 'za', cells: [118, 64, 71], header: 'zaterdag' },
        ]}
        sortable={false}
      />
    </div>
  ),
})

export const Footnotes = meta.story({
  name: 'Uitleg bij een rij als voetnoot',
  parameters: {
    docs: {
      description: {
        story:
          'Een voetnoot staat onder de legenda, met witruimte ertussen, in dezelfde stijl. Dezelfde tekst bij meer rijen of cellen is één voetnoot, en een tweede tekst krijgt twee sterretjes. Zonder voetnoot in de rijen staat er niets.',
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('rowheader', { name: /^Play-offs ?, Wedstrijden om een plek in Europa$/ }),
    ).toBeVisible()
    await expect(canvas.getByRole('table')).toHaveAccessibleDescription(/Wedstrijden om een plek in Europa/)
  },
  render: () => (
    <DataTable
      caption="Wedstrijden en onze plek per onderdeel"
      columns={['Onderdeel', tableColumns.played, 'Plek']}
      legend={tableLegend([tableColumns.played])}
      rows={[
        { cells: [34, { footnote: 'Eerste divisie', sortValue: 3, text: '3' }], header: 'Competitie' },
        { cells: [6, '–'], footnote: 'Wedstrijden om een plek in Europa', header: 'Play-offs' },
      ]}
      sortable={false}
    />
  ),
})

export const FootnoteInText = meta.story({
  name: 'Een voetnoot in een tabel met tekst',
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('table')).toHaveAccessibleDescription(/niet alle doelpuntenmakers/)
    // The link of a season says where it goes, with hidden text before the season.
    await expect(canvas.getAllByRole('link')[0]).toHaveTextContent('Doelpunten van 2001/02')
  },
  render: () => (
    <DataTable
      appearance="text"
      caption="De clubtopscorer per seizoen"
      columns={[{ date: true, name: 'Seizoen' }, 'Speler', { ...tableColumns.goals, numeric: true }]}
      rows={[
        {
          cells: ['Proefman', { content: 17, sortValue: 17 }],
          header: '2001/02',
          href: '#2001-02',
          linkPrefix: 'Doelpunten van',
        },
        {
          cells: [
            'Testdorp',
            { content: 9, footnote: 'Van dit seizoen kennen we niet alle doelpuntenmakers.', sortValue: 9 },
          ],
          header: '2000/01',
          href: '#2000-01',
          linkPrefix: 'Doelpunten van',
        },
      ]}
    />
  ),
})

export const Links = meta.story({
  name: 'Rijen met een link',
  render: () => (
    <div style={{ maxInlineSize: '20rem' }}>
      <Card aria-labelledby="clubs-kop">
        <Heading id="clubs-kop" level={2}>
          Tegenstanders
        </Heading>
        <DataTable
          caption="De tegenstanders van sc Heerenveen met onze uitslagen tegen elk"
          columns={['Club', ...clubColumns]}
          rows={clubs}
        />
        <Text appearance="meta">{clubLegend}</Text>
      </Card>
    </div>
  ),
})

const seasonColumns = [tableColumns.played, tableColumns.started, tableColumns.goals, tableColumns.assists]

export const ContextRowHeaders = meta.story({
  name: 'Rijkop als context',
  parameters: {
    docs: {
      description: {
        story:
          'Is de rijkop alleen context, zoals een seizoen, dan staat hij met `contextRowHeaders` in gewoon gewicht en valt het kerngetal op.',
      },
    },
  },
  play: async ({ canvas }) => {
    const [header] = canvas.getAllByRole('rowheader')

    await expect(getComputedStyle(header!).fontWeight).toBe('400')
  },
  render: () => (
    <div style={{ maxInlineSize: '20rem' }}>
      <Card aria-labelledby="context-kop">
        <Heading id="context-kop" level={2}>
          Cijfer per seizoen
        </Heading>
        <DataTable
          caption="Het gemiddelde cijfer van een speler per seizoen, het nieuwste seizoen eerst"
          columns={['Seizoen', 'Wedstrijden', { key: true, name: 'Gemiddeld' }]}
          contextRowHeaders
          rows={[
            { cells: [28, '7,4'], header: '2025/26' },
            { cells: [30, '6,8'], header: '2024/25' },
          ]}
          // The seasons stand in their own order, by year.
          sortable={false}
        />
      </Card>
    </div>
  ),
})

export const SeasonsWithTotal = meta.story({
  name: 'Seizoenen met een totaal',
  parameters: {
    docs: { description: { story: 'Een totaalrij blijft onderaan staan, dus deze tabel sorteert niet.' } },
  },
  render: () => (
    <div style={{ maxInlineSize: '20rem' }}>
      <Card aria-labelledby="seizoenen-kop">
        <Heading id="seizoenen-kop" level={2}>
          Per seizoen
        </Heading>
        <DataTable
          caption="De cijfers van een speler per seizoen, het nieuwste seizoen eerst, met het totaal onderaan"
          columns={['Seizoen', ...seasonColumns]}
          legend={tableLegend(seasonColumns)}
          rows={[
            { aside: 'nr. 35', cells: [28, 24, 9, 4], header: '2025/26', href: '/spelers/2025-26' },
            { cells: [30, 26, 12, '–'], header: '2024/25', href: '/spelers/2024-25' },
            { cells: [58, 50, 21, 4], header: 'Totaal', total: true },
          ]}
          // The total stays at the bottom, so the table does not sort.
          sortable={false}
        />
      </Card>
    </div>
  ),
})

export const SeasonsWithGap = meta.story({
  name: 'Seizoenen met een onderbreking',
  parameters: {
    docs: { description: { story: 'Een gaprij blijft op zijn plek staan, dus deze tabel sorteert niet.' } },
  },
  render: () => (
    <div style={{ maxInlineSize: '20rem' }}>
      <Card aria-labelledby="onderbreking-kop">
        <Heading id="onderbreking-kop" level={2}>
          Per seizoen
        </Heading>
        <DataTable
          caption="De cijfers van een speler per seizoen, het nieuwste seizoen eerst, met het totaal onderaan"
          columns={['Seizoen', ...seasonColumns]}
          rows={[
            { cells: [28, 24, 9, 4], header: '2025/26', href: '/spelers/2025-26' },
            { cells: [], gap: true, header: 'niet bij sc Heerenveen' },
            { cells: [30, 26, 12, '–'], header: '2022/23', href: '/spelers/2022-23' },
            { cells: [58, 50, 21, 4], header: 'Totaal', total: true },
          ]}
          // The gap stays where it is, so the table does not sort.
          sortable={false}
        />
      </Card>
    </div>
  ),
})

const standingColumns = [
  'Club',
  { abbreviation: 'G', name: 'gespeeld' },
  { abbreviation: 'DS', name: 'doelsaldo' },
  { abbreviation: 'P', key: true, name: 'punten' },
]

export const StandingStretchNear = meta.story({
  name: 'Stuk van de stand, met weinig clubs ertussen',
  render: () => (
    <div style={{ maxInlineSize: '20rem' }}>
      <Card aria-labelledby="stand-dichtbij-kop">
        <Heading id="stand-dichtbij-kop" level={2}>
          Stand
        </Heading>
        <Text appearance="meta">Na speelronde 12</Text>
        <DataTable
          caption="Stand, na speelronde 12"
          columns={standingColumns}
          rows={[
            { cells: [12, '+8', 21], header: 'Demo Boys', highlight: true, note: 'onze club', position: 6 },
            { cells: [12, '0', 20], header: 'Proefstad SV', position: 7 },
            { cells: [12, '−3', 17], header: 'Voorbeeld United', position: 8 },
            { cells: [12, '+1', 15], header: 'Testdorp FC', highlight: true, note: 'de tegenstander', position: 9 },
          ]}
          // A stretch of the league table is in the order of the places, so it does not sort.
          sortable={false}
        />
        <Text>We staan drie plekken en zes punten boven Testdorp FC.</Text>
      </Card>
    </div>
  ),
})

export const StandingStretchFar = meta.story({
  name: 'Stuk van de stand, met veel clubs ertussen',
  render: () => (
    <div style={{ maxInlineSize: '20rem' }}>
      <Card aria-labelledby="stand-ver-kop">
        <Heading id="stand-ver-kop" level={2}>
          Stand
        </Heading>
        <Text appearance="meta">Na speelronde 12</Text>
        <DataTable
          caption="Stand, na speelronde 12"
          columns={standingColumns}
          rows={[
            { cells: [12, '+8', 23], header: 'Nepstad Rangers', position: 5 },
            { cells: [12, '+8', 21], header: 'Demo Boys', highlight: true, note: 'onze club', position: 6 },
            { cells: [12, '0', 20], header: 'Proefstad SV', position: 7 },
            {
              cells: [],
              display: '9 clubs ertussen',
              gap: true,
              header: '9 clubs ertussen',
            },
            { cells: [12, '−9', 9], header: 'Oefenveld AFC', position: 17 },
            { cells: [12, '−29', 3], header: 'Testdorp FC', highlight: true, note: 'de tegenstander', position: 18 },
          ]}
          // A stretch of the league table is in the order of the places, so it does not sort.
          sortable={false}
        />
        <Text>We staan twaalf plekken en achttien punten boven Testdorp FC.</Text>
      </Card>
    </div>
  ),
})

export const NamesWithPeriods = meta.story({
  name: 'Namen met een tweede regel',
  render: () => (
    <div style={{ maxInlineSize: '20rem' }}>
      <Card aria-labelledby="trainers-kop">
        <Heading id="trainers-kop" level={2}>
          Resultaten per hoofdtrainer
        </Heading>
        <DataTable
          caption="De resultaten per hoofdtrainer, de nieuwste eerst"
          columns={[
            'Hoofdtrainer',
            tableColumns.played,
            tableColumns.won,
            { ...tableColumns.pointsPerMatch, key: true },
          ]}
          rows={[
            {
              cells: [14, 6, '1,71'],
              display: <PlayerName givenName="Robin" surname="Veldman" />,
              header: 'Robin Veldman, mrt 2025 – nu',
              secondary: 'mrt 2025 – nu',
            },
            {
              cells: [2, 1, '1,50'],
              display: <PlayerName givenName="Kees" surname="van Wonderen" />,
              header: 'Kees van Wonderen, jul 2022 – jun 2024',
              secondary: 'jul 2022 – jun 2024',
            },
          ]}
        />
      </Card>
    </div>
  ),
})

export const Ranked = meta.story({
  name: 'Met de plaats in de ranglijst',
  parameters: {
    docs: {
      description: {
        story:
          'Een ranglijst heeft de volgorde als antwoord, en het bijschrift zegt in welke richting. Hij sorteert dus niet.',
      },
    },
  },
  render: () => (
    <div style={{ maxInlineSize: '20rem' }}>
      <Card aria-labelledby="ranglijst-kop" surface="soft">
        <Heading id="ranglijst-kop" level={2}>
          Punten per wedstrijd
        </Heading>
        <DataTable
          caption="De drie clubs waartegen we gemiddeld de meeste punten per wedstrijd halen, van hoog naar laag"
          columns={['Club', { ...tableColumns.pointsPerMatch, key: true }, tableColumns.played]}
          legend={tableLegend([tableColumns.pointsPerMatch, tableColumns.played])}
          rows={[
            { cells: ['2,43', 14], header: 'Testclub', href: '#club', position: 1 },
            { cells: ['2,10', 10], header: 'Nepclub ’s-Gravenvoorbeeld', href: '#club', position: 2 },
            { cells: ['1,88', 8], header: 'FC Voorbeeld', href: '#club', position: 3 },
          ]}
          // The order is the answer of a ranking, so it does not sort.
          sortable={false}
        />
      </Card>
    </div>
  ),
})

const moreColumns: DataTableProps['columns'] = [
  'Club',
  ...clubColumns.map((column) => ({
    ...column,
    key: column.icon === 'points',
    more: column.icon === 'won' || column.icon === 'drawn' || column.icon === 'lost',
  })),
]
const moreLegend = tableLegend(
  clubColumns.map((column) => ({
    ...column,
    more: column.icon === 'won' || column.icon === 'drawn' || column.icon === 'lost',
  })),
)

export const RankedSortable = meta.story({
  name: 'Met plaatsen die mee sorteren',
  parameters: {
    docs: {
      description: {
        story:
          'Met `sortablePlaces` sorteert een ranglijst wel. Elke rij houdt haar plaats, dus `#` zegt waar ze in de ranglijst staat. Zolang de tabel gesorteerd is, staat er bij een gedeelde plaats het nummer en geen ⋮.',
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('gedeeld 2')).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: 'Jaren' }))
    await expect(canvas.queryByText('gedeeld 2')).not.toBeInTheDocument()
  },
  render: () => (
    <Card aria-label="Scheidsrechters">
      <DataTable
        caption="Scheidsrechters op aantal wedstrijden"
        columns={['Scheidsrechter', { date: true, name: 'Jaren', text: true }, { ...tableColumns.played, key: true }]}
        legend={tableLegend([tableColumns.played])}
        rows={[
          { cells: ['2001–2019', 41], header: 'Test Fluiter', position: 1 },
          { cells: ['2010–2015', 12], header: 'Proef Arbiter', position: 2 },
          { cells: ['1993–1999', 12], header: 'Demo Vlag', position: 2 },
        ]}
        sortablePlaces
      />
    </Card>
  ),
})

export const WithoutButton = meta.story({
  name: 'Kolommen weg zonder knop',
  parameters: {
    docs: {
      description: {
        story:
          'Met `button={false}` op `DataTable.More` zijn de kolommen op een smal blok gewoon weg, ook zonder JavaScript. Kies dit alleen als een eigen pagina de hele tabel heeft.',
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: 'Toon meer' })).not.toBeInTheDocument()
    await expect(canvas.getAllByRole('columnheader')).toHaveLength(4)
  },
  render: () => (
    <div style={{ maxInlineSize: '21rem' }}>
      <Card aria-label="Tegenstanders">
        <DataTable.More button={false}>
          <DataTable
            caption="De tegenstanders van sc Heerenveen"
            columns={moreColumns}
            legend={moreLegend}
            rows={manyClubs}
            sortable={false}
          />
        </DataTable.More>
      </Card>
    </div>
  ),
})

const renderMore = (maxInlineSize: string, id: string, title: string) => (
  <div style={{ maxInlineSize }}>
    <Card aria-labelledby={id}>
      <Heading id={id} level={2}>
        {title}
      </Heading>
      <DataTable.More>
        <DataTable
          caption="De tegenstanders van sc Heerenveen"
          columns={moreColumns}
          legend={moreLegend}
          rows={manyClubs}
        />
      </DataTable.More>
    </Card>
  </div>
)

export const MoreColumns = meta.story({
  name: 'Kolommen achter een knop',
  parameters: {
    docs: {
      description: {
        story:
          'Waar het blok smal is, zoals op een telefoon, staan winst, gelijk en verlies achter de knop Toon meer, en de legenda gaat mee. De pijl op de knop wijst opzij, want de tabel wordt breder. Bij Toon meer wijst hij naar het begin van de regel, de kant waarop de tabel groeit, en bij Toon minder naar het einde. Waar het blok breed genoeg is, staan alle kolommen er en is er geen knop. De ruimte is die van het blok zelf, niet die van het venster.',
      },
    },
  },
  play: async ({ canvas }) => {
    const narrow = within(canvas.getAllByRole('table')[0]?.closest('.hf-data-table-more') as HTMLElement)

    await expect(narrow.getByRole('button', { name: 'Toon meer' })).toHaveAttribute('aria-expanded', 'false')
    await expect(narrow.getAllByRole('columnheader')).toHaveLength(4)
    await userEvent.click(narrow.getByRole('button', { name: 'Toon meer' }))
    await expect(narrow.getByRole('button', { name: 'Toon minder' })).toHaveAttribute('aria-expanded', 'true')
    await expect(narrow.getAllByRole('columnheader')).toHaveLength(7)
  },
  render: () => (
    <>
      {renderMore('21rem', 'meer-smal', 'Alle tegenstanders, smal')}
      {renderMore('21rem', 'meer-dicht', 'Alle tegenstanders, nog dicht')}
      {renderMore('40rem', 'meer-breed', 'Alle tegenstanders, breed')}
    </>
  ),
})

// A goalkeeper over many seasons: the minutes go behind the button first, then the yellow
// cards.
const stepColumns = [
  'Seizoen',
  tableColumns.played,
  { ...tableColumns.minutes, more: 'narrow' as const },
  tableColumns.cleanSheets,
  tableColumns.conceded,
  { ...tableColumns.yellow, more: 'narrowest' as const },
  { ...tableColumns.red, more: true },
]
const stepLegend = tableLegend(stepColumns.slice(1) as (typeof tableColumns)[keyof typeof tableColumns][])

const renderSteps = (maxInlineSize: string, id: string, title: string, fixed = false) => (
  <div style={fixed ? { inlineSize: maxInlineSize } : { maxInlineSize }}>
    <Card aria-labelledby={id}>
      <Heading id={id} level={2}>
        {title}
      </Heading>
      <DataTable.More about={`kolommen van ${title}`}>
        <DataTable
          caption={`${title}: de cijfers van een doelman per seizoen`}
          columns={stepColumns}
          legend={
            <>{stepLegend} Nul en tegendoelpunten tellen alleen de wedstrijden die hij van begin tot eind speelde.</>
          }
          rows={[
            { aside: 'nr. 1', cells: [34, 3060, 12, 41, 3, 0], header: '2025/26', href: '#' },
            { aside: 'nr. 1', cells: [33, 2970, 10, 38, 2, 1], header: '2024/25', href: '#' },
            { cells: [188, 16830, 61, 240, 12, 2], header: 'Totaal', total: true },
          ]}
          sortable={false}
        />
      </DataTable.More>
    </Card>
  </div>
)

export const MoreColumnsSteps = meta.story({
  name: 'Kolommen die een voor een achter de knop gaan',
  parameters: {
    docs: {
      description: {
        story:
          'Een kolom met `more: "narrow"` of `more: "narrowest"` gaat pas achter de knop waar het blok nog smaller is dan waar `more: true` ingaat, zodat een tabel die te breed is een kolom per keer verliest, en niet meer dan nodig. Eerst gaat rood, dan de minuten en dan geel. De legenda volgt de kolommen, en de zin eronder begint op een eigen regel.',
      },
    },
  },
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready

    // The columns that show at each width, from wide to narrow.
    const shown = {
      'stappen-15': ['gespeeld', 'de nul', 'tegendoelpunten'],
      'stappen-19': ['gespeeld', 'de nul', 'tegendoelpunten', 'geel'],
      'stappen-23': ['gespeeld', 'minuten', 'de nul', 'tegendoelpunten', 'geel'],
      'stappen-25': ['gespeeld', 'minuten', 'de nul', 'tegendoelpunten', 'geel', 'rood'],
    }

    for (const [id, names] of Object.entries(shown)) {
      const card = within(canvasElement.querySelector<HTMLElement>(`[aria-labelledby="${id}"]`)!)
      const heads = card.getAllByRole('columnheader').map((head) => head.textContent)

      await expect(heads, id).toEqual(['Seizoen', ...names])

      // Nothing scrolls: the table fits its block at every step.
      const block = card.getByRole('table').closest<HTMLElement>('.hf-table-scroll')!
      await expect(block.scrollWidth, id).toBeLessThanOrEqual(block.clientWidth)

      // The legend has the items of the columns that show, and the sentence starts under it.
      const legend = block.parentElement!.querySelector<HTMLElement>('.hf-table-legend')!
      const items = [...legend.querySelectorAll<HTMLElement>('.hf-table-legend-item')]
      await expect(
        items.filter((item) => item.offsetParent !== null).map((item) => item.textContent?.trim()),
        id,
      ).toEqual(names)
      const sentence = document.createRange()
      sentence.selectNodeContents(legend.nextSibling!)
      await expect(sentence.getClientRects()[0]!.top, id).toBeGreaterThanOrEqual(
        legend.getBoundingClientRect().bottom - 1,
      )
    }

    // The button shows the rest: all columns again.
    const narrowest = within(canvasElement.querySelector<HTMLElement>('[aria-labelledby="stappen-15"]')!)
    await userEvent.click(narrowest.getByRole('button', { name: /^Toon meer/ }))
    await expect(narrowest.getAllByRole('columnheader')).toHaveLength(7)
    await userEvent.click(narrowest.getByRole('button', { name: /^Toon minder/ }))
    await expect(narrowest.getAllByRole('columnheader')).toHaveLength(4)
    await expect(canvas.getAllByRole('table')).toHaveLength(4)
  },
  render: () => (
    <>
      {renderSteps('30rem', 'stappen-25', 'Breed, geen knop')}
      {renderSteps('26rem', 'stappen-23', 'Smal')}
      {renderSteps('23rem', 'stappen-19', 'Smaller')}
      {renderSteps('20rem', 'stappen-15', 'Het smalst')}
    </>
  ),
})

export const MoreColumnsPhones = meta.story({
  name: 'Een doelman op een telefoon van 320 en van 390 pixels',
  parameters: {
    docs: {
      description: {
        story:
          'De kaart van een telefoon van 320 pixels en die van 390 pixels, op hun eigen breedte. Op de smalste staan alleen gespeeld, de nul en tegendoelpunten, op de andere ook geel, en de minuten staan achter de knop. De tabel past op beide zonder opzij te schuiven.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    await document.fonts.ready

    for (const [id, names] of Object.entries({
      'telefoon-320': ['gespeeld', 'de nul', 'tegendoelpunten'],
      'telefoon-390': ['gespeeld', 'de nul', 'tegendoelpunten', 'geel'],
    })) {
      const card = within(canvasElement.querySelector<HTMLElement>(`[aria-labelledby="${id}"]`)!)
      const block = card.getByRole('table').closest<HTMLElement>('.hf-table-scroll')!

      await expect(
        card.getAllByRole('columnheader').map((head) => head.textContent),
        id,
      ).toEqual(['Seizoen', ...names])
      await expect(block.scrollWidth, id).toBeLessThanOrEqual(block.clientWidth)
    }
  },
  render: () => (
    <>
      {renderSteps('18rem', 'telefoon-320', 'Telefoon van 320 pixels', true)}
      {renderSteps('22.4rem', 'telefoon-390', 'Telefoon van 390 pixels', true)}
    </>
  ),
})

// Columns that only go on a narrow block, and none that goes with `more: true`.
const laterColumns = ['Seizoen', { more: 'narrowest' as const, name: 'Spelers' }, 'Leeftijd']
const laterRows = [
  { cells: [24, '25,1'], header: '2025/26' },
  { cells: [26, '24,8'], header: '2024/25' },
]

const laterTable = (title: string) => (
  <DataTable caption={`${title}: de leeftijd van de selectie`} columns={laterColumns} rows={laterRows} />
)

const renderLater = (inlineSize: string, id: string, title: string, children?: ReactNode, beside = false) => (
  <div data-later={id} style={{ inlineSize }}>
    <DataTable.More about={`kolommen van ${title}`} beside={beside}>
      {children ?? laterTable(title)}
    </DataTable.More>
  </div>
)

export const MoreColumnsOnlyLater = meta.story({
  name: 'Een kolom die alleen op een smaller blok weggaat',
  parameters: {
    docs: {
      description: {
        story:
          'Heeft een tabel alleen kolommen met `more: "narrowest"` of `more: "narrow"`, dan is er geen knop op een blok waar die kolommen er nog staan. De knop verschijnt pas waar een kolom verborgen is, ook in een uitklapper en boven twee tabellen naast elkaar. Na "Toon meer" blijft "Toon minder" staan.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    await document.fonts.ready

    const block = (id: string) => within(canvasElement.querySelector<HTMLElement>(`[data-later="${id}"]`)!)

    for (const id of ['breed', 'uitklapper-breed', 'twee-breed']) {
      await expect(block(id).queryByRole('button', { name: /^Toon m/u }), id).toBeNull()
      await expect(block(id).getAllByRole('columnheader', { name: 'Spelers' }), id).not.toHaveLength(0)
    }

    for (const id of ['smal', 'uitklapper-smal', 'twee-smal']) {
      const card = block(id)

      await expect(card.queryByRole('columnheader', { name: 'Spelers' }), id).toBeNull()
      await userEvent.click(card.getByRole('button', { name: /^Toon meer/u }))
      await expect(card.getAllByRole('columnheader', { name: 'Spelers' }), id).not.toHaveLength(0)
      await userEvent.click(card.getByRole('button', { name: /^Toon minder/u }))
      await expect(card.queryByRole('columnheader', { name: 'Spelers' }), id).toBeNull()
    }
  },
  render: () => (
    <>
      {renderLater('22rem', 'breed', 'Zonder knop')}
      {renderLater('16rem', 'smal', 'Met knop')}
      {renderLater(
        '22rem',
        'uitklapper-breed',
        'Uitklapper zonder knop',
        <Disclosure open summary="Leeftijd per seizoen">
          {laterTable('Uitklapper zonder knop')}
        </Disclosure>,
      )}
      {renderLater(
        '16rem',
        'uitklapper-smal',
        'Uitklapper met knop',
        <Disclosure open summary="Leeftijd per seizoen">
          {laterTable('Uitklapper met knop')}
        </Disclosure>,
      )}
      {renderLater(
        '22rem',
        'twee-breed',
        'Twee tabellen zonder knop',
        <>
          {laterTable('Thuis, breed')}
          {laterTable('Uit, breed')}
        </>,
        true,
      )}
      {renderLater(
        '16rem',
        'twee-smal',
        'Twee tabellen met knop',
        <>
          {laterTable('Thuis, smal')}
          {laterTable('Uit, smal')}
        </>,
        true,
      )}
    </>
  ),
})

const renderBeside = (maxInlineSize: string, id: string, title: string) => (
  <div style={{ maxInlineSize }}>
    <Card aria-labelledby={id}>
      <Heading id={id} level={2}>
        {title}
      </Heading>
      <DataTable.More about={`kolommen van ${title}`} beside>
        <DataTable
          caption={`${title}: wat er gebeurt na het eerste doelpunt`}
          columns={['Eerste doelpunt', ...besideColumns]}
          rows={[
            { cells: [15, 10, 3, 2, 33], header: 'Wij' },
            { cells: [17, 4, 5, 8, 17], header: 'Zij' },
          ]}
          sortable={false}
        />
        <DataTable
          caption={`${title}: wat er gebeurt na de stand bij de rust`}
          columns={['Stand bij de rust', ...besideColumns]}
          legend={tableLegend(besideColumns)}
          rows={[
            { cells: [12, 9, 3, 0, 30], header: 'Voor' },
            { cells: [12, 4, 4, 4, 16], header: 'Gelijk' },
            { cells: [10, 1, 2, 7, 5], header: 'Achter' },
          ]}
          sortable={false}
        />
      </DataTable.More>
    </Card>
  </div>
)

export const Beside = meta.story({
  name: 'Twee tabellen naast elkaar',
  parameters: {
    docs: {
      description: {
        story:
          'Met `beside` staan twee tabellen met dezelfde kolommen naast elkaar waar het blok breed genoeg is voor allebei, met de legenda onder beide. Is het blok smaller, dan staan de tabellen onder elkaar, in de volgorde van de code. De ene knop Toon meer blijft voor allebei. Houd de namen van de rijen kort, want elke tabel krijgt de helft van het blok.',
      },
    },
  },
  play: async ({ canvas }) => {
    const [wide, narrow] = canvas
      .getAllByRole('table')
      .filter((_, index) => index % 2 === 0)
      .map((table) => table.closest('.hf-data-table-more') as HTMLElement)
    const topsOf = (block: HTMLElement) =>
      within(block)
        .getAllByRole('table')
        .map((table) => Math.round(table.getBoundingClientRect().top))

    const [wideFirst, wideSecond] = topsOf(wide!)
    const [narrowFirst, narrowSecond] = topsOf(narrow!)

    await expect(wideFirst).toBe(wideSecond)
    await expect(narrowSecond).toBeGreaterThan(narrowFirst!)
  },
  render: () => (
    <>
      {renderBeside('48rem', 'naast-breed', 'Hoe de wedstrijden verlopen, breed')}
      {renderBeside('21rem', 'naast-smal', 'Hoe de wedstrijden verlopen, smal')}
    </>
  ),
})

// Names with short words, long words and a hyphen. Go Ahead Eagles and Heerenveen are the
// measure: at most three lines, and one.
const longNames = ['Go Ahead Eagles', 'Heerenveen', 'Sint-Voorbeeldingen', 'Nepclub ’s-Gravenvoorbeeld']

// An address without a space, which is wider than the card.
const address = 'https://voorbeeld.example/eenheellangadreszonderspatiesdatnergenspast'

// Names with a word that is wider than the room a name column gets beside its figures.
const veryLongNames = ['Voorbeeldingervaart Boys', 'Nepclubvereniging Proefstad']

const longNameRows = (names: string[]): DataTableRow[] =>
  names.map((name, index) => {
    const { href, ...row } = club(name, [34 - index, 18, 9, 7, 1061 - index, 1004])

    // Alle tegenstanders shows a club as a name with a flag and a link, and the component of a
    // name breaks anywhere in other places.
    return { ...row, display: <PlayerName country="NL" givenName={name} href={href} surname="" /> }
  })

// The image of a card is a copy of it (CardShare) on a stage, widened before it is drawn.
const inImage = async (card: Element, check: (stage: HTMLElement, copy: HTMLElement) => Promise<void>) => {
  const copy = card.cloneNode(true) as HTMLElement
  const stage = document.createElement('div')

  keepOpenTables(card, copy)
  copy.classList.add('hf-card-share-copy')
  stage.className = 'hf-card-share-stage'
  stage.append(copy)
  card.after(stage)

  try {
    widenStage(stage)
    await check(stage, copy)
  } finally {
    stage.remove()
  }
}

export const MoreColumnsLongNames = meta.story({
  name: 'Een geopende tabel met lange namen',
  parameters: {
    docs: {
      description: {
        story:
          'Met alle kolommen, geopend, zonder JavaScript of in een brede kaart, breekt een naam in de eerste kolom alleen tussen woorden of bij een streepje. Past de tabel dan niet, dan schuift hij opzij in zijn eigen vlak. Alleen een woord dat langer is dan de kaart, zoals een adres, breekt nog middenin. Op de afbeelding van een kaart (de knop "Maak een afbeelding van …") breekt ook zo’n woord niet: de afbeelding wordt dan breder. Met grote letters op een smalle plek staat een naam die niet naast zijn vlag past eronder, zodat het woord de hele breedte krijgt.',
      },
    },
  },
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready

    // The image of a card that nobody opened keeps a name whole too, and gets wider for it.
    const [, unopened] = canvasElement.querySelectorAll('.hf-card')

    await inImage(unopened!, async (stage, copy) => {
      await expect(brokenWords(copy.querySelectorAll('tbody th'))).toEqual([])
      const block = copy.querySelector('.hf-table-scroll')!
      await expect(block.scrollWidth).toBeLessThanOrEqual(block.clientWidth)
      await expect(stage.offsetWidth).toBeGreaterThan(32 * 16)
    })

    for (const button of canvas.getAllByRole('button', { name: /^Toon meer/ })) {
      await userEvent.click(button)
    }

    const [names, wide] = [...canvasElement.querySelectorAll<HTMLElement>('.hf-table-scroll')] as [
      HTMLElement,
      HTMLElement,
    ]

    // Every word stays whole, and the table is wider than the card: its own block scrolls.
    for (const header of within(names).getAllByRole('rowheader')) {
      await expect(linesOfWords(header).filter(({ lines }) => lines > 1)).toEqual([])
    }

    await expect(names.scrollWidth).toBeGreaterThan(names.clientWidth)
    await waitFor(() => expect(names).toHaveAccessibleName('De tegenstanders van sc Heerenveen'))
    await expect(names).toHaveAttribute('tabindex', '0')
    await expect(within(names).getByRole('status')).toBeInTheDocument()
    await expectNoScrollUpOrDown(names)

    // The address does not fit the card, so it breaks, and its cell stays within the card.
    const long = within(wide).getByRole('rowheader')
    await expect(long.getBoundingClientRect().width).toBeLessThanOrEqual(wide.clientWidth)
    await expect(linesOfWords(long)[0]?.lines).toBeGreaterThan(1)

    // The page does not scroll sideways.
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth)

    // An image can't scroll, so with a table that was opened, as here, every word stays whole.
    await inImage(names.closest('.hf-card')!, async (_, copy) => {
      const block = copy.querySelector('.hf-table-scroll')!

      await expect(brokenWords(block.querySelectorAll('th, td'))).toEqual([])
      await expect(block.scrollWidth).toBeLessThanOrEqual(block.clientWidth)
    })

    // With normal letters the flag stays beside the name.
    const club = within(names).getByRole('rowheader', { name: /Heerenveen/ })
    const flag = () => club.querySelector('.hf-flag')!.getBoundingClientRect()
    const name = () => club.querySelector('.hf-player-name-text')!.getBoundingClientRect()
    await expect(name().left).toBeGreaterThanOrEqual(flag().right)

    // With letters of 200% in a card of 300 pixels, Heerenveen does not fit beside its flag. It
    // goes under the flag and stays whole.
    const frame = canvasElement.querySelector<HTMLElement>('[data-frame]')!
    const normalWidth = frame.style.maxInlineSize
    frame.style.maxInlineSize = '300px'
    document.documentElement.style.fontSize = '200%'

    try {
      await waitFor(() => expect(name().left).toBeLessThan(flag().right))
      await expect(linesOfWords(club).filter(({ lines }) => lines > 1)).toEqual([])
    } finally {
      document.documentElement.style.fontSize = ''
      frame.style.maxInlineSize = normalWidth
    }
  },
  render: () => (
    <div data-frame="" style={{ maxInlineSize: '20rem' }}>
      <Card aria-labelledby="meer-lange-namen">
        <Heading id="meer-lange-namen" level={2}>
          Alle tegenstanders
        </Heading>
        <DataTable.More about="kolommen van Alle tegenstanders">
          <DataTable
            caption="De tegenstanders van sc Heerenveen"
            columns={moreColumns}
            legend={moreLegend}
            rows={longNameRows(longNames)}
          />
        </DataTable.More>
      </Card>
      <Card aria-labelledby="meer-lang-adres">
        <Heading id="meer-lang-adres" level={2}>
          Een adres zonder spaties
        </Heading>
        <DataTable.More about="kolommen van Een adres zonder spaties">
          <DataTable
            caption="Een tegenstander met een adres als naam"
            columns={moreColumns}
            legend={moreLegend}
            rows={longNameRows([address])}
          />
        </DataTable.More>
      </Card>
    </div>
  ),
})

export const NamesWithoutButton = meta.story({
  name: 'Lange namen zonder knop',
  parameters: {
    docs: {
      description: {
        story:
          'Ook zonder knop breekt een naam alleen tussen woorden of bij een streepje: in een brede kaart die al haar kolommen toont, en in een tabel zonder "Toon meer" bij een rijkop met een link of met de naam van een speler of land. Een rijkop met alleen tekst, zoals een onderdeel, breekt in zo’n tabel nog waar het moet, en dat geldt ook met kolommen achter de knop.',
      },
    },
  },
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready

    const [wide, names, labels, closed] = [...canvasElement.querySelectorAll<HTMLElement>('.hf-table-scroll')] as [
      HTMLElement,
      HTMLElement,
      HTMLElement,
      HTMLElement,
    ]

    // Only the narrow card has a button.
    await expect(canvas.getAllByRole('button', { name: /^Toon meer/ })).toHaveLength(1)

    for (const block of [wide, names]) {
      await expect(brokenWords(block.querySelectorAll('tbody th'))).toEqual([])
      // The table does not fit, so it scrolls in its own block.
      await expect(block.scrollWidth).toBeGreaterThan(block.clientWidth)
    }

    // A label fits its card, and so does a name with the columns behind the button.
    for (const block of [labels, closed]) {
      await expect(block.querySelector('tbody th')).toHaveStyle({ overflowWrap: 'anywhere' })
      await expect(block.scrollWidth).toBeLessThanOrEqual(block.clientWidth)
    }

    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth)
  },
  render: () => (
    <>
      <div style={{ maxInlineSize: '30rem' }}>
        <Card aria-labelledby="breed-met-knop">
          <Heading id="breed-met-knop" level={2}>
            Een brede kaart
          </Heading>
          <DataTable.More about="kolommen van Een brede kaart">
            <DataTable
              caption="De tegenstanders van sc Heerenveen in een brede kaart"
              columns={moreColumns}
              legend={moreLegend}
              rows={longNameRows(veryLongNames)}
            />
          </DataTable.More>
        </Card>
      </div>
      <div style={{ maxInlineSize: '18rem' }}>
        <Card aria-labelledby="zonder-knop">
          <Heading id="zonder-knop" level={2}>
            Zonder knop
          </Heading>
          <DataTable
            caption="De tegenstanders van sc Heerenveen zonder knop"
            columns={['Club', 'Gespeeld', 'Doelsaldo', 'Punten']}
            rows={longNameRows(veryLongNames).map((row) => ({ ...row, cells: [1061, 1004, 1892] }))}
            sortable={false}
          />
        </Card>
      </div>
      <div style={{ maxInlineSize: '18rem' }}>
        <Card aria-labelledby="zonder-knop-onderdelen">
          <Heading id="zonder-knop-onderdelen" level={2}>
            Onderdelen
          </Heading>
          <DataTable
            caption="De onderdelen van sc Heerenveen thuis en uit"
            columns={['Onderdeel', 'Thuis', 'Uit']}
            rows={[{ cells: [1061, 1004], header: 'Doelpuntengemiddeldeperwedstrijd' }]}
            sortable={false}
          />
        </Card>
      </div>
      <div style={{ maxInlineSize: '18rem' }}>
        <Card aria-labelledby="smal-met-knop">
          <Heading id="smal-met-knop" level={2}>
            Een smalle kaart
          </Heading>
          <DataTable.More about="kolommen van Een smalle kaart">
            <DataTable
              caption="De tegenstanders van sc Heerenveen in een smalle kaart"
              columns={moreColumns}
              legend={moreLegend}
              rows={longNameRows(veryLongNames)}
            />
          </DataTable.More>
        </Card>
      </div>
    </>
  ),
})

export const SortableLast = meta.story({
  name: 'Sorteerbaar, als laatste in een kaart',
  parameters: {
    docs: {
      description: {
        story:
          'De tabel is het laatste in de kaart, met alleen de verborgen regel voor de schermlezer erachter. Er komt geen extra ruimte onder, want de kaart heeft haar eigen binnenruimte. Het vlak om de tabel schuift niet omhoog of omlaag, zodat een veeg over de tabel de pagina schuift.',
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('table')).toHaveStyle({ marginBlockEnd: '0px' })
    await expect(canvas.getByRole('status')).toBeInTheDocument()
    await expectNoScrollUpOrDown(canvas.getByRole('table').parentElement!)
  },
  render: () => (
    <Card aria-labelledby="sorteerbaar-laatste" style={{ maxInlineSize: '40rem' }}>
      <Heading id="sorteerbaar-laatste" level={2}>
        Tegenstanders
      </Heading>
      <DataTable caption="De tegenstanders van sc Heerenveen" columns={sortableColumns} rows={manyClubs} />
    </Card>
  ),
})

export const Sorted = meta.story({
  name: 'Gesorteerd, met drie klikken',
  parameters: {
    docs: {
      description: {
        story:
          'De eerste klik sorteert, de tweede keert om en de derde zet de tabel terug in de volgorde van de pagina, zonder pijl.',
      },
    },
  },
  play: async ({ canvas }) => {
    const header = () => canvas.getByRole('columnheader', { name: 'doelsaldo' })

    await userEvent.click(canvas.getByRole('button', { name: 'doelsaldo' }))
    await expect(header()).toHaveAttribute('aria-sort', 'descending')
    await expect(canvas.getByRole('button', { name: 'doelsaldo' })).toHaveFocus()
    await userEvent.click(canvas.getByRole('button', { name: 'doelsaldo' }))
    await expect(header()).toHaveAttribute('aria-sort', 'ascending')
    await userEvent.click(canvas.getByRole('button', { name: 'doelsaldo' }))
    await expect(header()).toHaveAttribute('aria-sort', 'none')
    await expect(canvas.getByRole('status')).toHaveTextContent('Niet meer gesorteerd, in de volgorde van de pagina')
    await expectNoScrollUpOrDown(canvas.getByRole('table').parentElement!)
  },
  render: renderSortable('20rem'),
})

export const SortedKey = meta.story({
  name: 'Het kerngetal volgt de sortering',
  parameters: {
    docs: {
      description: {
        story:
          'De punten zijn het kerngetal en dus vet. Na een klik op een andere kolom is die kolom vet en de punten niet meer: het kerngetal is de kolom waarop de tabel is geordend.',
      },
    },
  },
  play: async ({ canvas, canvasElement }) => {
    const keys = () =>
      [...canvasElement.querySelectorAll('tbody tr:first-child td')].map((cell) => cell.classList.contains('hf-key'))

    await expect(keys()).toEqual([false, false, false, false, true, false])
    await userEvent.click(canvas.getByRole('button', { name: 'doelsaldo' }))
    await expect(keys()).toEqual([false, false, false, false, false, true])
  },
  render: renderSortable('40rem'),
})

export const SortableLongHeaders = meta.story({
  name: 'Sorteerbare kolommen met een lange kop en een korte, gesorteerd',
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Weergaven' }))
    await expect(canvas.getByRole('columnheader', { name: 'Weergaven' })).toHaveAttribute('aria-sort', 'descending')
  },
  render: () => (
    <div style={{ maxInlineSize: '20rem' }}>
      <Card aria-labelledby="lange-kop">
        <Heading id="lange-kop" level={2}>
          Per dag
        </Heading>
        <DataTable
          caption="Unieke bezoekers en paginaweergaven per dag"
          columns={['Dag', 'Bezoekers', 'Weergaven']}
          rows={days}
        />
      </Card>
    </div>
  ),
})

const matches: DataTableTextRow[] = [
  {
    cells: ['2 - 1', 'Gespeeld'],
    header: 'Testclub - FC Voorbeeld',
    href: '#wedstrijd-1',
    secondary: 'zondag 1 november 2026, Eredivisie',
  },
  {
    cells: ['–', <a href="#uitslag">Uitslag ontbreekt</a>],
    header: 'Proefstad SV - Testclub',
    href: '#wedstrijd-2',
    secondary: 'woensdag 28 oktober 2026, KNVB Beker',
  },
  {
    cells: ['0 - 0', 'Gespeeld'],
    header: 'Testclub - Teststad Boys',
    secondary: 'zaterdag 3 oktober 2026, Eredivisie',
  },
]

const sortableMatches: DataTableTextRow[] = [
  {
    cells: [{ content: '1 november 2026', sortValue: '2026-11-01' }, '2 - 1'],
    header: 'Testclub - FC Voorbeeld',
  },
  {
    cells: [{ content: '28 oktober 2026', sortValue: '2026-10-28' }, ''],
    header: 'Proefstad SV - Testclub',
  },
  {
    cells: [{ content: '3 oktober 2026', sortValue: '2026-10-03' }, '0 - 0'],
    header: 'Testclub - Teststad Boys',
  },
]

export const TextTableSorted = meta.story({
  name: 'Tabel met tekst die sorteert',
  parameters: {
    docs: {
      description: {
        story:
          'Een datum sorteert op een `sortValue` en niet op de woorden, en de kolom zegt met `date` dat het een datum is. Een lege cel staat achteraan, welke kant ook op, en een kolom met een koppeling zonder waarde sorteert niet.',
      },
    },
  },
  play: async ({ canvas }) => {
    const first = () => canvas.getAllByRole('rowheader')[0]

    await userEvent.click(canvas.getByRole('button', { name: 'Datum' }))
    await expect(first()).toHaveTextContent('Testclub - Teststad Boys')
    await expect(canvas.getByRole('status')).toHaveTextContent('Gesorteerd op Datum, van oud naar nieuw')
    await userEvent.click(canvas.getByRole('button', { name: 'Datum' }))
    await expect(first()).toHaveTextContent('Testclub - FC Voorbeeld')
    await userEvent.click(canvas.getByRole('button', { name: 'Uitslag' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Uitslag' }))
    await expect(canvas.getAllByRole('rowheader')[2]).toHaveTextContent('Proefstad SV - Testclub')
  },
  render: () => (
    <Card aria-labelledby="sorteerbare-wedstrijden-kop" style={{ maxInlineSize: '40rem' }}>
      <Heading id="sorteerbare-wedstrijden-kop" level={2}>
        Wedstrijden
      </Heading>
      <DataTable
        appearance="text"
        caption="Wedstrijden van Testclub, de nieuwste eerst"
        columns={['Wedstrijd', { date: true, name: 'Datum' }, 'Uitslag']}
        rows={sortableMatches}
      />
    </Card>
  ),
})

export const TextTable = meta.story({
  name: 'Tabel met tekst',
  render: () => (
    <Card aria-labelledby="wedstrijden-kop" style={{ maxInlineSize: '40rem' }}>
      <Heading id="wedstrijden-kop" level={2}>
        Wedstrijden
      </Heading>
      <DataTable
        appearance="text"
        caption="Wedstrijden van Testclub met de uitslag en de status"
        columns={['Wedstrijd', 'Uitslag', 'Status']}
        rows={matches}
      />
    </Card>
  ),
})

export const TextTableWithNumbers = meta.story({
  name: 'Tabel met tekst en een kolom met getallen',
  parameters: {
    docs: {
      description: {
        story:
          'Met `numeric` op een kolom staan de kop en de cellen rechts uitgelijnd, zodat de eenheden onder elkaar staan. De andere kolommen blijven links.',
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole('columnheader', { name: 'Wedstrijden' })).textAlign).toBe('end')
    await expect(getComputedStyle(canvas.getByRole('cell', { name: '12' })).textAlign).toBe('end')
    await expect(getComputedStyle(canvas.getByRole('cell', { name: 'Testland' })).textAlign).toBe('start')
  },
  render: () => (
    <Card aria-labelledby="scheidsrechters-kop" style={{ maxInlineSize: '24rem' }}>
      <Heading id="scheidsrechters-kop" level={2}>
        Scheidsrechters
      </Heading>
      <DataTable
        appearance="text"
        caption="Scheidsrechters met hun land en aantal wedstrijden"
        columns={['Scheidsrechter', 'Land', { name: 'Wedstrijden', numeric: true }]}
        rows={[
          { cells: ['Testland', 112], header: 'J. Proefman' },
          { cells: ['Proefstad', 12], header: 'A. Testdorp' },
          { cells: ['Teststad', 3], header: 'P. Voorbeeld' },
        ]}
      />
    </Card>
  ),
})

export const TextTableQuietDates = meta.story({
  name: 'Tabel met tekst en een stille datum',
  parameters: {
    docs: {
      description: {
        story:
          'Met `quiet` staan de rijkoppen van de eerste kolom klein en in de secundaire kleur, voor een datum waar de tabel niet om draait. De naam van een speler ernaast breekt dan alleen tussen woorden. Twee regels met dezelfde dag krijgen elk een eigen `id`.',
      },
    },
  },
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready

    // The block of the card on a phone of 320 pixels wide.
    canvasElement.querySelector<HTMLElement>('.hf-card')!.style.inlineSize = '18rem'

    await expect(brokenWords(canvas.getByRole('table').querySelectorAll('.hf-player-name'))).toEqual([])
    // The quiet date keeps no room of its own, and its header stays whole.
    await expect(getComputedStyle(canvas.getByRole('rowheader', { name: '3 okt 2004' })).minInlineSize).not.toMatch(
      /ch$/u,
    )
    await expect(brokenWords(canvasElement.querySelectorAll('.hf-data-table-quiet-head'))).toEqual([])
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth)
  },
  render: () => (
    <Card aria-labelledby="stille-datum-kop" style={{ maxInlineSize: '40rem' }}>
      <Heading id="stille-datum-kop" level={2}>
        Hattricks
      </Heading>
      <DataTable
        appearance="text"
        caption="Hattricks voor Testclub, de nieuwste eerst"
        columns={[{ date: true, name: 'Datum', quiet: true }, 'Speler', 'Wedstrijd']}
        rows={[
          { day: '2005-04-22', header: '22 apr 2005', opponent: 'Proefstad SV', player: 'Piet Proefman' },
          { day: '2005-04-22', header: '22 apr 2005', opponent: 'Proefstad SV', player: 'Tom Testdorp' },
          { day: '2004-10-03', header: '3 okt 2004', opponent: 'FC Voorbeeld', player: 'Vera Voorbeeldbroekstra' },
        ].map(({ day, header, opponent, player }) => ({
          cells: [
            {
              content: <PlayerName givenName={player.split(' ')[0]} surname={player.split(' ')[1]!} />,
              sortValue: player,
            },
            {
              content: <ShortMatch goalsAgainst={1} goalsFor={4} home opponent={opponent} />,
              sortValue: opponent,
            },
          ],
          header,
          id: `${day}-${player}`,
          sortHeader: day,
        }))}
      />
    </Card>
  ),
})

const waits: [club: string, days: number][] = [
  ['FC Voorbeeld', 2760],
  ['Proefstad SV', 1740],
  ['Teststad Boys', 38],
]

const cupSeasons: [season: string, round: string, opponent: string][] = [
  ['2025/26', 'Uitgeschakeld in de achtste finale', 'Proefstad SV 1–2'],
  ['2024/25', 'Gewonnen', 'Nepclub ’s-Gravenvoorbeeld 2–0'],
  ['2023/24', 'Verloren in de finale', 'Elders Combinatie 0–1'],
]

export const TextTableMoreColumns = meta.story({
  name: 'Tabel met tekst en een kolom achter een knop',
  parameters: {
    docs: {
      description: {
        story:
          'Ook een kolom van een tabel met tekst kan achter de knop Toon meer: geef de kolom als `{ more: true, name }` en zet de tabel in `DataTable.More`. Dat past bij een kolom met tekst of een koppeling die je op een telefoon niet meteen nodig hebt. Hoort de tekst wel meteen in beeld, laat de kolom dan opvouwen (`fold`).',
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('columnheader')).toHaveLength(2)
    await expect(canvas.queryByRole('link', { name: 'Proefstad SV 1–2' })).toBeNull()
    await userEvent.click(canvas.getByRole('button', { name: 'Toon meer' }))
    await expect(canvas.getAllByRole('columnheader')).toHaveLength(3)
    await expect(canvas.getByRole('link', { name: 'Proefstad SV 1–2' })).toBeVisible()
  },
  render: () => (
    <Card aria-labelledby="bekerseizoenen-kop" style={{ maxInlineSize: '21rem' }}>
      <Heading id="bekerseizoenen-kop" level={2}>
        Per seizoen
      </Heading>
      <DataTable.More>
        <DataTable
          appearance="text"
          caption="Per seizoen hoe ver Testclub in de beker kwam, met de laatste wedstrijd"
          columns={['Seizoen', 'Hoe ver', { more: true, name: 'Laatste wedstrijd' }]}
          rows={cupSeasons.map(([season, round, opponent]) => ({
            cells: [
              round,
              <Link href="#wedstrijd" key={season}>
                {opponent}
              </Link>,
            ],
            header: season,
            href: '#seizoen',
          }))}
          sortable={false}
        />
      </DataTable.More>
    </Card>
  ),
})

export const TextTableWithGap = meta.story({
  name: 'Tabel met tekst en een onderbreking',
  parameters: {
    docs: {
      description: {
        story:
          'Ook een rij van een tabel met tekst kan een onderbreking zijn (`gap: true`), zoals de seizoenen zonder Europees voetbal tussen twee seizoenen met. Een schermlezer hoort de woorden van `header` in plaats van het teken.',
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('rowheader', { name: 'geen Europees voetbal van 2021/22 tot en met 2023/24' }),
    ).toBeVisible()
  },
  render: () => (
    <Card aria-labelledby="europa-kop" style={{ maxInlineSize: '21rem' }}>
      <Heading id="europa-kop" level={2}>
        Per seizoen
      </Heading>
      <DataTable
        appearance="text"
        caption="De Europese seizoenen van Testclub, het nieuwste bovenaan: het toernooi en hoe ver we kwamen"
        columns={['Seizoen', 'Toernooi', 'Hoe ver']}
        rows={[
          { cells: ['Conference League', 'Groepsfase'], header: '2025/26', href: '#seizoen' },
          { cells: ['Europa League', 'Tweede voorronde'], header: '2024/25', href: '#seizoen' },
          { cells: [], gap: true, header: 'geen Europees voetbal van 2021/22 tot en met 2023/24' },
          { cells: ['Europa League', 'Derde voorronde'], header: '2020/21', href: '#seizoen' },
        ]}
        // The gap stays where it is, so the table does not sort.
        sortable={false}
      />
    </Card>
  ),
})

export const TextTableWithBars = meta.story({
  name: 'Tabel met tekst en balken',
  parameters: {
    docs: {
      description: {
        story:
          'Een kolom van een tabel met tekst kan getallen met een `Bar` erachter hebben: geef de kolom als `{ bar: true, name }`, dan staan de getallen rechts uitgelijnd en staat de kop over het getal en de balk. Zet de tabel in een `BarPlace`: de balk verdwijnt daar waar de plaats te smal voor hem is. De balk is versiering en verborgen voor een schermlezer.',
      },
    },
  },
  render: () => (
    <Card aria-labelledby="balken-kop" style={{ maxInlineSize: '24rem' }}>
      <Heading id="balken-kop" level={2}>
        Laatste zege
      </Heading>
      <BarPlace>
        <DataTable
          appearance="text"
          caption="De clubs van Testcompetitie, van de langste tijd sinds onze laatste zege tot de kortste"
          columns={['Club', { bar: true, name: 'Dagen geleden' }]}
          rows={waits.map(([club, days]) => ({
            cells: [
              <>
                {formatNumber(days)}
                <Bar share={(days / 2760) * 100} />
              </>,
            ],
            header: club,
            href: '#club',
          }))}
        />
      </BarPlace>
    </Card>
  ),
})

const seasonGoals: [season: string, player: string, goals: number, share: number][] = [
  ['2004/05', 'Proefman', 19, 54.29],
  ['2003/04', 'Testdorp', 35, 100],
  ['2002/03', 'Voorbeeld', 9, 25.71],
]

const seasonTable = (
  <DataTable
    appearance="text"
    caption="De clubtopscorer per seizoen van Testclub, met zijn doelpunten"
    columns={[{ date: true, name: 'Seizoen' }, 'Speler', { ...tableColumns.goals, bar: 'wide' }]}
    rows={seasonGoals.map(([season, player, goals, share], index) => ({
      cells: [
        player,
        {
          content: goals,
          footnote: index === 0 ? 'Van een deel van de wedstrijden kennen we de doelpuntenmakers niet.' : undefined,
          share,
          sortValue: goals,
        },
      ],
      header: season,
    }))}
  />
)

/** Where each bar of the table starts, in whole pixels. */
const barStarts = (card: HTMLElement) =>
  [...card.querySelectorAll('.hf-bar')].map((bar) => Math.round(bar.getBoundingClientRect().left))

export const TextTableWithBarsWhereThereIsRoom = meta.story({
  name: 'Tabel met tekst en balken waar er plaats is',
  parameters: {
    docs: {
      description: {
        story:
          "Met `bar: 'wide'` staan de balken er alleen waar de tabel breed genoeg is om de namen naast een balk op één regel te houden. Op een telefoon is er geen balk; de getallen staan ook daar rechts. Geef de cel haar aandeel als `share`: dan komt de balk na het sterretje van een voetnoot, en beginnen alle balken op één lijn. Hier staan een telefoon en een breed vlak onder elkaar.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await document.fonts.ready

    const [narrow, wide] = [...canvasElement.querySelectorAll<HTMLElement>('.hf-card')]

    // On the block of a phone there are no bars, and the numbers stay at the end.
    for (const bar of narrow!.querySelectorAll('.hf-bar')) {
      await expect(bar).not.toBeVisible()
    }
    await expect(getComputedStyle(narrow!.querySelector('td.hf-data-table-bar-wide')!).textAlign).toBe('end')

    // A window as wide as a phone has no room for the wide card, so the card keeps its width
    // while the test measures it.
    wide!.style.minInlineSize = wide!.style.maxInlineSize

    try {
      for (const bar of wide!.querySelectorAll('.hf-bar')) {
        await expect(bar).toBeVisible()
      }
      // Also the bar behind a number with an asterisk starts where the others do.
      await expect(new Set(barStarts(wide!)).size).toBe(1)
    } finally {
      wide!.style.minInlineSize = ''
    }

    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth)
  },
  render: () => (
    <>
      <Card aria-label="Op een telefoon" style={{ maxInlineSize: '20rem' }}>
        {seasonTable}
      </Card>
      <Card aria-label="Op een breed vlak" style={{ maxInlineSize: '36rem' }}>
        {seasonTable}
      </Card>
    </>
  ),
})

const foldMatches: DataTableTextRow[] = [
  {
    cells: ['1 november 2026 om 14:30', 'Eredivisie, Speelronde 11', '2 - 1', 'Gespeeld'],
    header: 'Testclub - FC Voorbeeld',
    href: '#wedstrijd-1',
  },
  {
    cells: ['28 oktober 2026 om 20:00', 'KNVB Beker, Tweede ronde', '–', <a href="#uitslag">Uitslag ontbreekt</a>],
    header: 'Proefstad SV - Testclub',
    href: '#wedstrijd-2',
  },
]

const foldColumns = [
  'Wedstrijd',
  { fold: true, name: 'Datum' },
  { fold: true, name: 'Competitie' },
  'Uitslag',
  'Status',
]

export const FoldingColumns = meta.story({
  name: 'Kolommen die opvouwen',
  parameters: {
    docs: {
      description: {
        story:
          'Waar de tabel te smal is voor vijf kolommen, staan de datum en de competitie onder de naam van de wedstrijd. De ruimte is die van de tabel zelf, niet die van het venster.',
      },
    },
  },
  render: () => (
    <Card aria-labelledby="gevouwen-kop" style={{ maxInlineSize: '30rem' }}>
      <Heading id="gevouwen-kop" level={2}>
        Wedstrijden
      </Heading>
      <DataTable appearance="text" caption="Wedstrijden van Testclub" columns={foldColumns} rows={foldMatches} />
    </Card>
  ),
})

// Made-up players with a shirt number that says less without its header.
const numberedRows: DataTableTextRow[] = [
  {
    cells: [{ content: '2', folded: 'nr. 2', sortValue: 2 }, 'Verdediger'],
    header: 'Piet Proefman',
  },
  {
    cells: [
      {
        content: (
          <>
            <Text aria-hidden="true" as="span">
              –
            </Text>
            <Text as="span" className="hf-visually-hidden">
              geen rugnummer
            </Text>
          </>
        ),
        folded: 'geen nr.',
        sortValue: null,
      },
      'Aanvaller',
    ],
    header: 'Kees Kopie',
  },
]

const numberedColumns = ['Speler', { fold: true, name: 'Rugnummer' }, { fold: true, name: 'Positie' }]

const numberedCard = (id: string, heading: string, maxInlineSize: string) => (
  <Card aria-labelledby={id} style={{ maxInlineSize }}>
    <Heading id={id} level={2}>
      {heading}
    </Heading>
    <DataTable appearance="text" caption={`Spelers: ${heading}`} columns={numberedColumns} rows={numberedRows} />
  </Card>
)

export const FoldedText = meta.story({
  name: 'Eigen tekst onder de naam',
  parameters: {
    docs: {
      description: {
        story:
          'Een kaal getal zegt onder de naam niet meer waar het over gaat. Geef de cel dan een eigen tekst met `folded`: die staat onder de naam, en het getal blijft in de kolom.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    const [narrow, wide] = canvasElement.querySelectorAll('table')
    const line = (table: Element) => table.querySelector('.hf-data-table-folded')!

    await expect(line(narrow!).textContent).toBe('nr. 2 Verdediger')
    await expect(getComputedStyle(line(narrow!)).display).toBe('block')
    await expect(getComputedStyle(line(wide!)).display).toBe('none')
    await expect(wide!.querySelector('tbody td')!.textContent).toBe('2')
  },
  render: () => (
    <div className="hf-flow">
      {numberedCard('nummers-smal', 'In een smalle kaart', '20rem')}
      {numberedCard('nummers-breed', 'Met ruimte', '48rem')}
    </div>
  ),
})

// Made-up referees, with the years of the matches they are counted in.
const refereeColumns = ['Scheidsrechter', { date: true, fold: true, name: 'Jaren' }, tableColumns.played] as const

const referee = (header: string, first: number, last: number, played: number): DataTableRow => ({
  cells: [{ sortValue: `${last}–${first}`, text: `${first}–${last}` }, played],
  header,
})

const refereeRows = [
  referee('Piet Proefman', 2001, 2019, 24),
  referee('Kees Kopie', 1994, 1998, 11),
  referee('Joris Voorbeeld', 2012, 2013, 6),
]

const refereeCard = (id: string, heading: string, maxInlineSize: string) => (
  <Card aria-labelledby={id} style={{ maxInlineSize }}>
    <Heading id={id} level={2}>
      {heading}
    </Heading>
    <DataTable
      caption={`${heading}: de jaren en de wedstrijden per scheidsrechter`}
      columns={refereeColumns}
      legend={tableLegend([tableColumns.played])}
      rows={refereeRows}
    />
  </Card>
)

export const FoldingColumnOfNumbers = meta.story({
  name: 'Cijfers met een kolom die opvouwt',
  parameters: {
    docs: {
      description: {
        story:
          'Een kolom met een korte tekst naast de cijfers, zoals de jaren, kan opvouwen. Waar de tabel te smal is, staat de tekst onder de naam en kun je niet op de kolom sorteren.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    const [narrow, wide] = [...canvasElement.querySelectorAll('table')]
    const folded = (table: Element) => getComputedStyle(table.querySelector('.hf-data-table-folded')!).display
    const column = (table: Element) =>
      [...table.querySelectorAll('.hf-data-table-fold-column')].map((cell) => getComputedStyle(cell).display)

    // Narrow: the years stand under the name, and the header and the cells are gone.
    await expect(folded(narrow!)).toBe('block')
    await expect(new Set(column(narrow!))).toEqual(new Set(['none']))
    // Wide: a column, which starts at the start and never wraps. A window as wide as a phone
    // has no room for the wide card, so the card keeps its width while the test measures it.
    const card = wide!.closest<HTMLElement>('.hf-card')!
    card.style.minInlineSize = card.style.maxInlineSize

    try {
      await expect(folded(wide!)).toBe('none')
      await expect(new Set(column(wide!))).toEqual(new Set(['table-cell']))
      await expect(getComputedStyle(wide!.querySelector('td')!).textAlign).toBe('start')
      await expect(getComputedStyle(wide!.querySelector('td')!).whiteSpace).toBe('nowrap')
    } finally {
      card.style.minInlineSize = ''
    }
  },
  render: () => (
    <div className="hf-flow">
      {refereeCard('jaren-smal', 'In een smalle kaart', '20rem')}
      {refereeCard('jaren-breed', 'Met ruimte', '40rem')}
    </div>
  ),
})

// Made-up matches with what they still miss, for the columns of short signs.
const markColumns = [
  'Wedstrijd',
  { abbreviation: 'U', mark: true, name: 'Uitslag' },
  { abbreviation: 'D', mark: true, name: 'Doelpunten' },
  { abbreviation: 'O', mark: true, name: 'Opstelling' },
  { abbreviation: 'G', mark: true, name: 'Gegevens' },
] as const

const mark = (sign: string, description: string) => (
  <DataTable.Mark description={description} href="#gat">
    {sign}
  </DataTable.Mark>
)

const markRows: DataTableTextRow[] = [
  {
    cells: [null, mark('2', 'doelpunten zonder speler bij Testclub'), mark('?', 'opstelling ontbreekt'), null],
    header: '14 aug',
    secondary: 'Testclub (u)',
  },
  {
    cells: [
      mark('?', 'uitslag ontbreekt bij Proefstad'),
      null,
      mark('?', 'opstelling ontbreekt'),
      mark('1', 'gegeven ontbreekt'),
    ],
    header: '21 aug',
    secondary: 'Proefstad (t)',
  },
]

const renderMarks = (width: string) => () => (
  <Card aria-labelledby="tekens-kop" style={{ maxInlineSize: width }}>
    <Heading id="tekens-kop" level={2}>
      Wedstrijden met ontbrekende gegevens
    </Heading>
    <DataTable appearance="text" caption="Wedstrijden met ontbrekende gegevens" columns={markColumns} rows={markRows} />
  </Card>
)

export const Marks = meta.story({
  name: 'Kolommen met tekens',
  parameters: {
    docs: {
      description: {
        story:
          'Een kolom met `mark` heeft korte tekens, elk een `DataTable.Mark`, en een lege cel voor wat compleet is. Het teken is rood: kies het voor wat ontbreekt, en niet voor een gewone waarde. Met ruimte staat het hele woord boven de kolom; in een smalle ruimte is de kop de letter uit `abbreviation`, en een schermlezer hoort het hele woord.',
      },
    },
  },
  render: renderMarks('48rem'),
})

// The card "Onze schutters" of the Voorbeschouwing, with made-up players.
const scorerRow = (given: string, surname: string, last: string, goals: number, href?: string): DataTableRow => ({
  cells: [last, goals],
  display: <PlayerName givenName={given} href={href} surname={surname} />,
  header: `${given} ${surname}`,
})

const scorerColumns = ['Speler', 'Laatst', 'Goals']

const renderScorers = (withSquad: boolean) => () => (
  <Card aria-labelledby="schutters-kop" style={{ maxInlineSize: '24rem' }}>
    <Heading id="schutters-kop" level={2}>
      Onze schutters in Proefstad
    </Heading>
    {withSquad && (
      <Card aria-labelledby="schutters-selectie" surface="soft">
        <Heading id="schutters-selectie" level={3}>
          Uit de selectie van nu
        </Heading>
        <DataTable
          caption="Spelers uit de selectie van nu die scoorden in Proefstad"
          columns={scorerColumns}
          rows={[scorerRow('Joris', 'Voorbeeld', '2025', 1, '#')]}
        />
      </Card>
    )}
    <Heading level={3}>Het vaakst</Heading>
    <DataTable
      caption="De spelers die in Proefstad het vaakst scoorden"
      columns={scorerColumns}
      rows={[
        scorerRow('Piet', 'Proefman', '2023', 2, '#'),
        scorerRow('Nick', 'Nepper', '2021', 2),
        scorerRow('Joris', 'Voorbeeld', '2025', 1, '#'),
        scorerRow('Kees', 'Kopie', '2017', 1),
      ]}
    />
  </Card>
)

export const Scorers = meta.story({
  name: 'Onze schutters, met spelers uit de selectie',
  parameters: {
    docs: {
      description: {
        story:
          'De kaart Onze schutters van de Voorbeschouwing: een zachte kaart met de spelers uit de selectie van nu, en daaronder de vijf die het vaakst scoorden, in dezelfde tabel. De naam is een link als de speler een pagina heeft. Het jaar van het laatste doelpunt en het aantal staan rechts.',
      },
    },
  },
  render: renderScorers(true),
})

export const ScorersWithoutSquad = meta.story({
  name: 'Onze schutters, zonder spelers uit de selectie',
  parameters: {
    docs: {
      description: {
        story: 'Scoorde niemand uit de selectie op die kant, dan valt de zachte kaart weg en blijft "Het vaakst" over.',
      },
    },
  },
  render: renderScorers(false),
})

// A ranking with every column, so it is too wide for a phone. The figures are made up.
const rankingColumns = [
  { ...tableColumns.points, key: true },
  tableColumns.seasons,
  tableColumns.played,
  tableColumns.won,
  tableColumns.drawn,
  tableColumns.lost,
  { ...tableColumns.goals, note: 'voor–tegen' },
  tableColumns.goalDifference,
]

const ranked = (
  position: number,
  header: string,
  [seasons, won, drawn, lost, goalsFor, goalsAgainst]: [number, number, number, number, number, number],
): DataTableRow => ({
  cells: [
    won * 3 + drawn,
    seasons,
    won + drawn + lost,
    won,
    drawn,
    lost,
    `${formatNumber(goalsFor)}–${formatNumber(goalsAgainst)}`,
    signedNumber(goalsFor - goalsAgainst),
  ],
  header,
  position,
})

// Names with short words, long words and a hyphen, all plain text.
const ranking: DataTableRow[] = [
  ranked(1, 'Testclub', [34, 752, 214, 182, 2665, 1085]),
  ranked(2, 'FC Voorbeeld', [34, 668, 262, 218, 2318, 1204]),
  ranked(3, 'Proefstad SV', [31, 494, 268, 284, 1790, 1281]),
  { ...ranked(4, 'sc Heerenveen', [34, 447, 291, 410, 1842, 1771]), highlight: true, note: 'onze club' },
  ranked(5, 'Sint-Voorbeeld', [29, 379, 214, 385, 1493, 1502]),
  ranked(6, 'Nepclub ’s-Testdorp', [26, 312, 215, 357, 1243, 1361]),
  ranked(7, 'Oefendorp Rotterdam', [18, 188, 130, 294, 742, 1067]),
  ranked(8, 'Zonderland', [2, 13, 16, 39, 64, 138]),
  ranked(9, 'Ajax Test', [2, 13, 16, 39, 64, 138]),
  ranked(10, 'Fictief United', [1, 9, 10, 15, 46, 57]),
]

const textSpacing = `
  * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
`

const nameIn = (row: HTMLElement) => within(row).getByRole('rowheader')

/** The table of a frame of this width, once its block has something to scroll. */
const scrolledBlock = async (frame: HTMLElement, width: number) => {
  frame.style.maxInlineSize = `${width}px`
  const block = within(frame).getByRole('table').closest<HTMLElement>('.hf-table-scroll')!

  block.scrollLeft = 0
  await waitFor(() => expect(block.scrollWidth).toBeGreaterThan(block.clientWidth))
  await waitFor(() => expect(block).toHaveAttribute('tabindex'))

  return block
}

/** The block of the table stays inside its frame, so it never makes the page wider. */
const expectWithinFrame = async (block: HTMLElement, frame: HTMLElement) => {
  await expect(block.getBoundingClientRect().right).toBeLessThanOrEqual(frame.getBoundingClientRect().right)
}

/**
 * The place and the name of a row stay at the start of the block while the figures scroll, with
 * nothing of the figures showing through them.
 */
const expectNamesToStay = async (block: HTMLElement, row: HTMLElement, share = 0.66) => {
  const name = nameIn(row)
  const place = row.firstElementChild as HTMLElement
  const figure = row.lastElementChild as HTMLElement
  const before = figure.getBoundingClientRect().left

  block.scrollLeft = block.scrollWidth
  await expect(figure.getBoundingClientRect().left).toBeLessThan(before)

  const start = block.getBoundingClientRect().left
  await expect(Math.abs(place.getBoundingClientRect().left - start)).toBeLessThan(1)
  // The name stands against the place, with no room for a figure between them.
  await expect(name.getBoundingClientRect().left).toBeLessThanOrEqual(place.getBoundingClientRect().right)
  await expect(name.getBoundingClientRect().left - start).toBeLessThan(place.getBoundingClientRect().width + 1)
  // Room is left for the figures.
  await expect(name.getBoundingClientRect().right - start).toBeLessThanOrEqual(block.clientWidth * share)

  for (const cell of [place, name]) {
    const box = cell.getBoundingClientRect()
    await expect(cell.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))).toBe(
      true,
    )
    await expect(getComputedStyle(cell).backgroundColor).not.toBe('rgba(0, 0, 0, 0)')
  }

  block.scrollLeft = 0
}

/** Two frames on, so a ResizeObserver has seen the new sizes and React has followed. */
const afterResize = () =>
  new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve))))

/**
 * A table with `stickyColumns` that fits its block only without the least width of a name does
 * not scroll. The block first scrolls, as the server sends it, and then gets just the room the
 * table needs without that width. Narrower it scrolls again, and a resize leaves the focus and
 * the place it was scrolled to.
 */
const expectNoScrollWhenItFits = async (frame: HTMLElement, row: HTMLElement) => {
  const table = row.closest('table')!
  const block = table.closest<HTMLElement>('.hf-table-scroll')!
  const minimumWidth = () => {
    table.style.inlineSize = 'min-content'
    const { width } = table.getBoundingClientRect()
    table.style.inlineSize = ''

    return Math.ceil(width)
  }
  // The frame is wider than its block by the padding of the card.
  const giveRoom = (width: number) => {
    frame.style.inlineSize = `${width}px`
    frame.style.inlineSize = `${2 * width - block.clientWidth}px`
  }

  frame.style.maxInlineSize = 'none'
  frame.style.inlineSize = '1000px'
  await waitFor(() => expect(block).not.toHaveAttribute('tabindex'))
  const needed = minimumWidth()

  // Narrower than the table, and wide enough for the whole 8 em of a name.
  frame.style.inlineSize = '500px'
  await waitFor(() => expect(block).toHaveAttribute('tabindex'))
  // The check means nothing when the least width of a name adds nothing to the table.
  await expect(minimumWidth()).toBeGreaterThan(needed + 4)

  giveRoom(needed + 2)
  await waitFor(() => expect(block).not.toHaveAttribute('tabindex'))
  await expect(block).not.toHaveAttribute('role')
  await expect(block).not.toHaveAttribute('aria-label')
  await expect(block.scrollWidth).toBeLessThanOrEqual(block.clientWidth)
  await expect(getComputedStyle(nameIn(row)).position).not.toBe('sticky')

  giveRoom(needed - 8)
  await waitFor(() => expect(block).toHaveAttribute('tabindex'))
  await expect(getComputedStyle(nameIn(row)).position).toBe('sticky')

  block.focus()
  block.scrollLeft = 5
  giveRoom(needed - 9)
  await afterResize()
  await expect(block).toHaveFocus()
  await expect(block.scrollLeft).toBe(5)

  block.blur()
  block.scrollLeft = 0
  frame.style.inlineSize = ''
}

export const StickyColumns = meta.story({
  name: 'Ranglijst met vaste plaats en naam',
  parameters: {
    docs: {
      description: {
        story:
          'Een ranglijst die al haar kolommen nodig heeft, op de breedte van een telefoon. Schuif de tabel opzij: `#` en de clubs blijven staan. De cijfers zijn verzonnen.',
      },
    },
  },
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready

    const frame = canvasElement.querySelector<HTMLElement>('[data-frame]')!
    const table = canvas.getByRole('table')
    const rows = within(table).getAllByRole('row').slice(1)
    const [head] = within(table).getAllByRole('row')
    const ours = canvas.getByRole('row', { name: /onze club/ })

    // The blocks of the card on a phone of 320 and of 390 pixels wide.
    for (const width of [288, 358]) {
      const block = await scrolledBlock(frame, width)

      for (const row of [rows[0]!, rows[5]!, ours]) {
        await expectNamesToStay(block, row)
      }

      // The headers of these columns stay over them, and the rows keep their lines.
      block.scrollLeft = block.scrollWidth
      await expect(
        Math.abs(head!.firstElementChild!.getBoundingClientRect().left - block.getBoundingClientRect().left),
      ).toBeLessThan(1)

      for (const cell of [rows[0]!.children[0]!, rows[0]!.children[1]!]) {
        await expect(getComputedStyle(cell).borderBlockStartWidth).toBe('1px')
      }

      // A name breaks only at a space or a hyphen.
      await expect(brokenWords(within(table).getAllByRole('rowheader'))).toEqual([])
      // A club of two short words is on one line where there is room for it.
      if (width === 358) {
        await expect(linesOfWords(nameIn(ours)).every(({ lines }) => lines === 1)).toBe(true)
        await expect(nameIn(ours).getClientRects()[0]!.height).toBe(nameIn(rows[0]!).getClientRects()[0]!.height)
      }

      await expectNoScrollUpOrDown(block)
    }

    // The cells that stay go under a bar of the page with the same `z-index`, such as the bar
    // "Op deze pagina".
    const bar = document.createElement('div')
    Object.assign(bar.style, { inset: '0', position: 'fixed', zIndex: '1' })
    document.body.prepend(bar)

    try {
      await expect(getComputedStyle(nameIn(ours)).position).toBe('sticky')
      nameIn(ours).scrollIntoView({ block: 'center' })
      const box = nameIn(ours).getBoundingClientRect()
      await expect(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)).toBe(bar)
    } finally {
      bar.remove()
    }

    // A word that is longer than the room beside the place stays whole, within its own cell.
    const long = nameIn(rows[5]!)
    const short = long.textContent
    long.textContent = 'Oefenvoorbeeldingen'
    await expect(brokenWords([long])).toEqual([])
    await expect(long.scrollWidth).toBeLessThanOrEqual(long.clientWidth)
    long.textContent = short

    // A table that fits looks like any other: nothing stays and no width is set.
    frame.style.maxInlineSize = 'none'
    frame.style.inlineSize = '1000px'
    const wide = table.closest<HTMLElement>('.hf-table-scroll')!

    await waitFor(() => expect(wide).not.toHaveAttribute('tabindex'))
    await expect(getComputedStyle(nameIn(ours)).position).not.toBe('sticky')
    await expect(getComputedStyle(table).borderCollapse).toBe('collapse')
    await expect(getComputedStyle(ours.firstElementChild!).minInlineSize).not.toContain('calc')
    await expect(getComputedStyle(ours.firstElementChild!).boxSizing).not.toBe('border-box')
    frame.style.inlineSize = ''

    await expectNoScrollWhenItFits(frame, ours)

    // With the text of the browser at 200%, too little room is left: nothing stays. The margins
    // of the page double too, so the card on a phone of 320 pixels is then 256 pixels wide.
    document.documentElement.style.fontSize = '200%'

    try {
      const block = await scrolledBlock(frame, 256)

      await waitFor(() => expect(getComputedStyle(nameIn(ours)).position).not.toBe('sticky'))
      await expect(getComputedStyle(ours.firstElementChild!).position).not.toBe('sticky')

      const before = nameIn(ours).getBoundingClientRect().left
      block.scrollLeft = 100
      await expect(nameIn(ours).getBoundingClientRect().left).toBeLessThan(before)
      await expectWithinFrame(block, frame)
      // A word such as Heerenveen stays whole: the table scrolls further instead.
      await expect(brokenWords(within(table).getAllByRole('rowheader'))).toEqual([])
    } finally {
      document.documentElement.style.fontSize = ''
    }

    // With the text spacing of WCAG 1.4.12 the name still stays, and the block its width.
    const sheet = document.createElement('style')
    sheet.textContent = textSpacing
    document.head.append(sheet)

    try {
      const block = await scrolledBlock(frame, 288)
      // The longest word is now wider than 65% of the block, and its column holds it whole.
      await expectNamesToStay(block, ours, 0.75)
      await expectWithinFrame(block, frame)
      await expect(brokenWords(within(table).getAllByRole('rowheader'))).toEqual([])
    } finally {
      sheet.remove()
      frame.style.maxInlineSize = '22.4rem'
    }
  },
  render: () => (
    <div data-frame="" style={{ maxInlineSize: '22.4rem' }}>
      <Card aria-labelledby="ranglijst-kop">
        <Heading id="ranglijst-kop" level={2}>
          Alle clubs
        </Heading>
        <DataTable
          caption="De eindstanden van alle seizoenen opgeteld, met verzonnen cijfers"
          columns={['Club', ...rankingColumns]}
          legend={tableLegend(rankingColumns)}
          rows={ranking}
          sortable={false}
          stickyColumns
        />
      </Card>
    </div>
  ),
})

/** A header with the focus of the keyboard stands with its whole ring beside the names. */
const expectBesideNames = async (button: HTMLElement, names: HTMLElement, block: HTMLElement) => {
  await expect(button).toHaveFocus()
  const { outlineOffset, outlineWidth } = getComputedStyle(button)
  const ring = Number.parseFloat(outlineOffset) + Number.parseFloat(outlineWidth)
  const box = button.getBoundingClientRect()

  await expect(ring).toBeGreaterThan(0)
  await expect(box.left - ring).toBeGreaterThanOrEqual(names.getBoundingClientRect().right - 0.5)
  await expect(box.right + ring).toBeLessThanOrEqual(block.getBoundingClientRect().right + 0.5)
}

/**
 * Tab and Shift+Tab to each header while the block is scrolled so that the header is inside it,
 * half under the names. A browser does not scroll to such a header by itself. Then from the
 * start and from the end of the table.
 */
const expectFocusBesideNames = async (block: HTMLElement, names: HTMLElement, buttons: HTMLElement[]) => {
  let covered = 0

  for (const [index, button] of buttons.entries()) {
    for (const back of [false, true]) {
      const from = buttons[index + (back ? 1 : -1)]

      // The first button is the one of the names themselves.
      if (index === 0 || from === undefined) {
        continue
      }

      for (const position of ['under the names', 'start', 'end']) {
        from.focus()
        block.scrollLeft = position === 'end' ? block.scrollWidth : 0

        if (position === 'under the names') {
          const box = button.getBoundingClientRect()
          block.scrollLeft = box.left + box.width / 2 - names.getBoundingClientRect().right
          covered += button.getBoundingClientRect().left < names.getBoundingClientRect().right ? 1 : 0
        }

        await userEvent.tab({ shift: back })
        await expectBesideNames(button, names, block)
      }
    }
  }

  // The check means little when the headers could not be put under the names.
  await expect(covered).toBeGreaterThanOrEqual(buttons.length)
}

export const StickyColumnsSortable = meta.story({
  name: 'Vaste namen in een tabel die sorteert',
  parameters: {
    docs: {
      description: {
        story:
          'Zonder plaatsen blijft alleen de naam staan. Een kop die sorteert en de focus krijgt, schuift onder de namen vandaan.',
      },
    },
  },
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready

    const frame = canvasElement.querySelector<HTMLElement>('[data-frame]')!
    const table = canvas.getByRole('table')
    const names = within(table).getByRole('columnheader', { name: 'Club' })
    const buttons = within(within(table).getAllByRole('row')[0]!).getAllByRole('button')
    const sheet = document.createElement('style')
    sheet.textContent = textSpacing

    try {
      // The blocks of the card on a phone of 320 and of 390 pixels wide, without and with the
      // text spacing of WCAG 1.4.12.
      for (const spaced of [false, true]) {
        if (spaced) {
          document.head.append(sheet)
        }

        for (const width of [288, 358]) {
          const block = await scrolledBlock(frame, width)

          await expectFocusBesideNames(block, names, buttons)
        }
      }
    } finally {
      sheet.remove()
    }

    // The focus on the header of the names, or on a link in a name, leaves the table in place.
    const block = await scrolledBlock(frame, 358)
    const link = document.createElement('a')
    link.href = '#testclub'
    link.textContent = 'Testclub'
    within(table).getAllByRole('rowheader')[0]!.append(link)

    try {
      for (const element of [buttons[0]!, link]) {
        block.scrollLeft = 150
        element.focus()
        await expect(element).toHaveFocus()
        await expect(block.scrollLeft).toBe(150)
      }
    } finally {
      link.remove()
    }

    // With the text of the browser at 200% nothing stays, and the focused header is in view.
    document.documentElement.style.fontSize = '200%'

    try {
      const large = await scrolledBlock(frame, 256)
      await waitFor(() => expect(getComputedStyle(names).position).not.toBe('sticky'))
      buttons[0]!.focus()

      for (const button of buttons.slice(1)) {
        await userEvent.tab()
        await expect(button).toHaveFocus()
        const box = button.getBoundingClientRect()
        await expect(box.right).toBeGreaterThan(large.getBoundingClientRect().left)
        await expect(box.left).toBeLessThan(large.getBoundingClientRect().right)
      }
    } finally {
      document.documentElement.style.fontSize = ''
      frame.style.maxInlineSize = '22.4rem'
    }
  },
  render: () => (
    <div data-frame="" style={{ maxInlineSize: '22.4rem' }}>
      <Card aria-labelledby="sorteren-kop">
        <Heading id="sorteren-kop" level={2}>
          Alle clubs
        </Heading>
        <DataTable
          caption="Alle clubs, met verzonnen cijfers"
          columns={['Club', ...rankingColumns]}
          legend={tableLegend(rankingColumns)}
          rows={ranking.map(({ cells, header }) => ({ cells, header }))}
          stickyColumns
        />
      </Card>
    </div>
  ),
})

// Made-up players with the figures of a season: some are not known, the goalkeeper has the nul.
type Player = [
  played: number,
  minutes: number,
  started: number,
  substitutedOff: number,
  substituted: number,
  goals: number,
  assists: null | number,
  minutesPerGoal: null | number,
  yellow: number,
  red: number,
  cleanSheets: null | number,
]

const playerRow = (header: string, sortHeader: string, figures: Player): DataTableRow => {
  const [played, minutes, started, substitutedOff, substituted, goals, assists, minutesPerGoal, yellow, red, nul] =
    figures
  const unknown = { missing: 'niet bekend' } as const

  return {
    cells: [
      played,
      minutes,
      started,
      substitutedOff,
      substituted,
      goals,
      assists ?? unknown,
      assists === null ? unknown : goals + assists,
      minutesPerGoal ?? unknown,
      yellow,
      red,
      nul ?? { missing: 'geen keeper' },
    ],
    header,
    sortHeader,
  }
}

const playerRows: DataTableRow[] = [
  playerRow('Visser', 'Visser', [34, 3060, 34, 0, 0, 0, null, null, 1, 0, 14]),
  playerRow('Jansen', 'Jansen', [30, 2610, 30, 4, 0, 9, 5, 290, 3, 0, null]),
  playerRow('De Vries', 'Vries, de', [29, 2480, 29, 6, 0, 5, 8, 496, 5, 1, null]),
  playerRow('Bakker', 'Bakker', [28, 2210, 26, 9, 2, 7, 3, 316, 2, 0, null]),
  playerRow('Smit', 'Smit', [27, 1900, 22, 7, 5, 4, 6, 475, 6, 0, null]),
  playerRow('Mulder', 'Mulder', [25, 1405, 16, 10, 9, 6, 1, 234, 2, 1, null]),
  playerRow('Peters', 'Peters', [22, 980, 12, 9, 10, 2, 2, 490, 4, 0, null]),
  playerRow('Bos', 'Bos', [19, 610, 6, 5, 13, 1, 0, 610, 0, 0, null]),
]

const playerColumnList = [
  tableColumns.played,
  { ...tableColumns.minutes, key: true },
  tableColumns.started,
  tableColumns.substitutedOff,
  tableColumns.substituted,
  tableColumns.goals,
  tableColumns.assists,
  tableColumns.goalInvolvement,
  { ...tableColumns.minutesPerGoal, startLow: true },
  tableColumns.yellow,
  tableColumns.red,
  tableColumns.cleanSheets,
]

const playerColumns: DataTableProps['columns'] = ['Speler', ...playerColumnList]
const playerLegend = tableLegend(playerColumnList)
const playerGroups = [
  { columns: ['gespeeld', 'minuten'], name: 'Speeltijd' },
  { columns: ['basis', 'gewisseld', 'ingevallen'], name: 'Wissels' },
  { columns: ['doelpunten', 'assists', 'doelpunten en assists', 'minuten per doelpunt'], name: 'Doelpunten' },
  { columns: ['geel', 'rood', 'de nul'], name: 'Kaarten en keepers' },
]

const renderPlayers = (maxInlineSize: string, id: string, title: string, args: Partial<DataTableProps> = {}) => (
  <div style={{ maxInlineSize }}>
    <Card aria-labelledby={id}>
      <Heading id={id} level={2}>
        {title}
      </Heading>
      <DataTable
        caption="Alle spelers van Testclub, met verzonnen cijfers"
        columns={playerColumns}
        legend={playerLegend}
        rows={playerRows}
        {...(args as object)}
      />
    </Card>
  </div>
)

export const RowNumbers = meta.story({
  name: 'Met rijnummers',
  parameters: {
    docs: {
      description: {
        story:
          'Een lange lijst die op elke kolom sorteert, geeft elke rij een nummer. Het nummer hoort bij de plek op het scherm, niet bij de speler: de bovenste rij is altijd 1. Het is geen plaats in een ranglijst, dus er is geen ⋮ voor een gedeelde plaats, en de kop `#` staat niet in de legenda.',
      },
    },
  },
  play: async ({ canvas }) => {
    const numbers = () =>
      canvas
        .getAllByRole('row')
        .slice(1)
        .map((row) => row.querySelector('td')?.textContent)

    await expect(canvas.getByRole('columnheader', { name: 'nummer' })).toBeInTheDocument()
    await expect(numbers().slice(0, 3)).toEqual(['1', '2', '3'])
    await userEvent.click(canvas.getByRole('button', { name: 'assists' }))
    await expect(canvas.getAllByRole('rowheader')[0]).toHaveTextContent('De Vries')
    await expect(numbers().slice(0, 3)).toEqual(['1', '2', '3'])
  },
  render: () => renderPlayers('80rem', 'nummers-kop', 'Alle spelers', { rowNumbers: true }),
})

export const StartingOrder = meta.story({
  name: 'Met een beginvolgorde',
  parameters: {
    docs: {
      description: {
        story:
          'Met `defaultSort` begint de tabel gesorteerd: de server tekent die volgorde, met de pijl en `aria-sort` op de kop, en de kolom is het kerngetal. De derde klik op een kop geeft deze volgorde terug. Een kolom met `startLow`, zoals de minuten per doelpunt, begint met de laagste.',
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('columnheader', { name: 'minuten' })).toHaveAttribute('aria-sort', 'descending')
    await userEvent.click(canvas.getByRole('button', { name: 'minuten per doelpunt' }))
    await expect(canvas.getByRole('columnheader', { name: 'minuten per doelpunt' })).toHaveAttribute(
      'aria-sort',
      'ascending',
    )
    await userEvent.click(canvas.getByRole('button', { name: 'minuten per doelpunt' }))
    await userEvent.click(canvas.getByRole('button', { name: 'minuten per doelpunt' }))
    await expect(canvas.getByRole('columnheader', { name: 'minuten' })).toHaveAttribute('aria-sort', 'descending')
    await expect(canvas.getByRole('status')).toHaveTextContent('De tabel staat weer in de beginvolgorde')
  },
  render: () =>
    renderPlayers('80rem', 'begin-kop', 'Alle spelers', {
      defaultSort: { column: 'minuten', direction: 'descending' },
      rowNumbers: true,
    }),
})

export const MissingData = meta.story({
  name: 'Met ontbrekende gegevens',
  parameters: {
    docs: {
      description: {
        story:
          'Een cel met `missing` is een rustig streepje met een verborgen woord, zoals `niet bekend` of `geen keeper`. Het is niet het rode teken van `DataTable.Mark`, dat de redactie op ontbrekend werk wijst. Zo’n cel staat bij elke richting van het sorteren achteraan.',
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('niet bekend')[0]).toHaveClass('hf-visually-hidden')
    await userEvent.click(canvas.getByRole('button', { name: 'assists' }))
    await userEvent.click(canvas.getByRole('button', { name: 'assists' }))
    await expect(canvas.getAllByRole('rowheader').at(-1)).toHaveTextContent('Visser')
  },
  // A name with a link breaks only at a space, as on the site, also on a phone.
  render: () =>
    renderPlayers('80rem', 'ontbreekt-kop', 'Alle spelers', {
      rows: playerRows.map((row) => ({ ...row, href: '#speler' })),
    }),
})

export const ColumnGroups = meta.story({
  name: 'Kolomgroepen op een telefoon',
  parameters: {
    docs: {
      description: {
        story:
          'Een tabel met veel kolommen toont op een smal blok één groep tegelijk, met een rij knoppen erboven. Rijnummer en naam blijven staan, en de legenda toont alleen de kolommen van de gekozen groep. De tabel opent op de groep met de kolom waarop hij gesorteerd is. Staat die kolom in een andere groep, dan zegt een regel boven de tabel waarop hij gesorteerd is. Op een breed blok staan alle kolommen er, zonder knoppen. De ruimte is die van het blok zelf, niet die van het venster.',
      },
    },
  },
  play: async ({ canvas }) => {
    const tables = canvas.getAllByRole('table')
    const narrow = within(tables[0]?.closest('.hf-data-table-groups') as HTMLElement)

    await expect(narrow.getByRole('button', { name: 'Speeltijd' })).toHaveAttribute('aria-pressed', 'true')
    await expect(narrow.getAllByRole('columnheader')).toHaveLength(4)
    await userEvent.click(narrow.getByRole('button', { name: 'Doelpunten' }))
    await expect(narrow.getByRole('button', { name: 'Doelpunten' })).toHaveFocus()
    await expect(narrow.getByRole('status')).toHaveTextContent(
      'Toont de kolommen van Doelpunten: doelpunten, assists, doelpunten en assists en minuten per doelpunt.',
    )
    await expect(narrow.getAllByRole('columnheader')).toHaveLength(6)
    await expect(narrow.getByText('Gesorteerd op minuten, van hoog naar laag')).toBeVisible()

    const wide = within(tables[1]?.closest('.hf-data-table-groups') as HTMLElement)

    // A row of buttons that is not shown is not in the tree of assistive technology either.
    await expect(wide.queryByRole('group', { name: 'Kolommen' })).not.toBeInTheDocument()
    await expect(wide.getAllByRole('columnheader')).toHaveLength(14)
  },
  render: () => {
    const args = {
      defaultSort: { column: 'minuten', direction: 'descending' },
      groups: playerGroups,
      rowNumbers: true,
    } as const

    return (
      <>
        {renderPlayers('22rem', 'groepen-smal', 'Alle spelers, smal', args)}
        {renderPlayers('80rem', 'groepen-breed', 'Alle spelers, breed', args)}
      </>
    )
  },
})

export const Halves = meta.story({
  name: 'Twee helften van één reeks, naast of onder elkaar',
  render: () => (
    <div style={{ maxInlineSize: '22.5rem' }}>
      <Card aria-labelledby="helften-kop" surface="strong">
        <Heading id="helften-kop" level={2}>
          Doelpunten per kwartier
        </Heading>
        <DataTable.Group pair>
          {[
            { name: 'Eerste helft', quarters: ['1–15', '16–30', '31–45'] },
            { name: 'Tweede helft', quarters: ['46–60', '61–75', '76–90'] },
          ].map(({ name, quarters }) => (
            <DataTable
              caption={`Doelpunten per kwartier, ${name}`}
              columns={[
                name,
                { marker: <BarChart.Swatch tone="positive" />, name: 'voor' },
                { marker: <BarChart.Swatch tone="negative" />, name: 'tegen' },
              ]}
              key={name}
              rows={quarters.map((header, index) => ({ cells: [258 + index * 40, 243 + index * 30], header }))}
              sortable={false}
            />
          ))}
        </DataTable.Group>
      </Card>
    </div>
  ),
})

const roomyHalves = (id: string, title: string, inlineSize: string) => (
  <div style={{ inlineSize }}>
    <Card aria-labelledby={id} surface="strong">
      <Heading id={id} level={2}>
        {title}
      </Heading>
      <DataTable.Group roomy>
        {[1, 18].map((first) => (
          <DataTable
            caption={`${title}: onze plek vanaf ronde ${first}`}
            columns={['Ronde', { abbreviation: '#', key: true, name: 'plek' }, tableColumns.points]}
            contextRowHeaders
            key={first}
            rows={[0, 1, 2].map((index) => ({ cells: [9 - index, first + index * 3], header: String(first + index) }))}
            sortable={false}
          />
        ))}
      </DataTable.Group>
    </Card>
  </div>
)

export const RoomyHalves = meta.story({
  name: 'Twee helften die elk wat meer ruimte vragen',
  parameters: {
    docs: {
      description: {
        story:
          'Met `roomy` op `DataTable.Group` staan twee tabellen pas naast elkaar als elk ruim genoeg is, zoals de twee helften van een seizoen met een rang en punten. Anders staan ze onder elkaar.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    await document.fonts.ready

    const tops = (id: string) =>
      [...canvasElement.querySelectorAll(`[aria-labelledby="${id}"] table`)].map((table) =>
        Math.round(table.getBoundingClientRect().top),
      )

    const [first, second] = tops('helften-smal')
    await expect(second).toBeGreaterThan(first!)

    const [left, right] = tops('helften-breed')
    await expect(right).toBe(left)
  },
  render: () => (
    <>
      {roomyHalves('helften-smal', 'Plek per speelronde, smal', '20rem')}
      {roomyHalves('helften-breed', 'Plek per speelronde, breed', '23rem')}
    </>
  ),
})

const vormColumns = [
  'Ronde',
  'Uitslag',
  { ...tableColumns.points, more: 'narrowest' as const },
  { abbreviation: 'Gem', name: 'Gemiddelde' },
  { abbreviation: '25/26', more: 'tiny' as const, name: 'Gemiddelde in 2025/26' },
]

const vormTable = (id: string, title: string, inlineSize: string) => (
  <div style={{ inlineSize }}>
    <Card aria-labelledby={id}>
      <Heading id={id} level={2}>
        {title}
      </Heading>
      <Disclosure open summary="Per speelronde">
        <DataTable.More about={`kolommen van ${title}`} bleed>
          <DataTable
            caption={`${title}: uitslagen per speelronde`}
            columns={vormColumns}
            contextRowHeaders
            rows={[
              { cells: ['Winst', 3, '2,2', '1,4'], header: '1' },
              { cells: ['Verlies', 0, '1,8', '1,6'], header: '2' },
            ]}
          />
        </DataTable.More>
      </Disclosure>
    </Card>
  </div>
)

export const MoreColumnsInFold = meta.story({
  name: 'Kolommen achter de knop in een uitklapper',
  parameters: {
    docs: {
      description: {
        story:
          'Met `bleed` op `DataTable.More` reikt een tabel in een uitklapper aan elke kant een stapje verder, voor een tabel die er net niet in past. Een kolom met `more: "tiny"` gaat als laatste van allemaal achter de knop, alleen waar het blok heel smal is.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    await document.fonts.ready

    const headers = (id: string) =>
      [...canvasElement.querySelectorAll(`[aria-labelledby="${id}"] thead th`)].filter(
        (cell) => cell.getClientRects().length > 0,
      ).length

    await expect(headers('vorm-smalst')).toBe(3)
    await expect(headers('vorm-smal')).toBe(4)
    await expect(headers('vorm-telefoon')).toBe(5)

    for (const scroll of canvasElement.querySelectorAll('.hf-table-scroll')) {
      await expect(scroll.scrollWidth).toBeLessThanOrEqual(scroll.clientWidth)
    }
  },
  render: () => (
    <>
      {vormTable('vorm-smalst', 'Vorm, heel smal', '18rem')}
      {vormTable('vorm-smal', 'Vorm, smal', '20.5rem')}
      {vormTable('vorm-telefoon', 'Vorm, ruim', '24rem')}
    </>
  ),
})

export const WordsAmongNumbers = meta.story({
  name: 'Woorden in een kolom met cijfers',
  parameters: {
    docs: {
      description: {
        story:
          'Een cel met `wraps`, zoals `Nog niet gespeeld` tussen de aantallen, breekt tussen de woorden als er geen ruimte is voor één regel.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    await document.fonts.ready

    const scroll = canvasElement.querySelector('.hf-table-scroll')!

    await expect(scroll.scrollWidth).toBeLessThanOrEqual(scroll.clientWidth)
  },
  render: () => (
    <div style={{ inlineSize: '14rem' }}>
      <DataTable
        caption="Toeschouwers bij onze thuiswedstrijden"
        columns={[{ date: true, name: 'Wedstrijd' }, 'Aantal']}
        contextRowHeaders
        rows={[
          { cells: [25100], header: '13 aug, Proef Boys', sortHeader: '2026-08-13' },
          {
            cells: [{ sortValue: null, text: 'Nog niet gespeeld', wraps: true }],
            header: '27 aug, Testdorp FC',
            sortHeader: '2026-08-27',
          },
        ]}
      />
    </div>
  ),
})

// Made-up players, one with a long name and one with too few ratings for an average.
const rated = (
  [givenName, surname]: [string, string],
  average: string,
  count: number,
  secondary?: string,
): DataTableRow => ({
  cells: [average, count],
  display: <PlayerName givenName={givenName} surname={surname} />,
  header: `${givenName} ${surname}`,
  words: [average.includes(',') ? `gemiddeld ${average}` : average, count === 1 ? '1 cijfer' : `${count} cijfers`],
  ...(secondary === undefined ? {} : { secondary }),
})

const ratedPlayers: DataTableRow[] = [
  rated(['Wiebren', 'Hooghiemstra-Vandenbroucke'], '7,8', 31, 'Uitblinker'),
  rated(['Jelle', 'de Boer'], '6,4', 29),
  rated(['Sjoerd', 'Terpstra'], 'nog te weinig cijfers', 3),
  // The head coach is the last row, a plain text as in the table of the game Útblinker.
  {
    cells: ['6,8', 27],
    header: 'Hidde Wagenaar (trainer)',
    total: true,
    words: ['gemiddeld 6,8', '27 cijfers'],
  },
]

// A card can have the table behind a disclosure, which takes room too.
const renderRatings = (width: string) => (
  <div style={{ flex: `0 1 ${width}` }}>
    <Card aria-label={`Cijfers, ${width}`}>
      <Disclosure open summary="Alle cijfers">
        <DataTable
          caption={`Cijfers per speler, ${width}`}
          columns={['Speler', { key: true, name: 'Gem' }, { name: 'Cijfers' }]}
          legend={tableLegend([{ abbreviation: 'Gem', name: 'gemiddeld cijfer' }])}
          rows={ratedPlayers}
          sortable={false}
          stack
        />
      </Disclosure>
    </Card>
  </div>
)

export const NarrowRatings = meta.story({
  name: 'Onder elkaar in een smalle kaart, een tabel waar ze past',
  play: async ({ canvasElement }) => {
    const [narrow, wide] = [...canvasElement.querySelectorAll<HTMLElement>('.hf-data-table-stack')]
    const list = within(narrow as HTMLElement).getByRole('list')

    await expect(within(narrow as HTMLElement).queryByRole('table')).not.toBeInTheDocument()
    await expect(within(list).getAllByRole('listitem')).toHaveLength(4)
    await expect(within(list).getByText('nog te weinig cijfers')).toBeVisible()
    await expect(brokenWords([list])).toEqual([])
    await expect(narrow?.scrollWidth).toBeLessThanOrEqual(narrow?.clientWidth ?? 0)
    await expect(within(wide as HTMLElement).getByRole('table')).toBeVisible()
    await expect(within(wide as HTMLElement).queryByRole('list')).not.toBeInTheDocument()
    await expect(brokenWords(wide?.querySelectorAll('tbody th') ?? [])).toEqual([])
  },
  render: () => (
    <div style={{ alignItems: 'start', display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
      {renderRatings('13.1875rem')}
      {renderRatings('28rem')}
    </div>
  ),
})
