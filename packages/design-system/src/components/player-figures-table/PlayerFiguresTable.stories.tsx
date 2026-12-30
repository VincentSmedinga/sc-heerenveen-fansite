import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { DataTable } from '../data-table/DataTable'
import { Heading } from '../heading/Heading'
import { type PlayerFiguresRow, PlayerFiguresTable } from './PlayerFiguresTable'

const meta = preview.meta({
  parameters: {
    docs: {
      description: {
        component: [
          'De cijfers van alle spelers die een wedstrijd speelden, als echte `table`: minuten, basis, gewisseld, ingevallen, doelpunten, assists, geel en rood.',
          'Kies hem voor een lijst van alle spelers van een seizoen; de tabel heeft alleen wie speelde, en de pagina noemt de anderen eronder.',
          'Zet hem in `DataTable.More`: waar weinig ruimte is, wachten basis, gewisseld, ingevallen, geel en rood dan achter "Toon meer", en op de smalste telefoons ook de doelpunten en de assists.',
          'Met hoogstens vier kolommen met cijfers, zoals zonder opstellingen, staan ze er allemaal en is er geen knop.',
          'De pagina geeft het bijschrift en de rijen mee, in de volgorde waarin ze staan: het component sorteert niet.',
          'De eerste kolom nummert de rijen in die volgorde, met 1 voor de bovenste speler.',
          'Weten we de assists van een speler niet, laat `assists` dan weg: de cel toont het rustige streepje.',
          'Hebben we van een speler geen opstelling, laat dan `minutes`, `started`, `substituted`, `substitutedOff` en `assists` weg: de cellen tonen het rustige streepje.',
          'Hebben we van een seizoen geen opstellingen, geef dan `lineUps={false}`: de tabel heeft dan alleen de doelpunten en de kaarten, en met `cards={false}` alleen de doelpunten.',
          'Hij is gebouwd uit `DataTable`-kolommen uit `tableColumns` en `PlayerName`, in een `Card` onder een kop van niveau 2.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/PlayerFiguresTable',
})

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
    substitutedOff: 0,
    surname: 'Proefman',
    yellow: 3,
  },
  {
    assists: 4,
    givenName: 'Gerrit',
    goals: 2,
    id: 2,
    minutes: 1530,
    red: 0,
    started: 17,
    substituted: 0,
    substitutedOff: 1,
    surname: 'Nepper',
    yellow: 1,
  },
  {
    assists: 1,
    givenName: 'Joris',
    goals: 1,
    id: 3,
    minutes: 905,
    red: 1,
    started: 8,
    substituted: 4,
    substitutedOff: 2,
    surname: 'Testvoort',
    yellow: 2,
  },
  {
    assists: 0,
    givenName: 'Jan Willem',
    goals: 0,
    id: 4,
    minutes: 310,
    red: 0,
    started: 1,
    substituted: 5,
    substitutedOff: 3,
    surname: 'Van der Voorbeeldstraat-Proefmans',
    yellow: 0,
  },
  {
    assists: 0,
    goals: 0,
    id: 5,
    minutes: 12,
    red: 0,
    started: 0,
    substituted: 1,
    substitutedOff: 0,
    surname: 'Kopie',
    yellow: 0,
  },
]

const caption = 'Alle spelers die speelden voor sc Heerenveen in het seizoen 2026/27, in de Eredivisie en de KNVB Beker'

const render = () => (
  <div style={{ maxInlineSize: '40rem' }}>
    <Card aria-labelledby="alle-spelers-kop">
      <Heading id="alle-spelers-kop" level={2}>
        Alle spelers
      </Heading>
      <DataTable.More>
        <PlayerFiguresTable caption={caption} rows={rows} />
      </DataTable.More>
    </Card>
  </div>
)

export const Default = meta.story({
  name: 'Alle spelers',
  render,
})

export const UnknownAssists = meta.story({
  name: 'Met onbekende assists',
  render: () => (
    <Card aria-labelledby="alle-spelers-onbekend-kop">
      <Heading id="alle-spelers-onbekend-kop" level={2}>
        Alle spelers
      </Heading>
      <DataTable.More>
        <PlayerFiguresTable
          caption={caption}
          rows={rows.map((row) => (row.assists === 0 ? { ...row, assists: undefined } : row))}
        />
      </DataTable.More>
    </Card>
  ),
})

export const SomeWithoutLineUps = meta.story({
  name: 'Met spelers zonder opstelling',
  render: () => (
    <Card aria-labelledby="deels-zonder-opstelling-kop">
      <Heading id="deels-zonder-opstelling-kop" level={2}>
        Alle spelers
      </Heading>
      <DataTable.More>
        <PlayerFiguresTable
          caption={caption}
          rows={[
            ...rows.slice(0, 3),
            { givenName: 'Sjoerd', goals: 2, id: 6, red: 0, surname: 'Proefstra', yellow: 1 },
          ]}
        />
      </DataTable.More>
    </Card>
  ),
})

const goalRows = rows.map(({ givenName, goals, id, red, surname, yellow }) => ({
  givenName,
  goals,
  id,
  red,
  surname,
  yellow,
}))

const withoutLineUps = 'Alle spelers die speelden voor sc Heerenveen in de beker in het seizoen 2008/09'

export const WithoutLineUps = meta.story({
  name: 'Zonder opstellingen',
  render: () => (
    <div style={{ maxInlineSize: '40rem' }}>
      <Card aria-labelledby="zonder-opstellingen-kop" surface="soft">
        <Heading id="zonder-opstellingen-kop" level={2}>
          Speeltijd per speler
        </Heading>
        <DataTable.More>
          <PlayerFiguresTable caption={withoutLineUps} lineUps={false} rows={goalRows} />
        </DataTable.More>
      </Card>
    </div>
  ),
})

export const WithoutCards = meta.story({
  name: 'Zonder opstellingen en zonder kaarten',
  render: () => (
    <div style={{ maxInlineSize: '40rem' }}>
      <Card aria-labelledby="zonder-kaarten-kop" surface="soft">
        <Heading id="zonder-kaarten-kop" level={2}>
          Speeltijd per speler
        </Heading>
        <DataTable.More>
          <PlayerFiguresTable caption={withoutLineUps} cards={false} lineUps={false} rows={goalRows} />
        </DataTable.More>
      </Card>
    </div>
  ),
})
