import { expect } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { expectInside, largeTextRoom } from '../../docs/large-text'
import { Card } from '../card/Card'
import { MatchScoreBar, type MatchScoreBarGoal } from './MatchScoreBar'

const meta = preview.meta({
  argTypes: {
    extraTime: { description: 'Of de wedstrijd in verlenging ging. De balk loopt dan door tot 120 minuten.' },
    goals: { description: 'De doelpunten, met de minuut, de blessuretijd en voor wie ze telden.' },
    headingLevel: { description: 'Het niveau van de kop "Wedstrijdverloop" in de opbouw van de pagina.' },
    home: { description: 'Of sc Heerenveen thuis speelt. Elke stand noemt de thuisclub eerst.' },
    opponent: { description: 'De naam van de tegenstander, voor de tekst die een schermlezer hoort.' },
  },
  component: MatchScoreBar,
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
          'Hoe de stand in een wedstrijd liep, als balk met een stuk voor elke stand: groen met een V als sc Heerenveen voor stond, grijs met een G bij gelijkstand en rood met een A bij achterstand.',
          'Groen is hier een voorsprong; een balk die een aantal telt is ook groen, maar grijs en rood zijn alleen een uitslag.',
          'Elke stand noemt de thuisclub eerst, ook uit; de kleuren blijven van de kant van sc Heerenveen.',
          'Een stand staat boven zijn stuk als dat er breed genoeg voor is, ook bij grote letters, en anders niet. Zo wordt hij nooit afgeknipt. Kunnen twee standen elkaar raken, dan heeft een van de twee meer ruimte nodig.',
          'Onder de balk staat een legenda met een vierkantje met de letter en een woord voor elke kleur in deze balk: bij 0–0 alleen "Gelijk".',
          'De balk en de legenda zijn versiering; een schermlezer hoort de twee clubs en per stuk de stand en de minuten, dus kleur is niet het enige teken.',
          'Een stuk dat te smal is voor zijn letter heeft er geen, net als geen stand erboven. In de modus met gedwongen kleuren zijn de stukken open, en de letters houden ze uit elkaar.',
          'Hij is gebouwd uit `Heading` en de kleuren van een uitslag.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/MatchScoreBar',
})

const ours = (minute: number, stoppageMinutes?: number): MatchScoreBarGoal => ({ minute, ours: true, stoppageMinutes })
const theirs = (minute: number, stoppageMinutes?: number): MatchScoreBarGoal => ({
  minute,
  ours: false,
  stoppageMinutes,
})

export const Default = meta.story({
  args: {
    extraTime: false,
    goals: [ours(12), theirs(34), theirs(51), ours(63), ours(78)],
    headingLevel: 2,
    home: true,
    opponent: 'Testclub',
  },
  name: 'De stand per minuut',
})

export const Away = meta.story({
  args: {
    goals: [theirs(47), ours(70), ours(80)],
    headingLevel: 2,
    home: false,
    opponent: 'Testclub',
  },
  name: 'Een uitwedstrijd',
})

export const WithoutGoals = meta.story({
  args: { goals: [], headingLevel: 2, home: true, opponent: 'Testclub' },
  name: 'Zonder doelpunten',
  play: async ({ canvasElement }) => {
    const words = [...canvasElement.querySelectorAll('.hf-table-legend-item')].map((item) => item.textContent)

    // The square holds the letter of its pieces, before the word.
    await expect(words).toEqual(['GGelijk'])
  },
})

export const LostLead = meta.story({
  args: {
    goals: [ours(8), ours(31), theirs(52), theirs(67), theirs(81)],
    headingLevel: 2,
    home: true,
    opponent: 'Testclub',
  },
  name: 'Een voorsprong die verloren gaat',
})

export const AddedTime = meta.story({
  args: {
    goals: [ours(45, 1), theirs(45, 3), theirs(90, 2), ours(90, 4)],
    headingLevel: 2,
    home: true,
    opponent: 'Testclub',
  },
  name: 'Doelpunten in de blessuretijd',
})

export const ExtraTime = meta.story({
  args: {
    extraTime: true,
    goals: [theirs(20), ours(70), ours(105), theirs(118)],
    headingLevel: 2,
    home: true,
    opponent: 'Testclub',
  },
  name: 'Met verlenging',
})

/**
 * Checks the numbers under the marks that show: no two touch, and the first and the last are
 * there. Also no score above a piece runs out of it.
 */
const playNarrow = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const box = canvasElement.querySelector('[data-room]') ?? canvasElement
  const minutes = [...box.querySelectorAll('.hf-match-score-bar-minute')].filter(
    (minute) => minute.getClientRects().length > 0,
  )
  const boxes = minutes.map((minute) => minute.getBoundingClientRect())

  // The heading is #1791: a word of a heading that is longer than the line.
  await expectInside(box, 'h2')
  await expect(minutes.length).toBeGreaterThanOrEqual(2)
  for (const [index, rect] of boxes.entries()) {
    if (index > 0) {
      await expect(rect.left).toBeGreaterThan(boxes[index - 1]!.right)
    }
  }
  for (const score of box.querySelectorAll('.hf-match-score-bar-score')) {
    await expect(score.scrollWidth).toBeLessThanOrEqual(score.clientWidth)
  }
}

