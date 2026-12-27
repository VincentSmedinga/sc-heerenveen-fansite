import { expect } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Text } from '../text/Text'
import { DotLine } from './DotLine'

const meta = preview.meta({
  argTypes: {
    parts: { description: 'De delen van de regel, in de volgorde waarin je ze leest.' },
    spoken: {
      description: 'Wat een schermlezer na elk deel hoort, behalve na het laatste, zoals een komma.',
    },
  },
  component: DotLine,
  parameters: {
    docs: {
      description: {
        component: [
          'Een regel met losse delen en een middenpunt ertussen, zoals de competitie, de ronde en de dag van een wedstrijd.',
          'Gebruik hem voor elke regel met punten: gaat een deel naar de volgende regel, dan valt de punt daar weg.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Tekst/DotLine',
})

export const Default = meta.story({
  args: { parts: ['Eredivisie', 'Speelronde 18', '1 feb 2003'] },
  name: 'Regel',
  render: (args) => (
    <Text appearance="meta">
      <DotLine {...args} />
    </Text>
  ),
})

export const Narrow = meta.story({
  args: { parts: ['9 gewonnen', '15 gelijk', '52 verloren'] },
  name: 'Smal',
  play: async ({ canvasElement }) => {
    // A line that breaks has no dot character that could begin or end it.
    await expect(canvasElement.querySelector('p')!.textContent).toBe('9 gewonnen 15 gelijk 52 verloren')
  },
  render: (args) => (
    <div style={{ inlineSize: '10rem' }}>
      <Text appearance="meta">
        <DotLine {...args} />
      </Text>
    </div>
  ),
  tags: ['!autodocs'],
})
