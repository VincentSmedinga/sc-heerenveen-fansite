import { expect } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { expectInside, largeTextRoom } from '../../docs/large-text'
import { Card } from '../card/Card'
import { PlacePitch, type PlacePitchPlace } from './PlacePitch'

const meta = preview.meta({
  argTypes: {
    places: {
      description: 'De plekken met hun naam, percentage en aantal keer, de plek met de meeste keren eerst.',
    },
  },
  component: PlacePitch,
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
          'Waar één speler in de basis stond: op onze helft van het veld een rondje met een percentage op elke plek, groter en donkerder bij een groter deel, met eronder dezelfde plekken als lijst.',
          'Kies hem voor de plekken van één speler; wie er in een seizoen op elke plek begon, laat `SeasonPitch` zien. Een schermlezer hoort alleen de lijst.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/PlacePitch',
})

const places: PlacePitchPlace[] = [
  { name: 'Linksbuiten', percentage: 58, starts: 28 },
  { name: 'Linker middenvelder', percentage: 29, starts: 14 },
  { name: 'Centrale middenvelder', percentage: 13, starts: 6 },
]

/** No two circles touch, every figure fits in its circle, and nothing sticks out. */
const expectClear = async (box: Element) => {
  await document.fonts.ready

  const circles = [...box.querySelectorAll('.hf-place-pitch-spot')].map((spot) => {
    const { height, left, top, width } = spot.getBoundingClientRect()
    const range = document.createRange()

    range.selectNodeContents(spot)

    return { figure: range.getBoundingClientRect(), height, left, top, width }
  })

  for (const [index, circle] of circles.entries()) {
    await expect(circle.figure.width).toBeLessThan(circle.width)

    for (const other of circles.slice(index + 1)) {
      const apart = Math.hypot(
        circle.left + circle.width / 2 - other.left - other.width / 2,
        circle.top + circle.height / 2 - other.top - other.height / 2,
      )

      await expect(apart).toBeGreaterThan((circle.width + other.width) / 2)
    }
  }

  await expectInside(box)
}

export const Default = meta.story({
  args: { places },
  name: 'Drie plekken',
  play: async ({ canvasElement }) => expectClear(canvasElement),
})

export const EvenShares = meta.story({
  args: {
    places: [
      { name: 'Spits', percentage: 50, starts: 10 },
      { name: 'Aanvallende middenvelder', percentage: 50, starts: 10 },
    ],
  },
  name: 'Twee grote rondjes naast elkaar',
  play: async ({ canvasElement }) => expectClear(canvasElement),
})

export const LargeText = meta.story({
  args: {
    places: [{ name: 'Centrale verdediger', percentage: 100, starts: 128 }],
  },
  name: 'Grote letters op een telefoon',
  play: async ({ canvasElement }) => expectClear(canvasElement.querySelector('[data-room]')!),
  render: (args) => (
    <div data-room style={{ inlineSize: largeTextRoom }}>
      <PlacePitch {...args} />
    </div>
  ),
})
