import { expect } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { expectInside, largeTextRoom } from '../../docs/large-text'
import { ShortMatch } from './ShortMatch'

const meta = preview.meta({
  args: { goalsAgainst: 0, goalsFor: 2, home: true, href: '#wedstrijd', opponent: 'Testclub' },
  argTypes: {
    extraTime: {
      description:
        'Of de wedstrijd verlengd is. Er staat dan "n.v." achter de uitslag, en een schermlezer hoort "na verlenging".',
    },
    goalsAgainst: { description: 'De doelpunten van de tegenstander.' },
    goalsFor: { description: 'De doelpunten van de club van de regel: sc Heerenveen, of een andere club.' },
    home: { description: 'Of de club van de regel thuis speelde. Er staat dan "thuis", anders "uit".' },
    href: { description: 'Het adres van de pagina van de wedstrijd. Zonder adres is de regel gewone tekst.' },
    linkContext: {
      description:
        'Woorden die alleen een schermlezer hoort, aan het eind van de regel, als die alleen te weinig zegt.',
    },
    neutral: {
      description:
        'Of de wedstrijd op neutraal terrein was, zoals een finale. Er staat dan het stadion (`stadium`) tussen haakjes in plaats van "thuis" of "uit", of alleen de club als we het stadion niet kennen. De volgorde van de uitslag blijft die van `home`.',
    },
    opponent: { description: 'De tegenstander van de club van de regel, als gewone tekst.' },
    stadium: { description: 'Het stadion, met de naam van die dag. Het staat er alleen bij een neutraal terrein.' },
  },
  component: ShortMatch,
  parameters: {
    docs: {
      description: {
        component: [
          'Een gespeelde wedstrijd in één korte regel, zoals "Testclub thuis 2–0". Bij een wedstrijd op neutraal terrein, zoals een finale, staat het stadion tussen haakjes: "Testclub (Teststadion) 1–0".',
          'Kies hem waar de kop over iets anders gaat dan wedstrijden, zoals een speler, een record, een cijfer of je punten, en de wedstrijd alleen zegt waar dat vandaan komt. Kies hem ook waar geen ruimte is voor de hele regel, zoals in een cel van een tabel. Gaat de kop over wedstrijden, of heeft de wedstrijd nog geen uitslag, kies dan `Match`.',
          'De uitslag staat in de volgorde van de clubs, de thuisclub eerst, en heeft de kleur van de uitkomst voor de club van de regel. Een schermlezer hoort de uitkomst ook in woorden.',
          'De regel kan ook over een andere club gaan, zoals onder een rij van `FormTable`. De doelpunten voor, `home`, de kleur en de woorden gelden dan voor die club.',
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

export const NeutralGround = meta.story({
  args: { goalsAgainst: 1, goalsFor: 2, home: false, neutral: true, opponent: 'Testclub', stadium: 'Teststadion' },
  name: 'Op neutraal terrein: het stadion staat tussen haakjes',
  parameters: {
    docs: {
      description: {
        story:
          'Een schermlezer hoort hetzelfde: de club, het stadion en de uitslag. De uitslag begint met de club die in de bron eerst staat, hier de tegenstander.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    const line = canvasElement.querySelector('.hf-short-match')

    await expect(line?.textContent).toContain('Testclub (Teststadion)')
    await expect(line?.textContent).not.toMatch(/thuis|\buit\b|neutraal/u)
  },
})

export const NeutralGroundUnknown = meta.story({
  args: { goalsAgainst: 1, goalsFor: 2, home: false, neutral: true, opponent: 'Testclub' },
  name: 'Op neutraal terrein zonder bekend stadion: alleen de club',
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.hf-short-match')?.textContent).not.toMatch(/thuis|\buit\b|\(/u)
  },
})

export const ExtraTime = meta.story({
  args: { extraTime: true, goalsAgainst: 2, goalsFor: 3, home: false, opponent: 'Testclub' },
  name: 'Na verlenging: "n.v." achter de uitslag',
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.hf-short-match')?.textContent).toContain('na verlenging')
  },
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
