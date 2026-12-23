import { expect } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { CardLink } from '../card-link/CardLink'
import { OnThisDay, type OnThisDayMatch } from './OnThisDay'

const matches: OnThisDayMatch[] = [
  { clubs: 'Testdorp FC – sc Heerenveen', outcome: 'win', score: '1–3', year: '2023' },
  { clubs: 'Voorbeeld United – sc Heerenveen', outcome: 'loss', score: '2–0', year: '2018' },
  { clubs: 'Proef Boys – sc Heerenveen', outcome: 'draw', score: '1–1', year: '1990' },
  {
    clubs: 'sc Heerenveen – Oefenstad FC',
    outcome: 'win',
    score: '2–2',
    shootOut: { first: 5, second: 4 },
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
      description: 'De wedstrijden, de nieuwste eerst: het jaar, de clubs, de uitslag en de uitkomst voor ons.',
    },
    title: { control: 'text', description: 'De kop, met de datum.' },
  },
  component: OnThisDay,
  parameters: {
    docs: {
      description: {
        component: [
          'De zachte kaart met de wedstrijden die op de datum van vandaag in eerdere jaren zijn gespeeld: het jaar, de clubs en de uitslag, en een link naar meer. De uitslag aan het eind van de rij staat op het gewicht van een getal, in de kleur van de uitkomst voor ons: groen, grijs of rood. De kleur is niet het enige teken: de clubs en de uitslag staan erbij, na strafschoppen ook de stand daarvan, zoals "(5–4 n.s.)", en de inleiding telt de uitkomsten.',
          'Kies hem om een bezoeker een reden te geven om terug te kijken; op een dag zonder wedstrijden laat je de kaart weg.',
          'Boven elke wedstrijd staat een dunne lijn, ook boven de eerste, met de krappe maat van de meeste lijsten.',
          'Op een smalle plek breken de namen van de clubs eerst af. Past de uitslag dan nog niet naast de namen, dan staat hij eronder. De uitslag breekt nooit af.',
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
          'Zoals bij grote letters op een telefoon: de namen breken af en de uitslag staat eronder, heel en rechts. Niets loopt over elkaar.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    await document.fonts.ready

    for (const row of canvasElement.querySelectorAll('.hf-on-this-day-match')) {
      const clubs = document.createRange()

      clubs.selectNodeContents(row.querySelector('.hf-on-this-day-clubs') ?? row)

      const score = row.querySelector('.hf-on-this-day-score')?.getBoundingClientRect()
      const box = row.getBoundingClientRect()

      // The score stays inside the row, and no line of the clubs runs into it.
      await expect(score?.right ?? 0).toBeLessThanOrEqual(box.right + 0.5)
      for (const line of clubs.getClientRects()) {
        const beside = line.bottom > (score?.top ?? 0) && line.top < (score?.bottom ?? 0)

        await expect(beside && line.right > (score?.left ?? 0) + 0.5).toBe(false)
      }
    }
  },
  // As wide as a card on a phone of 320px leaves it with letters of twice the size.
  render: (args) => (
    <div style={{ inlineSize: '10rem' }}>
      <OnThisDay {...args} />
    </div>
  ),
})
