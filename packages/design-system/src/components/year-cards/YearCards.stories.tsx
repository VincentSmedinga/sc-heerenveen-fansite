import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { tableColumns } from '../table-columns'
import { Text } from '../text/Text'
import { YearCards } from './YearCards'

const meta = preview.meta({
  component: YearCards,
  parameters: {
    docs: {
      description: {
        component: [
          'Een kaart per jaar, naast elkaar: een lijst van maanden met één cijfer erachter, zoals de gemiddelde score van een oude Fantest.',
          'Kies hem voor een archief dat in jaren is verdeeld en waarvan elke regel naar een eigen pagina gaat. Het cijfer heeft een pictogram in de kop, dus zet op de pagina één zin erboven die zegt wat het betekent.',
          'Hij is gebouwd uit `CardColumns`, `Card` en `DataTable`.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Weergave/YearCards',
})

const month = (name: string, average: string) => ({ cells: [average], header: name, href: `/fans/fantest/${name}` })

const years = [
  {
    rows: [month('oktober', '4,1'), month('september', '5,2'), month('augustus', '4,8'), month('juli', '5,0')],
    year: 2005,
  },
  { rows: [month('december', '4,4'), month('november', '5,1'), month('oktober', '4,0')], year: 2004 },
  { rows: [month('december', '4,9'), month('november', '5,3')], year: 2003 },
]

export const Standaard = meta.story({
  args: { figure: tableColumns.average, label: 'Maand', name: 'Fantest', years },
  render: (args) => (
    <>
      <Text appearance="meta">Archief van de Fansite. Het teken Ø is de gemiddelde score.</Text>
      <YearCards {...args} />
    </>
  ),
})
