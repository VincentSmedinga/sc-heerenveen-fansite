import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { CardLink } from '../card-link/CardLink'
import { OwnPointsCard } from './OwnPointsCard'

const meta = preview.meta({
  argTypes: {
    children: { control: false, description: 'Wat onder de getallen staat, zoals een link naar je eigen invoer.' },
    figures: {
      description:
        'De getallen: de punten van het seizoen eerst, groot, en daarna de kleinere, zoals je plaats. Elk getal heeft het getal zelf (`figure`) en de woorden eronder (`label`).',
      table: { type: { summary: '{ figure: string; label: string }[]' } },
    },
    id: { control: 'text', description: 'Het id van de kop.' },
  },
  component: OwnPointsCard,
  parameters: {
    docs: {
      description: {
        component: [
          'De kaart "Je punten" zet de eigen score van een fan klein en in sterk blauw bovenaan de zijkolom van een spel. De rest van die kolom is zacht blauw, zodat deze kaart de enige is die over de fan zelf gaat.',
          'Kies hem voor een fan met login; zonder login is er "In cijfers".',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/OwnPointsCard',
})

export const Default = meta.story({
  args: {
    figures: [
      { figure: '165', label: 'dit seizoen' },
      { figure: '3e', label: 'in de stand' },
    ],
  },
  name: 'Punten en plaats',
})

export const WithLink = meta.story({
  args: {
    children: <CardLink href="#voorspellingen">Al je voorspellingen</CardLink>,
    figures: [
      { figure: '165', label: 'dit seizoen' },
      { figure: '3e', label: 'in de stand' },
    ],
  },
  name: 'Met een link',
})

export const OnlyPoints = meta.story({
  args: { figures: [{ figure: '12', label: 'dit seizoen' }] },
  name: 'Alleen punten',
})
