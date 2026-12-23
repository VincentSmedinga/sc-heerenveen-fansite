import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Text } from '../text/Text'
import { ShirtNumber } from './ShirtNumber'

const meta = preview.meta({
  component: ShirtNumber,
  parameters: {
    docs: {
      description: {
        component:
          'Een rugnummer in een regel, zoals naast een seizoen. Droeg een speler in één seizoen twee nummers, dan staan beide er, met een pijl. Een schermlezer hoort "rugnummer" en "daarna" in plaats van "nr." en de pijl. Voor een kolom waarin je een nummer opzoekt, zoals in de selectie, is een gewoon getal genoeg.',
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Tekst/ShirtNumber',
})

export const Default = meta.story({
  args: { number: 35 },
  name: 'Eén nummer',
  render: (args) => (
    <Text>
      <ShirtNumber {...args} />
    </Text>
  ),
})

export const Changed = meta.story({
  args: { number: 1, previous: 22 },
  name: 'Een ander nummer tijdens het seizoen',
  render: (args) => (
    <Text>
      <ShirtNumber {...args} />
    </Text>
  ),
})
