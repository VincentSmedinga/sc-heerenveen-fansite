import { expect } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Text } from '../text/Text'
import { AiLabel } from './AiLabel'

const meta = preview.meta({
  component: AiLabel,
  parameters: {
    docs: {
      description: {
        component: [
          'Het label staat direct na een tekst die een taalmodel schreef, zoals de inleiding op de pagina van een speler, zodat de lezer weet wie hem schreef.',
          'Het staat op de regel van de laatste zin. Past het daar niet, dan gaat het in zijn geheel naar de volgende regel. De vonk is versiering: een schermlezer leest alleen de woorden.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Tekst/AiLabel',
})

export const Default = meta.story({
  name: 'Na een alinea',
  // With room for it, the label stands on one line.
  play: async ({ canvas }) => {
    const label = canvas.getByText('Gegenereerd door AI')

    const { height } = label.getBoundingClientRect()

    await expect(height).toBeLessThan(2 * Number.parseFloat(getComputedStyle(label).lineHeight))
  },
  render: () => (
    <Text>
      Testspeler Een kwam in 2020 bij Testclub en speelde daar twee seizoenen. In de beker maakte hij in de 88e minuut
      de winnende treffer. <AiLabel />
    </Text>
  ),
})
