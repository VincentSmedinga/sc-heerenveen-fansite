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
          'Hoe de stand in een wedstrijd liep, als dunne balk met een stuk voor elke stand: groen als sc Heerenveen voor stond, grijs bij gelijkstand en rood bij achterstand.',
          'De balk is dun, met dezelfde afgeronde hoeken als elke balk. Groen is hier een voorsprong; een balk die een aantal telt is ook groen, maar grijs en rood zijn alleen een uitslag.',
          'Elke stand noemt de thuisclub eerst, ook uit; de kleuren blijven van de kant van sc Heerenveen.',
          'Onder de balk staat een legenda met een vierkantje en een woord voor elke kleur in deze balk: bij 0–0 alleen "Gelijk".',
          'De balk en de legenda zijn versiering; een schermlezer hoort de twee clubs en per stuk de stand en de minuten, dus kleur is niet het enige teken.',
          'In de modus met gedwongen kleuren is de legenda niet te zien, omdat voorsprong en achterstand daar dezelfde kleur hebben.',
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

    await expect(words).toEqual(['Gelijk'])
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
  await expectInside(box, '.hf-table-legend-item')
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
