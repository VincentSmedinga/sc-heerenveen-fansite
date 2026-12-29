import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { DataTable } from '../data-table/DataTable'
import { DescriptionList } from '../description-list/DescriptionList'
import { Disclosure } from '../disclosure/Disclosure'
import { GameHeading } from '../game-heading/GameHeading'
import { Winner, winnerAppearances } from './Winner'

const meta = preview.meta({
  args: {
    average: '7,8',
    label: 'Uitblinker vorige wedstrijd',
    line: 'Thuis tegen Testclub, 3–1',
    name: 'Testspeler A',
  },
  argTypes: {
    appearance: {
      control: 'inline-radio',
      description: 'Groot met het rode label, of een kleine ster met de tekst ernaast.',
      options: winnerAppearances,
    },
    average: {
      description:
        'Het gemiddelde cijfer, met een komma, zoals `7,8`. Een schermlezer leest er "gemiddeld cijfer" bij.',
    },
    label: {
      description: 'Het rode label boven de naam, zoals "Uitblinker vorige wedstrijd". Het staat in hoofdletters.',
    },
    line: { description: 'Eén kleine regel onder de naam. Mag leeg zijn.' },
    name: { description: 'De naam, groot.' },
  },
  component: Winner,
  decorators: [
    (Story, { parameters }) =>
      parameters['ownCard'] === true ? (
        <Story />
      ) : (
        <Card as="div">
          <Story />
        </Card>
      ),
  ],
  parameters: {
    docs: {
      description: {
        component: [
          'De ster voor de uitblinker: de speler of trainer met het hoogste gemiddelde van de fans. Het gemiddelde staat in wit midden in de ster, die dezelfde vorm heeft als het watermerk van de Útblinker, en ernaast staan het label, de naam en één kleine regel.',
          'De kleine ster past in een kaart die al zegt dat het om de Útblinker gaat. Het label hoort dan alleen een schermlezer.',
          'Kies hem alleen voor de uitblinker, omdat hij mag opvallen. Elke ster ziet er hetzelfde uit; het label zegt wat de uitblinker is, zoals de beste van alle seizoenen. De ster is versiering en het gemiddelde is gewone tekst; is er weinig ruimte, dan staat de tekst onder de ster.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Weergave/Winner',
})

export const Default = meta.story({
  name: 'Met regel',
  render: (args) => <Winner {...args} />,
})

export const WithoutLine = meta.story({
  args: { label: 'Uitblinker van de wedstrijd', line: undefined },
  name: 'Zonder regel',
  render: (args) => <Winner {...args} />,
})

export const Compact = meta.story({
  args: {
    appearance: 'compact',
    label: 'Uitblinker van de wedstrijd',
    line: 'Gemiddelde van 14 cijfers',
    name: 'Testspeler Met Een Hele Lange Achternaamzonderspaties',
  },
  name: 'Klein',
  render: (args) => <Winner {...args} />,
})

const players = [
  ['Testspeler A', '8,4', 14],
  ['Testspeler B', '7,9', 14],
  ['Testspeler Met Een Hele Lange Achternaam', '7,6', 13],
  ['Testspeler D', '7,4', 12],
] as const

/** The short card of a match: the star, the next two and the table behind a disclosure. */
const ShortCard = ({ open }: { open?: boolean }) => (
  <Card aria-labelledby="utblinker-kop" game="uitblinker">
    <GameHeading id="utblinker-kop" level={2} meta="Van de fans">
      Útblinker
    </GameHeading>
    <Winner
      appearance="compact"
      average="8,4"
      label="Uitblinker van de wedstrijd"
      line="Gemiddelde van 14 cijfers"
      name="Testspeler A"
    />
    <DescriptionList aligned stacked>
      {players.slice(1, 3).map(([name, average]) => (
        <DescriptionList.Item key={name} term={name}>
          {average}
        </DescriptionList.Item>
      ))}
    </DescriptionList>
    <Disclosure open={open === true} summary="Alle cijfers">
      <DataTable
        caption="Cijfers van de fans per speler"
        columns={['Speler', { key: true, name: 'Gem' }, { name: 'Cijfers' }]}
        rows={players.map(([name, average, count]) => ({ cells: [average, count], header: name }))}
        sortable={false}
      />
    </Disclosure>
  </Card>
)

export const InShortCard = meta.story({
  decorators: [
    () => (
      <div style={{ maxWidth: '18.5rem' }}>
        <ShortCard />
      </div>
    ),
  ],
  name: 'In een korte kaart',
  parameters: { ownCard: true },
})

export const InShortCardOpen = meta.story({
  decorators: [
    () => (
      <div style={{ maxWidth: '18.5rem' }}>
        <ShortCard open />
      </div>
    ),
  ],
  name: 'In een korte kaart, open',
  parameters: { ownCard: true },
})
