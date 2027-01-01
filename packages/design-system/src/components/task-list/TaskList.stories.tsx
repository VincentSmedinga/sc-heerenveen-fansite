import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { Heading } from '../heading/Heading'
import { TaskList } from './TaskList'

const meta = preview.meta({
  argTypes: {
    tasks: { description: 'De taken, de meest dringende bovenaan.' },
  },
  component: TaskList,
  parameters: {
    docs: {
      description: {
        component:
          'Een takenlijst zegt wat er wacht, waar je het doet en sinds wanneer, met per regel een label, een link en het moment. Kies hem voor werk van de redactie; een lijst zonder label en moment is een `List`.',
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/TaskList',
})

export const Default = meta.story({
  args: {
    tasks: [
      {
        href: '#feed',
        label: 'De feed van Testkrant mislukt',
        moment: 'sinds gisteren 14:10',
        tag: 'Storing',
        tone: 'attention',
      },
      {
        href: '#berichten',
        label: '2 berichten van bezoekers',
        moment: 'oudste 2 dagen',
        tag: 'Wacht op jou',
        tone: 'todo',
      },
      { href: '#wedstrijd', label: 'Verslag maken: sc Heerenveen - Testclub', tag: 'Wedstrijd', tone: 'todo' },
    ],
  },
  name: 'Takenlijst',
  render: (args) => (
    <Card surface="soft">
      <Heading level={2}>Te doen</Heading>
      <TaskList {...args} />
    </Card>
  ),
})
