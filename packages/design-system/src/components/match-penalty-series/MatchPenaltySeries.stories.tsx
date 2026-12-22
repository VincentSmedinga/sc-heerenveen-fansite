import { expect } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { expectInside, largeTextRoom } from '../../docs/large-text'
import { Card } from '../card/Card'
import { type MatchPenaltyKick, type MatchPenaltyRound, MatchPenaltySeries } from './MatchPenaltySeries'

const meta = preview.meta({
  argTypes: {
    headingLevel: { description: 'Het niveau van de kop "Strafschoppenserie" in de opbouw van de pagina.' },
    home: {
      description:
        'Of sc Heerenveen de thuisclub is. De thuisclub staat overal eerst: in de rijen, de kolommen en de stand.',
    },
    opponent: { description: 'De naam van de tegenstander, voluit.' },
    rounds: {
      description:
        'De rondes in de volgorde waarin ze zijn genomen, met per ronde het schot van beide teams: de speler als die bekend is en de uitkomst raak, naast of gestopt.',
    },
  },
  component: MatchPenaltySeries,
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
          'De strafschoppenserie van een wedstrijd, met de thuisclub eerst, twee keer: als rij schoten per team met het totaal, voor een snelle blik, en als tabel met een regel per ronde, met de nemers van beide teams en de stand na de ronde.',
          'De tabel is wat een schermlezer leest: elke cel begint met "Raak:", "Naast:" of "Gestopt:", en bij een schot dat niet raak was staat het woord ook naast de speler, dus een doorgekruiste ring is nooit het enige teken.',
          'Hij is gebouwd uit `MatchTimeline`-onderdelen, `MatchIcon`, `PlayerName` en `Heading`.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/MatchPenaltySeries',
})

// Made-up players of made-up teams.
const scored = (givenName: string, surname: string): MatchPenaltyKick => ({
  player: { givenName, surname },
  result: 'scored',
})
const missed = (givenName: string, surname: string): MatchPenaltyKick => ({
  player: { givenName, surname },
  result: 'missed',
})
const saved = (givenName: string, surname: string): MatchPenaltyKick => ({
  player: { givenName, surname },
  result: 'saved',
})

// sc Heerenveen wins 4–3 after five rounds.
const fiveRounds: MatchPenaltyRound[] = [
  { ours: scored('Joost', 'Haverkamp'), theirs: scored('Ruud', 'Maas') },
  { ours: scored('Gerrit', 'Stellingwerf'), theirs: scored('Marco', 'Smeets') },
  { ours: missed('Mees', 'Hoekstra'), theirs: scored('Bas', 'Meijer') },
  { ours: scored('Okke', 'Terpstra'), theirs: saved('Joris', 'Kok') },
  { ours: scored('Thijs', 'Zijlstra'), theirs: missed('Stijn', 'Peters') },
]

// Level after five rounds, so the teams kick on: sc Heerenveen wins 5–4 in the sixth.
const decidingRounds: MatchPenaltyRound[] = [
  { ours: scored('Joost', 'Haverkamp'), theirs: scored('Ruud', 'Maas') },
  { ours: scored('Gerrit', 'Stellingwerf'), theirs: scored('Marco', 'Smeets') },
  { ours: missed('Mees', 'Hoekstra'), theirs: scored('Bas', 'Meijer') },
  { ours: scored('Okke', 'Terpstra'), theirs: saved('Joris', 'Kok') },
  { ours: scored('Thijs', 'Zijlstra'), theirs: scored('Stijn', 'Peters') },
  { ours: scored('Sven', 'Kuipers'), theirs: saved('Arjen', 'Dekker') },
]

// A kicker of the opponent whom the report does not name.
const unknownPlayer: MatchPenaltyRound[] = [
  { ours: scored('Joost', 'Haverkamp'), theirs: { result: 'scored' } },
  { ours: scored('Gerrit', 'Stellingwerf'), theirs: { result: 'saved' } },
  { ours: missed('Mees', 'Hoekstra'), theirs: scored('Bas', 'Meijer') },
  { ours: scored('Okke', 'Terpstra'), theirs: { result: 'missed' } },
  { ours: scored('Thijs', 'Zijlstra'), theirs: scored('Stijn', 'Peters') },
]

export const Default = meta.story({
  args: { headingLevel: 2, home: true, opponent: 'Testdorp FC', rounds: fiveRounds },
  name: 'Een serie van vijf rondes',
})

export const Away = meta.story({
  args: { headingLevel: 2, home: false, opponent: 'Testdorp FC', rounds: fiveRounds },
  name: 'Een uitwedstrijd',
})

export const DecidingRounds = meta.story({
  args: { headingLevel: 2, home: true, opponent: 'Testdorp FC', rounds: decidingRounds },
  name: 'Een serie met beslissende rondes',
})

export const UnknownPlayer = meta.story({
  args: { headingLevel: 2, home: true, opponent: 'Testdorp FC', rounds: unknownPlayer },
  name: 'Een schot van een onbekende speler',
})

export const Narrow = meta.story({
  args: { headingLevel: 2, home: true, opponent: 'Testdorp FC', rounds: decidingRounds },
  name: 'Op een smalle plek',
  parameters: {
    docs: {
      description: {
        story:
          'Zoals bij grote letters op een telefoon: de teams en de schoten blijven binnen de kaart, en alleen de tabel schuift opzij in haar eigen vak. Een naam in de tabel breekt alleen tussen woorden.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    const box = canvasElement.querySelector('[data-room]') ?? canvasElement
    const block = box.querySelector('.hf-table-scroll')

    // The heading is #1791: a word of a heading that is longer than the line.
    await expectInside(box, 'h2')
    await expect(block?.scrollWidth ?? 0).toBeGreaterThan(block?.clientWidth ?? 0)

    // A name breaks only between words: no more lines than words. Text for a screen reader only
    // doesn't count.
    for (const cell of box.querySelectorAll('table :is(th, td)')) {
      const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT)
      const tops = new Set<number>()
      let text = ''

      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        if (node.parentElement?.closest('.hf-visually-hidden') || node.textContent?.trim() === '') {
          continue
        }

        const range = document.createRange()

        range.selectNodeContents(node)
        text += ` ${node.textContent ?? ''}`
        for (const rect of range.getClientRects()) {
          if (rect.width > 0) {
            tops.add(Math.round(rect.top))
          }
        }
      }

      const words = text.trim().split(/\s+/u).length

      await expect(tops.size, text).toBeLessThanOrEqual(words)
    }
  },
  render: (args) => (
    <div data-room style={{ inlineSize: largeTextRoom }}>
      <MatchPenaltySeries {...args} />
    </div>
  ),
})
