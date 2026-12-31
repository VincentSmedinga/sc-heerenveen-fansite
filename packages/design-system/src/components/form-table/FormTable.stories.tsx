import { expect, userEvent, within } from 'storybook/test'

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
    matches: [
      match(1, 'Testclub', true, 2, 1, '#wedstrijd-een'),
      match(2, 'Voorbeeld United', false, 2, 2, '#wedstrijd-twee'),
      match(3, 'Proefstad FC', true, 0, 1, '#wedstrijd-drie'),
      match(4, 'Excelsior Proefdorp', false, 3, 1, '#wedstrijd-vier'),
      match(5, 'Testclub', true, 2, 2, '#wedstrijd-vijf'),
    ],
  },
  {
    club: 'Excelsior Proefdorp',
    matches: [
      match(1, 'Proefstad FC', false, 1, 2),
      match(2, 'Testclub', true, 1, 1),
      match(3, 'Voorbeeld United', true, 2, 0),
      match(4, 'sc Heerenveen', true, 1, 3, '#wedstrijd-vier'),
      match(5, 'Voorbeeld United', false, 0, 2),
    ],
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
          'De vorm van een paar clubs: per club de laatste wedstrijden als tekens, en een pijl die de wedstrijden zelf opent, elk als korte regel over de club van de rij met de dag erachter. Kies deze tabel als de lezer wil zien welke wedstrijden achter de tekens zitten; voor alleen de tekens is er `MarkRow`. Zonder JavaScript staan de wedstrijden open.',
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

export const GroteTekst = meta.story({
  // A name of one short line, lower than the arrow, so the marks could run into it.
  args: {
    caption: 'De laatste vijf wedstrijden van sc Heerenveen, Excelsior Proefdorp en AZ',
    // An opponent with a word that is wider than the block of the matches at 190 pixels.
    clubs: [
      ...clubs,
      // With the widest day a page writes: two figures and a wide month.
      { club: 'AZ', matches: [{ ...match(1, 'SV Voorbeeldingahuizen', true, 1, 1), dateText: '28 mei 2026' }] },
    ],
  },
  name: 'Met tekst op 200%',
  play: async ({ canvasElement }) => {
    const room = canvasElement.querySelector<HTMLElement>('[data-room]')!
    const block = room.querySelector('.hf-table-scroll')!
    const linesOfMarks = () =>
      [...room.querySelectorAll('.hf-form-table-under')].map(
        (marks) => new Set([...marks.children].map((mark) => mark.getBoundingClientRect().top)).size,
      )
    // How far the marks of each row start under the bottom of its arrow.
    const underArrow = () =>
      [...room.querySelectorAll('.hf-form-table-row')].map(
        (row) =>
          row.querySelector('.hf-form-table-under')!.getBoundingClientRect().top -
          row.querySelector('button')!.getBoundingClientRect().bottom,
      )
    // Every row is opened, so the matches of each club are measured.
    const buttons = within(room).getAllByRole('button')

    // Text that grows while the window stays as wide, so the browser does not break words.
    document.documentElement.style.fontSize = '200%'

    try {
      await document.fonts.ready
      for (const button of buttons) {
        await userEvent.click(button)
      }

      // The room in the card on a phone of 390, 360 and 320 pixels.
      for (const width of [260, 230, 190]) {
        room.style.inlineSize = `${String(width)}px`
        await expect(block.scrollWidth).toBeLessThanOrEqual(block.clientWidth)

        // Nothing of a short line sticks out of the block of its matches.
        for (const matches of room.querySelectorAll('.hf-form-table-matches')) {
          await expect(matches.scrollWidth).toBeLessThanOrEqual(matches.clientWidth)
        }

        // Five marks don't fit on one line in the narrowest card.
        if (width > 190) {
          await expect(linesOfMarks()).toEqual([1, 1, 1])
        }

        for (const gap of underArrow()) {
          await expect(gap).toBeGreaterThanOrEqual(0)
        }
      }
    } finally {
      document.documentElement.style.fontSize = ''
      room.style.inlineSize = ''
    }
  },
  render: (args) => (
    <Card aria-labelledby="grote-tekst-kop">
      <Heading id="grote-tekst-kop" level={2}>
        Vorm
      </Heading>
      <div data-room>
        <FormTable {...args} />
      </div>
    </Card>
  ),
})
