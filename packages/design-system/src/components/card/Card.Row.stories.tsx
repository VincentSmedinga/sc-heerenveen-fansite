import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { CardLink } from '../card-link/CardLink'
import { Heading } from '../heading/Heading'
import { Link } from '../link/Link'
import { Text } from '../text/Text'
import { Card } from './Card'
import { CardRow } from './CardRow'

const meta = preview.meta({
  argTypes: {
    children: { control: false, description: 'Een paar korte delen, zoals een `CardLink` en een regel tekst.' },
  },
  component: CardRow,
  parameters: {
    docs: {
      description: {
        component:
          'Een paar korte delen onderaan een kaart, op één regel als daar ruimte voor is en anders onder elkaar. Kies het voor een link met een korte regel ernaast; een knop om verder te gaan hoort in `Card.Strip`.',
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Weergave/Card.Row',
})

export const Default = meta.story({
  args: { children: undefined },
  name: 'Link met een regel',
  render: () => (
    <Card aria-labelledby="regel-onderaan">
      <Heading id="regel-onderaan" level={2}>
        Fan ’e tribune
      </Heading>
      <Card.Row>
        <CardLink href="#schrijf">Schrijf zelf een stukje</CardLink>
        <Text appearance="meta">
          Wil je een stukje laten weghalen? <Link href="#weghalen">Laat het ons weten</Link>.
        </Text>
      </Card.Row>
    </Card>
  ),
})
