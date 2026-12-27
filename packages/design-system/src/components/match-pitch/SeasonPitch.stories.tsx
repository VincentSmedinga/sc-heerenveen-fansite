import { expect } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { expectInside, largeTextRoom } from '../../docs/large-text'
import { expectWholeWords } from '../../docs/whole-words'
import { Card } from '../card/Card'
import { SeasonPitch, type SeasonPitchPlace, type SeasonPitchStarter } from './SeasonPitch'
import { storySurnames, wholeWordParts } from './story-names'

const meta = preview.meta({
  argTypes: {
    formation: { description: 'De formatie van de plekken, zoals "4-2-3-1".' },
    matches: { description: 'Het aantal wedstrijden waar de aandelen over gaan.' },
    places: {
      control: false,
      description:
        'De elf plekken, van de doelman tot de aanval en elke linie van links naar rechts. Een plek heeft een naam, wie er het vaakst begon en zo nodig een tweede speler.',
    },
    teamName: { description: 'De naam van onze ploeg, boven het veld bij de formatie.' },
  },
  component: SeasonPitch,
  decorators: [
    (Story) => (
      <Card>
        <Story />
      </Card>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component: [
          'Wie er in een seizoen op elke plek het vaakst begon, op onze helft van het veld: een rondje met het aandeel van de wedstrijden, met de achternaam eronder en soms een tweede naam.',
          'Kies hem om een heel seizoen in één blik te laten zien; voor de opstelling van één wedstrijd is er de `MatchPitch`. Een schermlezer hoort een lijst met één zin per plek, en dezelfde feiten staan voor iedereen in `SeasonPitch.Table`.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/SeasonPitch',
})

// Made-up players, like the data of the seed.
const starter = (givenName: string, surname: string, starts: number, matches = 18): SeasonPitchStarter => ({
  name: { givenName, surname },
  percentage: Math.round((starts / matches) * 100),
  starts,
})

const place = (label: string, first: SeasonPitchStarter, second?: SeasonPitchStarter): SeasonPitchPlace => ({
  first,
  label,
  second,
})

const places: SeasonPitchPlace[] = [
  place('Doelman', starter('Rick', 'Demo', 18)),
  place('Linksback', starter('Thijs', 'Idzenga', 18)),
  place('Linker centrale verdediger', starter('Gerrit', 'Nepper', 13), starter('Sam', 'Proef', 4)),
  place('Rechter centrale verdediger', starter('Daan', 'Boerema', 18)),
  place('Rechtsback', starter('Okke', 'Sjabloon', 16)),
  place('Linker verdedigende middenvelder', starter('Piet', 'Voorbeeld', 12), starter('Jan', 'Fictief', 6)),
  place('Rechter verdedigende middenvelder', starter('Kees', 'Model', 14)),
  place('Linksbuiten', starter('Wim', 'Schets', 11), starter('Bas', 'Patroon', 4)),
  place('Aanvallende middenvelder', starter('Jos', 'Maquette', 9), starter('Bas', 'Patroon', 8)),
  place('Rechtsbuiten', starter('Teun', 'Kopie', 18)),
  place('Spits', starter('Lars', 'Dummy', 18)),
]

/** The places of a formation, in order, with the same players under other names. */
const reshaped = (labels: readonly string[]) => labels.map((label, index) => ({ ...places[index]!, label }))

const threeFiveTwo = reshaped([
  'Doelman',
  'Verdediger 1 van 3',
  'Verdediger 2 van 3',
  'Verdediger 3 van 3',
  'Middenvelder 1 van 5',
  'Middenvelder 2 van 5',
  'Middenvelder 3 van 5',
  'Middenvelder 4 van 5',
  'Middenvelder 5 van 5',
  'Aanvaller 1 van 2',
  'Aanvaller 2 van 2',
])

const longNames: SeasonPitchPlace[] = places.map((spot, index) => ({
  ...spot,
  first: { ...spot.first, name: { givenName: 'Rick', surname: storySurnames[index]! } },
  second: index % 3 === 0 ? starter('Sam', storySurnames[(index + 1) % 3]!, 4) : undefined,
}))

// One surname wider than any pitch on a phone, the only kind of word that breaks.
const tooWide: SeasonPitchPlace[] = places.map((spot, index) =>
  index === 10 ? { ...spot, first: { ...spot.first, name: { surname: 'Onwaarschijnlijkheidsveldman' } } } : spot,
)

/** The widths of a card on a phone of 320 and 390 pixels, with text at 200% and at 100%. */
const phoneWidths = ['8rem', '10rem', '16rem', '20.25rem']

/** The boxes of the parts of each player: his disc and his names. */
const partsOf = (box: Element) =>
  [...box.querySelectorAll('.hf-match-pitch-field .hf-pitch-player')].map((player) =>
    [...player.querySelectorAll('.hf-pitch-player-disc, .hf-pitch-player-surname')].map((part) =>
      part.getBoundingClientRect(),
    ),
  )

const touches = (a: DOMRect, b: DOMRect) =>
  a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5

/**
 * No disc or name of one player lies over one of another, every figure fits in its disc, and
 * nothing sticks out of the box.
 */
const expectClear = async (box: Element) => {
  await document.fonts.ready

  const players = partsOf(box)
  const overlaps = players.flatMap((parts, index) =>
    players
      .slice(index + 1)
      .flatMap((others) => parts.flatMap((part) => others.filter((other) => touches(part, other)))),
  )

  await expect(overlaps).toEqual([])

  for (const disc of box.querySelectorAll('.hf-match-pitch-field .hf-pitch-player-number')) {
    const figure = disc.firstElementChild!.getBoundingClientRect()

    await expect(figure.width).toBeLessThanOrEqual(disc.getBoundingClientRect().width + 0.5)
  }

  await expectInside(box)
}

export const Default = meta.story({
  args: { formation: '4-2-3-1', matches: 18, places, teamName: 'sc Heerenveen' },
  name: 'Met tweede namen',
  play: async ({ canvasElement }) => expectClear(canvasElement),
})

export const FiveInARow = meta.story({
  args: { formation: '3-5-2', matches: 18, places: threeFiveTwo, teamName: 'sc Heerenveen' },
  name: 'Vijf in een rij op een smalle telefoon',
  play: async ({ canvasElement }) => expectClear(canvasElement.querySelector('[data-room]')!),
  render: (args) => (
    <div data-room style={{ inlineSize: '16rem' }}>
      <SeasonPitch {...args} />
    </div>
  ),
})

export const LongNames = meta.story({
  args: { formation: '4-3-3', matches: 18, places: longNames, teamName: 'sc Heerenveen' },
  name: 'Lange namen: een linie loopt door op een volgende regel',
  play: async ({ canvasElement }) => {
    const room = canvasElement.querySelector<HTMLElement>('[data-room]')!
    const narrow = room.style.inlineSize

    try {
      for (const width of phoneWidths) {
        room.style.inlineSize = width
        await expectWholeWords(room, wholeWordParts)
        await expectClear(room)
      }
    } finally {
      room.style.inlineSize = narrow
    }
  },
  render: (args) => (
    <div data-room style={{ inlineSize: '10rem', maxInlineSize: '100%' }}>
      <SeasonPitch {...args} />
    </div>
  ),
})

export const WordTooWide = meta.story({
  args: { formation: '4-2-3-1', matches: 18, places: tooWide, teamName: 'sc Heerenveen' },
  name: 'Een woord dat breder is dan het veld',
  play: async ({ canvasElement }) => expectClear(canvasElement.querySelector('[data-room]')!),
  render: (args) => (
    <div data-room style={{ inlineSize: '8rem' }}>
      <SeasonPitch {...args} />
    </div>
  ),
})

export const LargeText = meta.story({
  args: { formation: '3-5-2', matches: 18, places: threeFiveTwo, teamName: 'sc Heerenveen' },
  name: 'Grote letters op een telefoon',
  play: async ({ canvasElement }) => expectClear(canvasElement.querySelector('[data-room]')!),
  render: (args) => (
    <div data-room style={{ inlineSize: largeTextRoom }}>
      <SeasonPitch {...args} />
    </div>
  ),
})

export const Table = meta.story({
  args: { formation: '4-2-3-1', matches: 18, places, teamName: 'sc Heerenveen' },
  name: 'De tabel per plek',
  parameters: { controls: { disable: true } },
  play: async ({ canvasElement }) => expectInside(canvasElement),
  render: () => (
    <SeasonPitch.Table
      caption="Wie er per plek begon, 18 wedstrijden"
      places={[
        { label: 'Doelman', players: [starter('Rick', 'Demo', 18)] },
        {
          label: 'Linker centrale verdediger',
          players: [
            { ...starter('Gerrit', 'Nepper', 13), name: { givenName: 'Gerrit', href: '#nepper', surname: 'Nepper' } },
            starter('Sam', 'Proef', 4),
            starter('Maximiliaan', 'Van der Voorbeeldhuizenga', 1),
          ],
        },
      ]}
    />
  ),
})
