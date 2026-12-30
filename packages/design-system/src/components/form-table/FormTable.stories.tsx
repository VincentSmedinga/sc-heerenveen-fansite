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
  homeClub: string,
  homeGoals: number,
  awayClub: string,
  awayGoals: number,
  mark: keyof typeof marks,
  href?: string,
): FormTableMatch => ({
  awayClub,
  awayGoals,
  date: `2026-10-0${id}`,
  dateText: `${id} okt 2026`,
  homeClub,
  homeGoals,
  href,
  id,
  mark: marks[mark],
})

const clubs: FormTableClub[] = [
  {
    club: 'sc Heerenveen',
    goalsAgainst: 7,
    goalsFor: 9,
    matches: [
      match(1, 'sc Heerenveen', 2, 'Testclub', 1, 'W', '#wedstrijd-een'),
      match(2, 'Voorbeeld United', 2, 'sc Heerenveen', 2, 'G', '#wedstrijd-twee'),
      match(3, 'sc Heerenveen', 0, 'Proefstad FC', 1, 'V', '#wedstrijd-drie'),
      match(4, 'Excelsior Proefdorp', 1, 'sc Heerenveen', 3, 'W', '#wedstrijd-vier'),
      match(5, 'sc Heerenveen', 2, 'Testclub', 2, 'G', '#wedstrijd-vijf'),
    ],
    points: 8,
  },
  {
    club: 'Excelsior Proefdorp',
    goalsAgainst: 8,
    goalsFor: 5,
    matches: [
      match(1, 'Proefstad FC', 2, 'Excelsior Proefdorp', 1, 'V'),
      match(2, 'Excelsior Proefdorp', 1, 'Testclub', 1, 'G'),
      match(3, 'Excelsior Proefdorp', 2, 'Voorbeeld United', 0, 'W'),
      match(4, 'Excelsior Proefdorp', 1, 'sc Heerenveen', 3, 'V', '#wedstrijd-vier'),
      match(5, 'Voorbeeld United', 2, 'Excelsior Proefdorp', 0, 'V'),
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
