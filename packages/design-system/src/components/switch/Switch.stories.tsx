import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { expectInside, largeTextRoom } from '../../docs/large-text'
import { Switch } from './Switch'

const meta = preview.meta({
  args: { checked: true, label: 'Ververs automatisch', onChange: () => undefined },
  argTypes: {
    checked: { control: 'boolean', description: 'Of de schakelaar aan staat. De pagina houdt dit bij.' },
    description: { control: 'text', description: 'Wat aanvinken doet, in een korte regel onder de tekst.' },
    label: { control: 'text', description: 'Wat de schakelaar bedient, als toestand die aan staat.' },
  },
  component: Switch,
  parameters: {
    docs: {
      description: {
        component:
          'Een schakelaar zet één ding meteen aan of uit, zoals het automatisch verversen van een pagina. Een schermlezer zegt "aan" of "uit".',
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Formulier/Switch',
})

export const On = meta.story({ name: 'Aan' })

export const Off = meta.story({ args: { checked: false }, name: 'Uit' })

export const WithDescription = meta.story({
  args: { description: 'Andere fans zien dan je schermnaam en je punten.', label: 'Mijn naam in de standen' },
  name: 'Met een uitleg',
  parameters: {
    docs: {
      description: {
        story:
          'De uitleg zegt wat aanvinken doet. Hij staat onder de tekst van de schakelaar en hoort bij de schakelaar voor een schermlezer.',
      },
    },
  },
})

export const Narrow = meta.story({
  name: 'Op een smalle plek',
  parameters: {
    docs: {
      description: {
        story: 'Zoals bij grote letters op een telefoon: de tekst breekt af, en de schakelaar blijft binnen zijn plek.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expectInside(canvasElement.querySelector('[data-room]') ?? canvasElement)
  },
  render: (args) => (
    <div data-room style={{ inlineSize: largeTextRoom }}>
      <Switch {...args} />
    </div>
  ),
})
