import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { SignLegend } from './SignLegend'

const meta = preview.meta({
  args: {
    items: [
      { abbreviation: 'n.v.', name: 'na verlenging' },
      { abbreviation: 'n.s.', name: 'na strafschoppen' },
    ],
    notes: ['Een streepje: van die wedstrijd kennen we het aantal niet.'],
  },
  argTypes: {
    id: { control: false },
    items: { control: 'object', description: 'De afkortingen en tekens met hun betekenis.' },
    notes: { control: 'object', description: 'De uitleg zonder eigen item, elk op een eigen regel.' },
  },
  component: SignLegend,
  parameters: {
    docs: {
      description: {
        component:
          'De uitleg van tekens onder gegevens die geen tabel met een eigen legenda zijn, zoals een lijst wedstrijden. Kies het direct onder de gegevens, in de vorm van de legenda onder een tabel.',
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Weergave/SignLegend',
})

export const Default = meta.story({ name: 'Uitleg van tekens' })
