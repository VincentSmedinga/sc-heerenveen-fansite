import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Tag } from '../tag/Tag'
import { GradeList } from './GradeList'

const match = { home: true, href: '#wedstrijd', linkContext: '10 apr 2004', opponent: 'Testclub' }

const meta = preview.meta({
  args: {
    'aria-label': 'Wedstrijden met een cijfer',
    items: [
      {
        detail: '10 apr 2004',
        grade: '8,9',
        key: 'a',
        mark: <Tag tone="uitblinker">Uitblinker</Tag>,
        match: { ...match, goalsAgainst: 0, goalsFor: 4 },
      },
      {
        detail: 'Beker · 3 apr 2004',
        grade: '5,2',
        key: 'b',
        match: { ...match, goalsAgainst: 2, goalsFor: 1, home: false, linkContext: '3 apr 2004' },
      },
      {
        detail: '27 mrt 2004',
        grade: '10,0',
        key: 'c',
        match: { extraTime: true, goalsAgainst: 1, goalsFor: 1, home: true, opponent: 'Sportclub Testdorp' },
      },
    ],
  },
  argTypes: { items: { description: 'De wedstrijden met hun cijfer, in de volgorde van de lijst.' } },
  component: GradeList,
  parameters: { docs: { page: ControlsDocsPage } },
  tags: ['autodocs'],
  title: 'Patronen/GradeList',
})

export const Default = meta.story({ name: 'Cijfers' })
