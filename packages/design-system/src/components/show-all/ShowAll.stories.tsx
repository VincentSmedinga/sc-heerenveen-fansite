import { expect, userEvent, within } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { DataTable } from '../data-table/DataTable'
import { DescriptionList } from '../description-list/DescriptionList'
import { KeyFigures } from '../key-figures/KeyFigures'
import { List } from '../list/List'
import { PlayerList } from '../player-list/PlayerList'
import { PredictionList } from '../prediction-list/PredictionList'
import { ShortMatch } from '../short-match/ShortMatch'
import { ShowAll } from './ShowAll'

// Made-up players and clubs.
const players = [
  'Wouter Proefman',
  'Gerrit Nepper',
  'Joris Testvoort',
  'Rick Demo',
  'Sander Voorbeeld',
  'Bram Schets',
  'Teun Kladblok',
]

const ranking = (
  <DataTable
    caption="De spelers van hoog naar laag op cijfer"
    columns={['Speler', { key: true, name: 'Gemiddeld cijfer' }]}
    legend="Gemiddeld cijfer: het gemiddelde van alle cijfers."
    rows={players.map((header, index) => ({
      cells: [(8.4 - index * 0.3).toFixed(1).replace('.', ',')],
      header,
      // A name with a link breaks only at a space, as on the site, also on a phone.
      href: '#speler',
      position: index + 1,
    }))}
    // The players stand in the order of the ranking.
    sortable={false}
  />
)

const sortableTable = (
  <DataTable
    appearance="text"
    caption="De clubtopscorer per seizoen, met zijn doelpunten"
    columns={['Seizoen', 'Speler', 'Doelpunten']}
    rows={players.map((player, index) => ({
      cells: [player, [9, 21, 14, 7, 18, 11, 16][index]!],
      header: `${2025 - index}/${(26 - index).toString().padStart(2, '0')}`,
    }))}
  />
)

const matches = (
  <PredictionList
    aria-label="Eerdere wedstrijden"
    items={['Alkmaar', 'Breda', 'Coevorden', 'Delft'].map((opponent, index) => ({
      match: {
        competition: 'Eredivisie',
        dateTime: '2026-11-29',
        home: true,
        opponent,
        round: `Speelronde ${14 - index}`,
        status: 'scheduled' as const,
        time: 'zo 29 nov',
      },
      points: 12 - index,
      prediction: 'Proefman, Nepper, Testvoort, Demo',
    }))}
  />
)

const playedMatches = (
  <List aria-label="Gespeelde wedstrijden" lines role="list">
    {['Alkmaar', 'Breda', 'Coevorden', 'Delft'].map((opponent, index) => (
      <List.Item key={opponent}>
        <ShortMatch goalsAgainst={1} goalsFor={index} home={index % 2 === 0} opponent={opponent} />
      </List.Item>
    ))}
  </List>
)

