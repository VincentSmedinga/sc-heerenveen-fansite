import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { JumpBar } from './JumpBar'

const meta = preview.meta({
  argTypes: {
    items: { description: 'De links, met per onderdeel eventueel het aantal fouten.' },
    label: { description: 'De naam van de navigatie voor een schermlezer.' },
  },
  component: JumpBar,
  parameters: {
    docs: {
      description: {
        component:
          'Een rij links naar de onderdelen van één lange pagina, zoals een formulier. Op een breed scherm blijft de balk bovenaan staan, en een onderdeel met fouten zegt hoeveel het er zijn.',
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Navigatie/JumpBar',
})

const items = [
  { href: '#gegevens', label: 'Gegevens' },
  { href: '#opstellingen', label: 'Opstellingen' },
  { href: '#doelpunten', label: 'Doelpunten' },
  { href: '#wissels', label: 'Wissels' },
  { href: '#kaarten', label: 'Kaarten' },
  { href: '#strafschoppen', label: 'Strafschoppen' },
]

export const Default = meta.story({
  args: { items, label: 'Onderdelen van de wedstrijdgegevens' },
  name: 'Sprongbalk',
})

export const WithErrors = meta.story({
  args: {
    items: items.map((item) =>
      item.label === 'Opstellingen'
        ? { ...item, errors: 1 }
        : item.label === 'Doelpunten'
          ? { ...item, errors: 2 }
          : item,
    ),
    label: 'Onderdelen van de wedstrijdgegevens',
  },
  name: 'Met fouten',
})
