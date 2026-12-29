import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { Heading } from '../heading/Heading'
import { List } from '../list/List'
import { Text } from '../text/Text'
import { CardColumns } from './CardColumns'

const meta = preview.meta({
  argTypes: {},
  component: CardColumns,
  parameters: {
    docs: {
      description: {
        component: [
          'Kaarten in twee kolommen als er plaats voor is, en anders onder elkaar. Met `columns={3}` zijn het er drie op een brede plaats, twee op een middelbrede en één op een smalle.',
          'De volgorde in de code is de leesvolgorde: de eerste kaart links, de tweede rechts, de derde weer links.',
          'Is één kaart veel langer dan de andere, geef die dan als `lead`: ze krijgt de eerste kolom voor zich alleen en de andere staan ernaast.',
          'Ook de delen van één kaart kunnen zo naast elkaar: geef elk deel als doorzichtige `Card`.',
          'Hij is gebouwd uit `Card`, die hij naast elkaar zet.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/CardColumns',
})

const lengths = [8, 2, 3, 6, 2, 4]
const letters = ['A', 'B', 'C', 'D', 'E', 'F']

export const Standaard = meta.story({
  render: (args) => (
    <CardColumns {...args}>
      {letters.map((letter, index) => (
        <Card key={letter}>
          <Heading level={2}>{letter}</Heading>
          {Array.from({ length: lengths[index] ?? 2 }, (_, line) => (
            <Text key={line}>Regel {line + 1}</Text>
          ))}
        </Card>
      ))}
    </CardColumns>
  ),
})

export const DrieKolommen = meta.story({
  args: { columns: 3 },
  render: (args) => (
    <CardColumns {...args}>
      {letters.map((letter, index) => (
        <Card key={letter}>
          <Heading level={2}>{letter}</Heading>
          {Array.from({ length: lengths[index] ?? 2 }, (_, line) => (
            <Text key={line}>Regel {line + 1}</Text>
          ))}
        </Card>
      ))}
    </CardColumns>
  ),
})

export const EvenHoog = meta.story({
  args: { columns: 3, equal: true },
  name: 'Even hoog',
  parameters: {
    docs: {
      description: {
        story:
          'Met `equal` zijn kaarten naast elkaar even hoog: de hoogste kaart bepaalt de hoogte van de rij. Dat past bij een paar kaarten van één soort in één rij. Onder elkaar houdt elke kaart zijn eigen hoogte.',
      },
    },
  },
  render: (args) => (
    <CardColumns {...args}>
      {letters.slice(0, 3).map((letter, index) => (
        <Card key={letter}>
          <Heading level={2}>{letter}</Heading>
          {Array.from({ length: lengths[index] ?? 2 }, (_, line) => (
            <Text key={line}>Regel {line + 1}</Text>
          ))}
        </Card>
      ))}
    </CardColumns>
  ),
})

export const EenRij = meta.story({
  args: { row: true },
  name: 'Eén rij',
  parameters: {
    docs: {
      description: {
        story:
          'Met `row` staan alle kaarten op een brede plaats in één rij, even breed en even hoog, hoeveel het er ook zijn. Ontbreekt er een, dan vullen de andere de rij. Op een smalle plaats staan ze onder elkaar.',
      },
    },
  },
  render: (args) => (
    <CardColumns {...args}>
      {letters.slice(0, 3).map((letter, index) => (
        <Card key={letter}>
          <Heading level={2}>{letter}</Heading>
          {Array.from({ length: lengths[index] ?? 2 }, (_, line) => (
            <Text key={line}>Regel {line + 1}</Text>
          ))}
        </Card>
      ))}
    </CardColumns>
  ),
})

export const EersteKaartApart = meta.story({
  args: { columns: 3 },
  render: (args) => (
    <CardColumns
      {...args}
      lead={
        <Card>
          <Heading level={2}>Lange kaart</Heading>
          {Array.from({ length: 24 }, (_, line) => (
            <Text key={line}>Regel {line + 1}</Text>
          ))}
        </Card>
      }
    >
      {letters.map((letter, index) => (
        <Card key={letter}>
          <Heading level={2}>{letter}</Heading>
          {Array.from({ length: lengths[index] ?? 2 }, (_, line) => (
            <Text key={line}>Regel {line + 1}</Text>
          ))}
        </Card>
      ))}
    </CardColumns>
  ),
})

export const DelenVanEenKaart = meta.story({
  name: 'Delen van één kaart',
  render: (args) => (
    <Card>
      <Heading level={2}>Mutaties</Heading>
      <CardColumns {...args}>
        {['Erin', 'Eruit'].map((part) => (
          <Card as="div" key={part} surface="transparent">
            <Heading level={3}>{part} (2)</Heading>
            <List>
              <List.Item>Proefspeler Een</List.Item>
              <List.Item>Proefspeler Twee</List.Item>
            </List>
          </Card>
        ))}
      </CardColumns>
    </Card>
  ),
})

export const SmalleDelen = meta.story({
  args: { compact: true },
  name: 'Smalle delen naast elkaar',
  parameters: {
    docs: {
      description: {
        story:
          'Met `compact` staan twee korte delen van één kaart al naast elkaar in een smalle kaart en op een telefoon. Met grote tekst staan ze onder elkaar.',
      },
    },
  },
  render: (args) => (
    <div style={{ maxInlineSize: '20rem' }}>
      <Card>
        <Heading level={2}>De nul gehouden</Heading>
        <CardColumns {...args}>
          {['Thuis', 'Uit'].map((part) => (
            <Card as="div" key={part} surface="transparent">
              <Heading level={3}>{part}</Heading>
              <List lines role="list">
                <List.Item>
                  <Text>Testdorp FC {part === 'Thuis' ? '2–0' : '0–1'}</Text>
                  <Text appearance="meta">Eredivisie · Speelronde 9</Text>
                </List.Item>
                <List.Item>
                  <Text>SV Proefdorp {part === 'Thuis' ? '1–0' : '0–3'}</Text>
                  <Text appearance="meta">Eredivisie · Speelronde 4</Text>
                </List.Item>
              </List>
            </Card>
          ))}
        </CardColumns>
      </Card>
    </div>
  ),
})

export const Breed = meta.story({
  args: { wide: true },
  name: 'Twee brede kaarten',
  parameters: {
    docs: {
      description: {
        story:
          'Met `wide` staan twee kaarten met een tabel om in te vullen pas naast elkaar waar elk een rij op één regel houdt.',
      },
    },
  },
  render: (args) => (
    <CardColumns {...args}>
      {['Thuisclub', 'Uitclub'].map((club) => (
        <Card key={club}>
          <Heading level={2}>Wissels {club}</Heading>
          <Text>Geen wissels.</Text>
        </Card>
      ))}
    </CardColumns>
  ),
})
