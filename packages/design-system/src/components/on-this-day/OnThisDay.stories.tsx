import { expect } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { CardLink } from '../card-link/CardLink'
import { OnThisDay, type OnThisDayMatch } from './OnThisDay'

const matches: OnThisDayMatch[] = [
  {
    id: 1,
    match: { goalsAgainst: 1, goalsFor: 3, home: false, href: '#wedstrijd', opponent: 'Testdorp FC' },
    year: '2023',
  },
  { id: 2, match: { goalsAgainst: 2, goalsFor: 0, home: false, opponent: 'Voorbeeld United' }, year: '2018' },
  {
    id: 3,
    match: { extraTime: true, goalsAgainst: 1, goalsFor: 1, home: false, opponent: 'Proef Boys' },
    year: '1990',
  },
  {
    id: 4,
    match: { goalsAgainst: 2, goalsFor: 2, home: true, opponent: 'Oefenstad FC', penaltiesAgainst: 4, penaltiesFor: 5 },
    year: '1987',
  },
]

const meta = preview.meta({
  args: {
    intro:
      'Vier keer speelden we op 11 november. Eén keer thuis en drie keer uit. We wonnen er twee, speelden er één gelijk en verloren er één.',
    matches,
    title: 'Op deze dag',
  },
  argTypes: {
    children: {
      control: false,
      description: 'De `CardLink` onder de wedstrijden, zoals "Alle 112 wedstrijden in november".',
    },
    intro: {
      control: 'text',
      description: 'De zinnen onder de kop met het aantal, waar ze gespeeld zijn en hoe het ons verging.',
    },
    level: {
      control: 'inline-radio',
      description: 'Het niveau van de kop: 2 op zichzelf, 3 in een groep kaarten.',
      options: [2, 3],
    },
    matches: {
      description: 'De wedstrijden, de nieuwste eerst: het jaar en de wedstrijd als `ShortMatch`.',
    },
    title: { control: 'text', description: 'De kop, met de datum.' },
  },
  component: OnThisDay,
  parameters: {
    docs: {
      description: {
        component: [
          'De zachte kaart met de wedstrijden die op de datum van vandaag in eerdere jaren zijn gespeeld: per regel het jaar en de wedstrijd als `ShortMatch`, en een link naar meer. De inleiding telt de uitkomsten.',
          'Kies hem om een bezoeker een reden te geven om terug te kijken; op een dag zonder wedstrijden laat je de kaart weg.',
          'Boven elke wedstrijd staat een dunne lijn, ook boven de eerste, met de krappe maat van de meeste lijsten.',
          'Op een smalle plek breekt de wedstrijd tussen de woorden af, of gaat hij onder het jaar staan. De uitslag breekt nooit af.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/OnThisDay',
})

export const Default = meta.story({
  name: 'Op deze dag',
  render: (args) => (
    <OnThisDay {...args}>
      <CardLink href="/wedstrijden/zoeken?maand=11">Alle 112 wedstrijden in november</CardLink>
    </OnThisDay>
  ),
})

export const Narrow = meta.story({
  name: 'Op een smalle plek',
  parameters: {
    docs: {
      description: {
        story:
          'Zoals bij grote letters op een telefoon: de wedstrijd breekt af of staat onder het jaar, en de uitslag blijft heel. Niets valt buiten de kaart.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    await document.fonts.ready

    for (const row of canvasElement.querySelectorAll('.hf-on-this-day-match')) {
      const box = row.getBoundingClientRect()

      for (const line of row.querySelector('.hf-short-match')?.getClientRects() ?? []) {
        await expect(line.right).toBeLessThanOrEqual(box.right + 0.5)
      }
      await expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth + 1)
    }
  },
  // As wide as a card on a phone of 320px leaves it with letters of twice the size.
  render: (args) => (
    <div style={{ inlineSize: '10rem' }}>
      <OnThisDay {...args} />
    </div>
  ),
})
