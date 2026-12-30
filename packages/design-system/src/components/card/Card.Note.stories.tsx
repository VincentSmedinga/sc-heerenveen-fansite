import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { CardLink } from '../card-link/CardLink'
import { Heading } from '../heading/Heading'
import { Text } from '../text/Text'
import { Card } from './Card'
import { CardNote } from './CardNote'

const meta = preview.meta({
  args: {
    children: 'Alleen de Eredivisie. Van 3 van de 34 wedstrijden kennen we de doelpuntenmakers niet.',
  },
  argTypes: {
    children: { control: 'text', description: 'De zinnen van de regel.' },
  },
  component: CardNote,
  parameters: {
    docs: {
      description: {
        component:
          'De regel onder aan een kaart die de cijfers uitlegt of beperkt. Kies het voor wat een kaart telt of wat we niet weten; een kaart heeft er hoogstens één, na de gegevens en de legenda en vóór de bronregel, de link en de balk.',
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Weergave/Card.Note',
})

export const Default = meta.story({
  name: 'Regel onder aan een kaart',
  render: ({ children }) => (
    <Card aria-labelledby="note-voorbeeld">
      <Heading appearance={3} id="note-voorbeeld" level={2}>
        Doelpunten voorbeeld
      </Heading>
      <Text>Testclub scoorde 41 keer.</Text>
      <Card.Note>{children}</Card.Note>
      <CardLink href="#wedstrijden">Alle wedstrijden</CardLink>
    </Card>
  ),
})
