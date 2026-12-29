import { expect, userEvent, within } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { DescriptionList } from '../description-list/DescriptionList'
import { Dot } from '../dot-line/DotLine'
import { GameHeading } from '../game-heading/GameHeading'
import { ShowAll } from '../show-all/ShowAll'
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
      description: 'Groot met het rode label, of kleiner met de tekst ernaast.',
      options: winnerAppearances,
    },
    average: {
      description:
        'Het gemiddelde cijfer, met een komma, zoals `7,8`. Een schermlezer leest er "gemiddeld cijfer" bij.',
    },
    gold: {
      control: 'boolean',
      description: 'Gouden stralen in plaats van blauwe, voor de Útblinker van de útblinkers.',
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
          'Voor de uitblinker: de speler of trainer met het hoogste gemiddelde van de fans. Het teken is het pompeblêd van ons embleem met stralen, met het gemiddelde in wit in het blad, en ernaast staan het label, de naam en één kleine regel.',
          'De kleine vorm past in een kaart die al zegt dat het om de Útblinker gaat. Het label hoort dan alleen een schermlezer.',
          'Kies hem alleen voor de uitblinker, omdat hij mag opvallen. Het label zegt wat de uitblinker is. Kies gouden stralen alleen voor de Útblinker van de útblinkers, de beste van alle seizoenen; het label zegt dat er ook bij, zodat het verschil niet aan de kleur hangt. Het teken is versiering en het gemiddelde is gewone tekst; is er weinig ruimte, dan staat de tekst onder het teken.',
          '`Winner.Mark` is het teken alleen, met stippen en zonder cijfer. Zet er altijd het woord of de naam naast.',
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

export const Gold = meta.story({
  args: { gold: true, label: 'Útblinker van de útblinkers', line: 'Gemiddelde van 631 cijfers' },
  name: 'Goud',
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

export const Mark = meta.story({
  decorators: [(Story) => <Story />],
  name: 'Klein teken',
  parameters: { ownCard: true },
  render: () => (
    <Card as="div">
      <p style={{ alignItems: 'center', display: 'flex', gap: '0.25rem' }}>
        <Winner.Mark />
        Uitblinker
      </p>
    </Card>
  ),
})

export const Word = meta.story({
  decorators: [(Story) => <Story />],
  name: 'Teken met het woord',
  parameters: { ownCard: true },
  render: () => (
    <Card as="div">
      <p>
        Jan de Vries
        <Dot className="hf-meta" />
        <Winner.Word />
      </p>
    </Card>
  ),
})

const players = [
  ['Testspeler A', '8,4', 14],
  ['Testspeler B', '7,9', 14],
  ['Testspeler Met Een Hele Lange Achternaam', '7,6', 13],
  ['Testspeler D', '7,4', 12],
] as const

/** The short card of a match: the mark, the next two, and a button for the others. */
const ShortCard = () => (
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
    <ShowAll moreLabel="Toon alle 4 spelers" shown={2} total={players.length - 1}>
      <DescriptionList aligned stacked>
        {players.slice(1).map(([name, average]) => (
          <DescriptionList.Item key={name} term={name}>
            {average}
          </DescriptionList.Item>
        ))}
      </DescriptionList>
    </ShowAll>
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
        <ShortCard />
      </div>
    ),
  ],
  name: 'In een korte kaart, open',
  parameters: { ownCard: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)

    await userEvent.click(canvas.getByRole('button', { name: 'Toon alle 4 spelers' }))
    await expect(canvas.getByText('Testspeler D')).toBeVisible()
  },
})
