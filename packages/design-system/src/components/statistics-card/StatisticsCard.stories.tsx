import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { StatisticsCard } from './StatisticsCard'

const meta = preview.meta({
  argTypes: {
    figures: {
      description:
        'De getallen, het van dit seizoen eerst en dan dat van het archief. Elk getal heeft het getal zelf (`figure`) en de woorden die zeggen wat het telt (`label`).',
      table: { type: { summary: '{ figure: string; label: string }[]' } },
    },
    id: {
      control: 'text',
      description: 'Het id van de verborgen kop. Een pagina met twee van deze kaarten geeft elk een eigen id.',
    },
  },
  component: StatisticsCard,
  parameters: {
    docs: {
      description: {
        component: [
          'De kaart "In cijfers" laat een bezoeker zonder login in een paar kleine getallen zien hoeveel fans meedoen, dit seizoen en in het archief van de Fansite. Kies hem voor de zijkolom van een spel; voor grote getallen bovenaan een pagina zijn er de kerngetallen.',
          'De kop staat in het document voor schermlezers en is voor ogen verborgen. Elk getal leest als één zin.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/StatisticsCard',
})

export const Default = meta.story({
  args: {
    figures: [
      { figure: '6', label: 'fans voorspelden dit seizoen' },
      { figure: '17.119', label: 'voorspellingen in het archief van de Fansite, 2001 tot 2007' },
    ],
  },
  name: 'Het seizoen en het archief',
})

export const SeasonOnly = meta.story({
  args: {
    figures: [
      { figure: '3', label: 'fans kozen dit seizoen hun vier' },
      { figure: 'Nieuw', label: 'dit seizoen: de eerste stand is van jou en de anderen' },
    ],
  },
  name: 'Een spel zonder archief',
  parameters: {
    docs: {
      description: {
        story:
          'Een spel dat de Fansite van toen niet had, laat het archief weg en zegt in plaats daarvan wat er nieuw is.',
      },
    },
  },
})

export const ArchiveOnly = meta.story({
  args: {
    figures: [
      { figure: '42', label: 'Fantesten in het archief van de Fansite, 2001 tot 2005' },
      { figure: '2.052', label: 'keer gespeeld, toen' },
    ],
  },
  name: 'Alleen het archief',
})
