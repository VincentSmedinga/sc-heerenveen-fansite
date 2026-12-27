import { expect } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Heading } from '../heading/Heading'
import { Text } from '../text/Text'
import { KeyFigures } from './KeyFigures'

const meta = preview.meta({
  argTypes: {
    figures: {
      description:
        'Twee tot vier getallen. Elk getal heeft het getal zelf (`figure`), het woord erbij (`label`) en mag een korte regel hebben die zegt wat het telt (`note`).',
      table: { type: { summary: '{ figure: string; label: string; note?: string }[]' } },
    },
  },
  component: KeyFigures,
  parameters: {
    docs: {
      description: {
        component: [
          'Een rij kerngetallen zet twee tot vier grote getallen bovenaan een pagina, zoals bij een speler, zodat de bezoeker in één blik ziet waar het over gaat.',
          'Elk getal staat in een eigen kaart, met een woord en een korte regel die zegt wat het telt; een schermlezer leest elk getal als één zin. Voor feiten met een naam onder elkaar is een `DescriptionList` onder elkaar er.',
          'Een getal blijft op één regel: in een smalle kaart worden de cijfers kleiner.',
          'Zegt een getal hoeveel we van het geheel kennen, zoals "16 van de 104", dan is alleen het eerste getal groot.',
          'Met `compact` zijn de kaarten krapper, met alleen het woord onder het getal, voor een samenvatting boven tabellen. Zet dan onder de rij wat de telling beperkt.',
          'Hij is gebouwd uit `Card` en `Text`.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/KeyFigures',
})

// The figures stand on the page, under the name of the player, each in a card of its own.
const onPage = (children: React.ReactNode) => (
  <div className="hf-flow">
    <Heading level={1}>Testspeler Een</Heading>
    {children}
  </div>
)

export const Default = meta.story({
  args: {
    figures: [
      { figure: '52', label: 'doelpunten', note: 'in alle competities' },
      { figure: '1,26', label: 'doelpunten per wedstrijd', note: 'in de 2 seizoenen met opstellingen' },
    ],
  },
  name: 'Een rij van twee',
  render: (args) => onPage(<KeyFigures {...args} />),
})

export const Three = meta.story({
  name: 'Een rij van drie',
  render: () =>
    onPage(
      <KeyFigures
        figures={[
          { figure: '315', label: 'wedstrijden', note: 'voor Testclub' },
          { figure: '52', label: 'doelpunten', note: 'in alle competities' },
          { figure: '103', label: 'keer de nul', note: 'in 1 op de 3 wedstrijden' },
        ]}
      />,
    ),
})

export const Four = meta.story({
  name: 'Een rij van vier, twee aan twee',
  render: () =>
    onPage(
      <KeyFigures
        figures={[
          { figure: '315', label: 'wedstrijden', note: 'voor Testclub' },
          { figure: '52', label: 'doelpunten', note: 'in alle competities' },
          { figure: '1,26', label: 'doelpunten per wedstrijd', note: 'in de 2 seizoenen met opstellingen' },
          { figure: '103', label: 'keer de nul', note: 'in 1 op de 3 wedstrijden' },
        ]}
      />,
    ),
})

export const FourAcross = meta.story({
  name: 'Een rij van vier, op een breed scherm naast elkaar',
  render: () =>
    onPage(
      <KeyFigures
        across
        figures={[
          { figure: '315', label: 'wedstrijden', note: 'voor Testclub' },
          { figure: '52', label: 'doelpunten', note: 'in alle competities' },
          { figure: '1,26', label: 'doelpunten per wedstrijd', note: 'in de 2 seizoenen met opstellingen' },
          { figure: '103', label: 'keer de nul', note: 'in 1 op de 3 wedstrijden' },
        ]}
      />,
    ),
})

export const FourAcrossNarrow = meta.story({
  name: 'Een rij van vier in een smalle kolom, ook in een breed venster, twee aan twee',
  render: () => (
    <div style={{ maxInlineSize: '20rem' }}>
      <KeyFigures
        across
        figures={[
          { figure: '315', label: 'wedstrijden', note: 'voor Testclub' },
          { figure: '52', label: 'doelpunten', note: 'in alle competities' },
          { figure: '1,26', label: 'doelpunten per wedstrijd', note: 'in de 2 seizoenen met opstellingen' },
          { figure: '103', label: 'keer de nul', note: 'in 1 op de 3 wedstrijden' },
        ]}
      />
    </div>
  ),
})

export const ShortInNarrowCard = meta.story({
  name: 'Korte getallen in een smalle kaart',
  play: async ({ canvasElement }) => {
    await document.fonts.ready

    const rootSize = Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
    const numbers = [...canvasElement.querySelectorAll<HTMLElement>('.hf-key-figure-number')]
    let smaller = 0

    for (const number of numbers) {
      const text = document.createRange()
      text.selectNodeContents(number)
      const [line, ...more] = text.getClientRects()
      const room = number.getBoundingClientRect().width
      const width = line?.width ?? 0

      // One line, inside the card.
      await expect(more).toHaveLength(0)
      await expect(width).toBeLessThanOrEqual(room + 0.5)

      // Either the full size of the token, or just small enough to fill the card.
      if (Number.parseFloat(getComputedStyle(number).fontSize) < 3.25 * rootSize - 0.1) {
        smaller += 1
        await expect(width).toBeGreaterThan(room * 0.97)
      }
    }

    // The four figures two by two are too wide for their cards, the two below them are not.
    await expect(smaller).toBe(4)
  },
  render: () => (
    <div className="hf-flow" style={{ maxInlineSize: '16rem' }}>
      <KeyFigures
        figures={[
          { figure: '115', label: 'wedstrijden', note: 'voor Testclub' },
          { figure: '17–6', label: 'doelpunten', note: 'voor en tegen' },
          { figure: '+240', label: 'doelsaldo', note: 'in alle competities' },
          { figure: '1,48', label: 'punten per wedstrijd', note: 'in de competitie' },
        ]}
      />
      <KeyFigures
        figures={[
          { figure: '+13', label: 'doelsaldo', note: 'dit seizoen' },
          { figure: '2,00', label: 'punten per wedstrijd', note: 'dit seizoen' },
        ]}
      />
    </div>
  ),
})

export const LongInNarrowCard = meta.story({
  name: 'Lange getallen in een smalle kaart',
  play: async ({ canvasElement }) => {
    await document.fonts.ready

    for (const number of canvasElement.querySelectorAll<HTMLElement>('.hf-key-figure-number')) {
      const text = document.createRange()
      text.selectNodeContents(number)
      const [line, ...more] = text.getClientRects()

      // One line, inside the card.
      await expect(more).toHaveLength(0)
      await expect(line?.width ?? 0).toBeLessThanOrEqual(number.getBoundingClientRect().width + 0.5)
    }
  },
  render: () => (
    <div style={{ maxInlineSize: '16rem' }}>
      <KeyFigures
        figures={[
          { figure: '1.000–999', label: 'doelpunten', note: 'voor en tegen' },
          { figure: '15–10–14', label: 'gewonnen, gelijk, verloren', note: 'in alle competities' },
          { figure: '1.892', label: 'doelpunten', note: 'in alle competities' },
          { figure: '+1.000', label: 'doelsaldo', note: 'in alle competities' },
        ]}
      />
    </div>
  ),
})

export const FiguresWithWords = meta.story({
  name: 'Een getal dat zegt wat we kennen, in smalle kaarten',
  play: async ({ canvasElement }) => {
    await document.fonts.ready

    const sizeOf = (element: Element) => Number.parseFloat(getComputedStyle(element).fontSize)
    const cards = [...canvasElement.querySelectorAll<HTMLElement>('.hf-key-figure')]

    // Nothing sticks out of its card.
    for (const card of cards) {
      await expect(card.scrollWidth).toBeLessThanOrEqual(card.clientWidth + 1)
    }

    const [short, long, , plain] = cards.map((card) => card.querySelector('.hf-key-figure-number'))
    const whole = cards[1]?.querySelector('.hf-key-figure-of')
    const label = cards[1]?.querySelector('.hf-key-figure-label')

    if (!short || !long || !plain || !whole || !label) {
      throw new Error('The figures of the story are missing')
    }

    // The first number is as large as a plain figure, the rest as large as the word.
    await expect(sizeOf(short)).toBe(sizeOf(plain))
    await expect(sizeOf(whole)).toBe(sizeOf(label))
    // A long number is one line.
    await expect(long.getClientRects()).toHaveLength(1)
  },
  render: () => (
    <div style={{ maxInlineSize: '18rem' }}>
      <KeyFigures
        figures={[
          { figure: '16 van de 104', label: 'doelpunten van spelers', note: 'in alle competities' },
          { figure: '1.907 van de 2.573', label: 'doelpunten van spelers', note: 'sinds 1990/91' },
          { figure: '6 van de 50', label: 'doelpunten met een assist', note: 'zonder strafschoppen' },
          { figure: '3', label: 'eigen doelpunten', note: 'voor ons' },
        ]}
      />
    </div>
  ),
})

export const FourInNarrowestColumn = meta.story({
  name: 'Een rij van vier in een heel smalle kolom, onder elkaar',
  play: async ({ canvasElement }) => {
    await document.fonts.ready

    const list = canvasElement.querySelector<HTMLElement>('.hf-key-figures')
    const cards = [...canvasElement.querySelectorAll<HTMLElement>('.hf-key-figure')]

    // One card to a row, as wide as the list.
    await expect(new Set(cards.map((card) => Math.round(card.getBoundingClientRect().top))).size).toBe(4)

    for (const card of cards) {
      await expect(card.getBoundingClientRect().width).toBeCloseTo(list?.getBoundingClientRect().width ?? 0, 0)
    }
  },
  render: () => (
    <div style={{ maxInlineSize: '13rem' }}>
      <KeyFigures
        figures={[
          { figure: '115', label: 'wedstrijden', note: 'voor Testclub' },
          { figure: '17–6', label: 'doelpunten', note: 'voor en tegen' },
          { figure: '+240', label: 'doelsaldo', note: 'in alle competities' },
          { figure: '1,48', label: 'punten per wedstrijd', note: 'in de competitie' },
        ]}
      />
    </div>
  ),
})

export const Compact = meta.story({
  name: 'Klein, voor een samenvatting',
  render: () =>
    onPage(
      <>
        <KeyFigures
          compact
          figures={[
            { figure: '2', label: 'seizoenen' },
            { figure: '44', label: 'wedstrijden' },
            { figure: '6', label: 'doelpunten' },
            { figure: '3', label: 'assists' },
          ]}
        />
        <Text appearance="meta">Tussen 2020 en 2022. Uit de wedstrijden met een opstelling.</Text>
      </>,
    ),
})
