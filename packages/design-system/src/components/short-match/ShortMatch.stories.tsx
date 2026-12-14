import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { expectInside, largeTextRoom } from '../../docs/large-text'
import { ShortMatch } from './ShortMatch'

const meta = preview.meta({
  args: { goalsAgainst: 0, goalsFor: 2, home: true, href: '#wedstrijd', opponent: 'Testclub' },
  argTypes: {
    goalsAgainst: { description: 'De doelpunten van de tegenstander.' },
    goalsFor: { description: 'De doelpunten van sc Heerenveen.' },
    home: { description: 'Of sc Heerenveen thuis speelde. Er staat dan "thuis", anders "uit".' },
    href: { description: 'Het adres van de pagina van de wedstrijd. Zonder adres is de regel gewone tekst.' },
    opponent: { description: 'De club waartegen sc Heerenveen speelde, als gewone tekst.' },
  },
  component: ShortMatch,
  parameters: {
    docs: {
      description: {
        component: [
          'Een gespeelde wedstrijd in één korte regel, zoals "Testclub thuis 2–0": voor een plek zonder ruimte voor de hele regel van `Match`, zoals een cel van een tabel.',
          'De uitslag staat in de volgorde van de clubs, de thuisclub eerst, en heeft de kleur van de uitkomst voor sc Heerenveen. Een schermlezer hoort de uitkomst ook in woorden.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/ShortMatch',
})

export const Default = meta.story({ name: 'Thuis gewonnen, met link' })

export const Draw = meta.story({
  args: { goalsAgainst: 2, goalsFor: 2, home: false, opponent: 'Testclub' },
  name: 'Uit gelijkgespeeld',
})

export const Loss = meta.story({
  args: { goalsAgainst: 3, goalsFor: 1, home: false, opponent: 'Testclub' },
  name: 'Uit verloren: de uitslag begint met de tegenstander',
})

export const ShootOut = meta.story({
  args: { goalsAgainst: 1, goalsFor: 1, home: false, opponent: 'Testclub', penaltiesAgainst: 5, penaltiesFor: 4 },
  name: 'Na strafschoppen: de stand daarvan staat erachter, en de kleur volgt die',
})

export const PlainText = meta.story({ args: { href: undefined }, name: 'Zonder link' })

export const Narrow = meta.story({
  args: { goalsAgainst: 3, goalsFor: 1, home: false, opponent: 'Sportvereniging Voorbeeldingahuizen' },
  name: 'Op een smalle plek',
  parameters: {
    docs: {
      description: {
        story:
          'Zoals bij grote letters op een telefoon: de regel breekt af tussen de woorden, en een clubnaam die niet past breekt af zonder koppelteken. De uitslag blijft heel.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expectInside(canvasElement.querySelector('[data-room]') ?? canvasElement)
  },
  render: (args) => (
    <div data-room style={{ inlineSize: largeTextRoom }}>
      <ShortMatch {...args} />
    </div>
  ),
})
