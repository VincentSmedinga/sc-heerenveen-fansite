import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { Heading } from '../heading/Heading'
import { RefereeList, type RefereeListReferee } from './RefereeList'

const referees: RefereeListReferee[] = [
  {
    country: 'AT',
    givenName: 'Test',
    id: 'een',
    matches: [
      {
        competition: 'UEFA Cup',
        date: '2012-12-12',
        dateText: '12 dec 2012',
        goalsAgainst: 1,
        goalsFor: 2,
        home: true,
        href: '#wedstrijd-een',
        id: 1,
        opponent: 'Testclub',
      },
      {
        competition: 'UEFA Cup',
        date: '2004-10-28',
        dateText: '28 okt 2004',
        goalsAgainst: 1,
        goalsFor: 1,
        home: false,
        href: '#wedstrijd-twee',
        id: 2,
        opponent: 'Voorbeeld United',
      },
    ],
    surname: 'de Voorbeeldfluiter',
    years: '2004–2012',
  },
  {
    country: null,
    givenName: 'Proef',
    id: 'twee',
    matches: [
      {
        competition: 'Intertoto Cup',
        date: '2006-07-15',
        dateText: '15 jul 2006',
        goalsAgainst: 0,
        goalsFor: 1,
        home: true,
        id: 3,
        opponent: 'Proefstad FC',
      },
    ],
    surname: 'Zonderland',
    years: '2006',
  },
]

const meta = preview.meta({
  args: { referees },
  argTypes: {
    referees: { control: 'object', description: 'De scheidsrechters, in de volgorde van de lijst.' },
  },
  component: RefereeList,
  parameters: {
    docs: {
      description: {
        component:
          'De lijst toont scheidsrechters die ons zelden meer dan een paar keer floten. Elke rij heeft de vlag, de naam met de jaren en het aantal wedstrijden, en een pijl die die wedstrijden opent. Kies deze lijst als er per naam maar één cijfer is; met meer cijfers past een tabel beter.',
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Weergave/RefereeList',
})

export const Voorbeeld = meta.story({
  render: (args) => (
    <Card aria-labelledby="scheidsrechters">
      <Heading id="scheidsrechters" level={2}>
        Scheidsrechters in Europa
      </Heading>
      <RefereeList {...args} />
    </Card>
  ),
})

export const OnbekendLand = meta.story({
  args: { referees: [referees[1]!, referees[0]!] },
  name: 'Onbekend land',
  parameters: {
    docs: {
      description: { story: 'Zonder bekend land blijft de plek van de vlag leeg, zodat de namen onder elkaar staan.' },
    },
  },
  render: (args) => <RefereeList {...args} />,
})