const meta = preview.meta({
  argTypes: {
    children: {
      control: false,
      description:
        'Een tabel, een `PredictionList`, een `PlayerList`, een `FigureList`, een `BarList`, een `DescriptionList` of een `List` met lijnen met alle regels, met de legenda.',
    },
    closedNote: {
      control: 'text',
      description: 'Een zin over wat de dichte lijst weglaat. Als de lijst open is, gaat hij weg.',
    },
    later: { control: false, description: 'Wat na de lijst komt als hij open is, zoals kerngetallen.' },
    lessLabel: { control: 'text', description: 'De tekst van de knop als de lijst open is.' },
    moreLabel: { control: 'text', description: 'De tekst van de knop als de lijst dicht is. Hij zegt wat erbij komt.' },
    narrow: {
      control: 'boolean',
      description:
        'Verbergt de regels en toont de knop alleen in een blok van minder dan 32rem, zoals een telefoon. In een breder blok staan alle regels er, in kolommen.',
    },
    shown: { control: 'number', description: 'Hoeveel regels er staan als de lijst dicht is.' },
    total: { control: false, description: 'Hoeveel regels de lijst heeft.' },
  },
  component: ShowAll,
  parameters: {
    docs: {
      description: {
        component: [
          'Toont de eerste regels van een tabel of lijst, met een knop voor de rest. Met `narrow` doet hij dat alleen op een smal blok, en heeft een breed blok alle regels. Het blijft één lijst: één bijschrift, één legenda, en sorteren gaat over alle regels.',
          'Kies dit als de rest van dezelfde lijst komt. Kies een `Disclosure` als er iets anders achter zit, zoals uitleg, een tabel bij een grafiek of een actie.',
          'Zonder JavaScript en op papier staan alle regels er en is er geen knop.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Weergave/ShowAll',
})

export const Default = meta.story({
  args: { children: ranking, moreLabel: 'Toon alle 7 spelers', shown: 3, total: players.length },
  name: 'Dicht',
})

export const Open = meta.story({
  args: { children: ranking, moreLabel: 'Toon alle 7 spelers', shown: 3, total: players.length },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Toon alle 7 spelers' })

    await userEvent.click(button)
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect(within(canvasElement).getByText('Teun Kladblok')).toBeVisible()
  },
})

export const Sortable = meta.story({
  args: { children: sortableTable, moreLabel: 'Toon alle 7 seizoenen', shown: 3, total: players.length },
  name: 'Met een sorteerbare tabel',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)

    await expect(canvas.getByText('Teun Kladblok')).not.toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Doelpunten' }))
    // The second row of the page has the most goals, so it stays, and the first one goes.
    await expect(canvas.getByText('Gerrit Nepper')).toBeVisible()
    await expect(canvas.getByText('Wouter Proefman')).not.toBeVisible()
  },
})

export const WithList = meta.story({
  args: { children: matches, moreLabel: 'Toon alle 4 wedstrijden', shown: 2, total: 4 },
  name: 'Met een lijst',
})

export const WithLinedList = meta.story({
  args: { children: playedMatches, moreLabel: 'Toon alle 4 wedstrijden', shown: 2, total: 4 },
  name: 'Met een lijst met lijnen',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)

    await expect(canvas.getByText('Coevorden', { exact: false })).not.toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Toon alle 4 wedstrijden' }))
    await expect(canvas.getByText('Coevorden', { exact: false })).toBeVisible()
  },
})

export const WithNote = meta.story({
  args: {
    children: ranking,
    closedNote: '7 spelers met hetzelfde cijfer',
    moreLabel: 'Toon alle 7 spelers',
    shown: 0,
    total: players.length,
  },
  name: 'Met een zin in plaats van regels',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)

    await expect(canvas.getByText('Teun Kladblok')).not.toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Toon alle 7 spelers' }))
    await expect(canvas.getByText('Teun Kladblok')).toBeVisible()
    await expect(canvas.queryByText('7 spelers met hetzelfde cijfer')).toBeNull()
  },
})

export const WithLater = meta.story({
  args: {
    children: (
      <DescriptionList aligned stacked>
        {players.map((player, index) => (
          <DescriptionList.Item key={player} term={player}>
            {(8.4 - index * 0.3).toFixed(1).replace('.', ',')}
          </DescriptionList.Item>
        ))}
      </DescriptionList>
    ),
    later: (
      <KeyFigures
        figures={[
          { figure: '6,9', label: 'gemiddeld cijfer' },
          { figure: '54', label: 'fans' },
        ]}
      />
    ),
    moreLabel: 'Toon alle 7 spelers en cijfers',
    shown: 2,
    total: players.length,
  },
  name: 'Met iets na de lijst',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)

    await expect(canvas.getByText('Teun Kladblok')).not.toBeVisible()
    await expect(canvas.getByText('fans')).not.toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Toon alle 7 spelers en cijfers' }))
    await expect(canvas.getByText('Teun Kladblok')).toBeVisible()
    await expect(canvas.getByText('fans')).toBeVisible()
  },
})

export const OnlyNarrow = meta.story({
  name: 'Alleen op een telefoon: een lijst van drie kolommen heeft op een brede kaart alle regels',
  render: () => {
    const coaches = players.map((surname, index) => ({
      facts: index % 3 === 0 ? 'interim · feb 2022 – jun 2022' : 'jul 2022 – jun 2024',
      key: surname,
      rest: 'Voornaam',
      surname,
    }))

    return (
      <div className="hf-flow">
        {['70rem', '18rem'].map((width) => (
          <div key={width} style={{ maxInlineSize: width }}>
            <ShowAll moreLabel="Toon alle 7 spelers" narrow shown={3} total={coaches.length}>
              <PlayerList columns={3} order="given-first" players={coaches} />
            </ShowAll>
          </div>
        ))}
      </div>
    )
  },
})
