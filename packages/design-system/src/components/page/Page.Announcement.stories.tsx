import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { ExampleHeader } from '../../docs/ExamplePage'
import { Heading } from '../heading/Heading'
import { Text } from '../text/Text'
import { Page } from './Page'

const meta = preview.meta({
  argTypes: {
    children: { control: 'text', description: 'Een korte alinea, zonder links.' },
    label: { description: 'De naam van het gebied voor een schermlezer.' },
  },
  component: Page.Announcement,
  parameters: {
    docs: {
      description: {
        component: [
          'Een balk over de hele breedte onder het menu, voor een korte alinea aan elke bezoeker.',
          'Ze is een tint lichter dan de zwarte kop en hoort bij het zwarte thema van de `Page`.',
          'Kies haar alleen voor iets wat elke bezoeker even moet lezen; een melding na een handeling is een `Notice`.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
      source: {
        code: `<Page.Announcement label="Mededeling">Een korte alinea.</Page.Announcement>`,
        language: 'tsx',
        type: 'code',
      },
    },
    layout: 'fullscreen',
  },
  tags: ['autodocs'],
  title: 'Componenten/Pagina/Page.Announcement',
})

export const Default = meta.story({
  args: {
    children: 'Zaterdag is de wedstrijd een uur later. Kijk op de pagina van de wedstrijd voor de nieuwe tijd.',
    label: 'Mededeling',
  },
  name: 'Mededeling',
  render: (args, { globals }) => (
    <Page appearance="black">
      <ExampleHeader dark={globals['theme'] === 'dark'} />
      <Page.Announcement {...args} />
      <Page.Body>
        <Page.Main>
          <Page.Cell>
            <Heading level={1}>Een korte pagina</Heading>
            <Text>De inhoud begint onder de balk.</Text>
          </Page.Cell>
        </Page.Main>
      </Page.Body>
    </Page>
  ),
})
