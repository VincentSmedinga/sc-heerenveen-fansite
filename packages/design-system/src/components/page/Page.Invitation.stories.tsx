import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { ExampleFooter, ExampleHeader } from '../../docs/ExamplePage'
import { Heading } from '../heading/Heading'
import { Text } from '../text/Text'
import { Page } from './Page'

const meta = preview.meta({
  argTypes: {
    href: { description: 'Waar de regel heen gaat.' },
    label: { description: 'De naam van het gebied voor een schermlezer.' },
    text: { description: 'De hele regel, die ook de link is.' },
  },
  component: Page.Invitation,
  parameters: {
    docs: {
      description: {
        component: [
          'Eén rustige regel tussen de inhoud en de footer, die een bezoeker uitnodigt iets te vertellen.',
          'De hele regel is de link, met een envelop achter het laatste woord.',
          'Je kiest hem als de uitnodiging op elke pagina hetzelfde is en niet mag opvallen; een foutpagina vraagt hem niet, met een element met `data-hf-no-invitation` in de inhoud.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
      source: {
        code: `<Page.Invitation href="#meehelpen" label="Help mee" text="Weet je meer? Help mee" />`,
        language: 'tsx',
        type: 'code',
      },
    },
    layout: 'fullscreen',
  },
  tags: ['autodocs'],
  title: 'Componenten/Pagina/Page.Invitation',
})

export const Default = meta.story({
  args: { href: '#meehelpen', label: 'Help mee', text: 'Weet je meer? Help mee' },
  name: 'Uitnodiging',
  render: (args) => (
    <Page>
      <ExampleHeader />
      <Page.Body>
        <Page.Main>
          <Page.Cell>
            <Heading level={1}>Een korte pagina</Heading>
            <Text>De regel staat onder de inhoud, over de strepen boven de footer.</Text>
          </Page.Cell>
        </Page.Main>
      </Page.Body>
      <Page.Invitation {...args} />
      <ExampleFooter />
    </Page>
  ),
})
