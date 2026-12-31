import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { expectInside, largeTextRoom } from '../../docs/large-text'
import { expectWholeWords } from '../../docs/whole-words'
import { Card } from '../card/Card'
import { Disclosure } from '../disclosure/Disclosure'
import { storySurnames } from '../match-pitch/story-names'
import { type PlaceContender, PlaceContenders, type PlaceContest } from './PlaceContenders'

const meta = preview.meta({
  argTypes: {
    places: {
      control: false,
      description:
        'De plekken met concurrentie, van de doelman tot de spits: de naam van de plek en iedereen die er begon, wie er het vaakst begon eerst.',
    },
    settled: {
      control: false,
      description: 'Van elke andere plek de speler die er het vaakst begon, in dezelfde volgorde.',
    },
  },
  component: PlaceContenders,
  decorators: [
    (Story) => (
      <Card>
        <Disclosure open summary="Concurrenten">
          <Story />
        </Disclosure>
      </Card>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Om welke plekken in een formatie concurrentie was, met per plek een balk en de achternamen met hoe vaak ieder er begon, en wie vast op zijn plek speelde. Kies hem onder een `SeasonPitch`, in een uitklapblok, om in één blik te laten zien waar om een plek is gestreden.',
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/PlaceContenders',
})

// Made-up players, like the data of the seed.
const player = (surname: string, starts: number): PlaceContest['players'][number] => ({
  name: { givenName: 'Test', href: `#${surname.toLowerCase()}`, surname },
  starts,
})

const settled: PlaceContender[] = ['Demo', 'Proef', 'Kopie', 'Schets', 'Dummy'].map((surname) => ({
  name: { href: `#${surname.toLowerCase()}`, surname },
}))

const two: PlaceContest = { label: 'Centrale verdediger links', players: [player('Nepper', 13), player('Model', 6)] }

/** The widths of a card on a phone of 320 pixels, with text at 100% and at 200%. */
const expectWhole = async (canvasElement: HTMLElement) => {
  await document.fonts.ready
  await expectWholeWords(canvasElement, '.hf-place-contenders .hf-dot-part, .hf-place-contenders-heading')
  await expectInside(canvasElement.querySelector('[data-room]') ?? canvasElement)
}

export const Default = meta.story({
  args: {
    places: [
      two,
      { label: 'Verdedigende middenvelder rechts', players: [player('Maquette', 15), player('Fictief', 4)] },
    ],
    settled,
  },
  name: 'Twee spelers op een plek',
  play: async ({ canvasElement }) => expectWhole(canvasElement),
})

export const ManyPlayers = meta.story({
  args: {
    places: [
      {
        label: 'Linksbuiten',
        players: ['Nepper', 'Model', 'Maquette', 'Fictief', 'Sjabloon', 'Patroon', 'Schets', 'Kopie', 'Dummy'].map(
          (surname, index) => player(surname, index === 0 ? 17 : index === 1 ? 6 : index < 4 ? 2 : 1),
        ),
      },
    ],
    settled,
  },
  name: 'Negen spelers op een plek',
  play: async ({ canvasElement }) => expectWhole(canvasElement),
})

export const LongNames = meta.story({
  args: {
    places: [{ label: 'Aanvallende middenvelder', players: storySurnames.slice(0, 5).map((name) => player(name, 4)) }],
    settled: storySurnames.map((surname) => ({ name: { surname } })),
  },
  name: 'Lange namen',
  play: async ({ canvasElement }) => expectWhole(canvasElement),
})

export const Namesakes = meta.story({
  args: {
    places: [
      {
        label: 'Rechtsback',
        players: [
          { ...player('Demo', 12), lead: 'T.' },
          { ...player('Demo', 7), lead: 'S.' },
        ],
      },
    ],
    settled,
  },
  name: 'Twee gelijke achternamen',
})

export const NobodySettled = meta.story({
  args: { places: [two], settled: [] },
  name: 'Geen vaste spelers',
})

export const Phone = meta.story({
  args: { places: ManyPlayers.input.args!.places!, settled: storySurnames.map((surname) => ({ name: { surname } })) },
  name: 'Op 320 pixels',
  play: async ({ canvasElement }) => expectWhole(canvasElement),
  render: (args) => (
    // The card of a phone of 320 pixels.
    <div data-room style={{ inlineSize: '16rem' }}>
      <PlaceContenders {...args} />
    </div>
  ),
})

export const LargeText = meta.story({
  args: { places: [two], settled },
  name: 'Grote letters op een telefoon',
  play: async ({ canvasElement }) => expectInside(canvasElement.querySelector('[data-room]')!),
  render: (args) => (
    <div data-room style={{ inlineSize: largeTextRoom }}>
      <PlaceContenders {...args} />
    </div>
  ),
})
