import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { Heading } from '../heading/Heading'
import { Text } from '../text/Text'
import { FormTable, type FormTableClub, type FormTableMatch } from './FormTable'

const marks = {
  G: { label: 'gelijk', mark: 'G', tone: 'neutral' },
  V: { label: 'verlies', mark: 'V', tone: 'negative' },
  W: { label: 'winst', mark: 'W', tone: 'positive' },
} as const

const match = (
  id: number,
  opponent: string,
  home: boolean,
  goalsFor: number,
  goalsAgainst: number,
  href?: string,
): FormTableMatch => ({
  date: `2026-10-0${id}`,
  dateText: `${id} okt 2026`,
  goalsAgainst,
  goalsFor,
  home,
  href,
  id,
  mark: marks[goalsFor > goalsAgainst ? 'W' : goalsFor === goalsAgainst ? 'G' : 'V'],
  opponent,
})

const clubs: FormTableClub[] = [
  {
    club: 'sc Heerenveen',
    goalsAgainst: 7,
    goalsFor: 9,
    matches: [
      match(1, 'Testclub', true, 2, 1, '#wedstrijd-een'),
      match(2, 'Voorbeeld United', false, 2, 2, '#wedstrijd-twee'),
      match(3, 'Proefstad FC', true, 0, 1, '#wedstrijd-drie'),
      match(4, 'Excelsior Proefdorp', false, 3, 1, '#wedstrijd-vier'),
      match(5, 'Testclub', true, 2, 2, '#wedstrijd-vijf'),
    ],
    points: 8,
  },
  {
    club: 'Excelsior Proefdorp',
    goalsAgainst: 8,
    goalsFor: 5,
    matches: [
      match(1, 'Proefstad FC', false, 1, 2),
      match(2, 'Testclub', true, 1, 1),
      match(3, 'Voorbeeld United', true, 2, 0),
      match(4, 'sc Heerenveen', true, 1, 3, '#wedstrijd-vier'),
      match(5, 'Voorbeeld United', false, 0, 2),
    ],
    points: 4,
  },
]

const meta = preview.meta({
  args: { caption: 'De laatste vijf wedstrijden van sc Heerenveen en Excelsior Proefdorp', clubs },
  argTypes: {
    caption: { control: 'text', description: 'De naam van de tabel, alleen voor een schermlezer.' },
    clubs: { control: 'object', description: 'De clubs, een rij per club, met hun wedstrijden.' },
  },
  component: FormTable,
  parameters: {
    docs: {
      description: {
        component:
          'De vorm van een paar clubs: per club de laatste wedstrijden als tekens, de punten en de doelpunten, en een pijl die de wedstrijden zelf opent. Kies deze tabel als de lezer wil zien welke wedstrijden achter de tekens zitten; voor alleen de tekens is er `MarkRow`. Zonder JavaScript staan de wedstrijden open.',
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/FormTable',
})

export const Vorm = meta.story({
  name: 'Vorm van twee clubs',
  render: (args) => (
    <Card aria-labelledby="vorm-kop">
      <Heading id="vorm-kop" level={2}>
        Vorm
      </Heading>
      <Text appearance="meta">De laatste vijf in de competitie, de oudste eerst</Text>
      <FormTable {...args} />
    </Card>
  ),
})
