import { expect } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { RoundResults, type RoundResultsMatch } from './RoundResults'

const matches: RoundResultsMatch[] = [
  { awayClub: 'Proef Boys', awayGoals: 1, homeClub: 'Testdorp FC', homeGoals: 3 },
  { awayClub: 'Oefenstad', awayGoals: 2, homeClub: 'Voorbeeld United', homeGoals: 2 },
  { awayClub: 'Testclub', awayGoals: 4, homeClub: 'FC Proefveld', homeGoals: 0 },
  { awayClub: 'Voorbeeld City', awayGoals: 1, homeClub: 'Oefenboys', homeGoals: 2 },
  { awayClub: 'SV Testveen', awayGoals: 0, homeClub: 'Proefstad', homeGoals: 1 },
  { awayClub: 'Testwijk', awayGoals: 3, homeClub: 'Oefendorp', homeGoals: 3 },
  { awayClub: 'Proefkamp', awayGoals: 2, homeClub: 'Voorbeeldhoven', homeGoals: 1 },
  { awayClub: 'FC Oefenmeer', awayGoals: 0, homeClub: 'Teststad', homeGoals: 5 },
]

const long: RoundResultsMatch[] = [
  { awayClub: 'Excelsior Oefenstad', awayGoals: 1, homeClub: 'Go Ahead Testdorp', homeGoals: 3 },
  ...matches.slice(1, 3),
]

const meta = preview.meta({
  args: { matches, title: 'Speelronde 14' },
  argTypes: {
    matches: { description: 'De wedstrijden van de ronde op volgorde: de thuisclub, de uitclub en hun doelpunten.' },
    note: {
      control: 'text',
      description: 'De regel onder de lijst, zoals "Nog 4 wedstrijden te spelen.". Mag ontbreken.',
    },
    title: { control: 'text', description: 'De kop, met het nummer van de ronde.' },
  },
  component: RoundResults,
  parameters: {
    docs: {
      description: {
        component: [
          'De witte kaart met de andere wedstrijden van een speelronde: de thuisclub, de uitslag en de uitclub, zoals de kop van een wedstrijd. De uitslag heeft geen kleur, want het zijn niet onze wedstrijden. Kies hem om onze uitslag in zijn ronde te laten zien; heeft de ronde geen andere gespeelde wedstrijd, dan laat je de kaart weg.',
          'Op een smalle kaart wordt elke wedstrijd een doorlopende regel, en alleen de uitslag blijft bij elkaar.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/RoundResults',
})

export const Default = meta.story({ name: 'Een hele ronde' })

export const Unfinished = meta.story({
  args: { matches: matches.slice(0, 4), note: 'Nog 4 wedstrijden te spelen.' },
  name: 'Een ronde die niet af is',
})

export const LongNames = meta.story({
  args: { matches: long },
  name: 'Lange namen',
  play: async ({ canvasElement }) => {
    await document.fonts.ready

    const row = canvasElement.querySelector('.hf-round-results-row')

    // On a card of normal width the score stands between the clubs.
    await expect(row === null ? '' : getComputedStyle(row).display).toBe('grid')
  },
})

export const Narrow = meta.story({
  args: { matches: long },
  name: 'Op een smalle plek',
  parameters: {
    docs: {
      description: {
        story:
          'Zoals bij grote letters op een telefoon: elke wedstrijd is een doorlopende regel, en de uitslag breekt nooit af.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    await document.fonts.ready

    for (const row of canvasElement.querySelectorAll('.hf-round-results-row')) {
      const score = row.querySelector('.hf-round-results-score')
      const box = row.getBoundingClientRect()

      // Narrower than 15em, the row is running text, the score is on one line, and nothing
      // runs out of the row.
      await expect(getComputedStyle(row).display).toBe('block')
      await expect(score?.getClientRects()).toHaveLength(1)
      await expect(row.scrollWidth).toBeLessThanOrEqual(Math.ceil(box.width))
    }
  },
  // As wide as a card on a phone of 320px leaves it with letters of twice the size.
  render: (args) => (
    <div style={{ inlineSize: '12rem' }}>
      <RoundResults {...args} />
    </div>
  ),
})