export const Narrow = meta.story({
  args: Default.input.args,
  name: 'Op een smalle plek',
  parameters: {
    docs: {
      description: {
        story:
          'Zoals bij grote letters op een telefoon: onder de balk staat een deel van de minuten, en geen twee raken elkaar. Een stand die niet boven zijn stuk past, staat er niet.',
      },
    },
  },
  play: playNarrow,
  render: (args) => (
    <div data-room style={{ inlineSize: largeTextRoom }}>
      <MatchScoreBar {...args} />
    </div>
  ),
})

export const ExtraTimeNarrow = meta.story({
  args: ExtraTime.input.args,
  name: 'Met verlenging op een smalle plek',
  parameters: {
    docs: {
      description: {
        story: 'Met verlenging staan de minuten dichter bij elkaar, dus bij weinig ruimte staan er minder.',
      },
    },
  },
  play: playNarrow,
  render: (args) => (
    <div data-room style={{ inlineSize: largeTextRoom }}>
      <MatchScoreBar {...args} />
    </div>
  ),
})

/** Ten goals each, soon after one another, so the bar has many narrow pieces side by side. */
const manyGoals = [
  ...[3, 6, 10, 14, 17, 21, 25, 28, 32, 36].map((minute) => ours(minute)),
  ...[48, 51, 55, 59, 62, 66, 70, 73, 77, 81].map((minute) => theirs(minute)),
]

/** The scores that show in a place, from the left: their text and the box of their piece. */
const shownScores = (place: Element) =>
  [...place.querySelectorAll('.hf-match-score-bar-score')].flatMap((score) => {
    const text = score.querySelector('.hf-match-score-bar-score-text')!

    return text.getClientRects().length > 0
      ? [{ box: score.getBoundingClientRect(), text: text.getBoundingClientRect(), value: text.textContent }]
      : []
  })

/**
 * Checks that each score that shows in a place is inside its piece, and that the text of two
 * scores next to each other keeps `apart` pixels.
 */
const expectApart = async (place: Element, apart: number) => {
  const scores = shownScores(place)

  for (const [index, { box, text, value }] of scores.entries()) {
    // A rounding of the layout, a tenth of a pixel, is no cut.
    const cut = text.left < box.left - 0.1 || text.right > box.right + 0.1
    const gap = index > 0 ? text.left - scores[index - 1]!.text.right : Number.POSITIVE_INFINITY

    await expect({ cut, tooClose: gap < apart, value }).toEqual({ cut: false, tooClose: false, value })
  }

  return scores.map((score) => score.value)
}

/**
 * Measures the scores in a narrow and a wide place, and in every width between them in steps of
 * a quarter rem, so a piece is at each limit once. It does so with the text of the browser at
 * 100 and at 200 per cent: every score that shows is inside its piece, and no two touch.
 */
const playManyGoals = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const root = document.documentElement
  const before = root.style.fontSize
  const narrow = canvasElement.querySelector<HTMLElement>('[data-place="narrow"]')!
  const wide = canvasElement.querySelector<HTMLElement>('[data-place="wide"]')!

  try {
    for (const size of ['100%', '200%']) {
      root.style.fontSize = size
      await document.fonts.ready

      // Almost 4 pixels between two scores, and twice that with text twice as large.
      const apart = size === '100%' ? 3.9 : 7.8

      // The narrow place is in pixels, as a phone is: with large text its scores no longer fit.
      await expect((await expectApart(narrow, apart)).includes('10–0')).toBe(size === '100%')
      await expect(await expectApart(wide, apart)).toEqual(expect.arrayContaining(['10–0', '10–10']))
      for (let width = 16; width <= 64; width += 0.25) {
        wide.style.inlineSize = `${width}rem`
        await expectApart(wide, apart)
      }
      wide.style.inlineSize = '56rem'
    }
  } finally {
    root.style.fontSize = before
    wide.style.inlineSize = '56rem'
  }
}

export const ManyGoals = meta.story({
  args: { goals: manyGoals, headingLevel: 2, home: true, opponent: 'Testclub' },
  name: 'Veel doelpunten kort na elkaar',
  parameters: {
    docs: {
      description: {
        story:
          'Elk stuk heeft zijn stand. Hij staat er alleen als zijn stuk breed genoeg is, dus een brede plek toont er meer dan een smalle.',
      },
    },
  },
  play: playManyGoals,
  render: (args) => (
    <>
      <div data-place="narrow" style={{ inlineSize: '288px' }}>
        <MatchScoreBar {...args} />
      </div>
      <div data-place="wide" style={{ inlineSize: '56rem' }}>
        <MatchScoreBar {...args} />
      </div>
    </>
  ),
})
