import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { Heading } from '../heading/Heading'
import {
  OutcomeKey,
  type PredictionOutcome,
  type PredictionOutcomeBlock,
  PredictionOutcomes,
} from './PredictionOutcomes'

const block = (
  match: string,
  rust: [string, string, PredictionOutcome, number],
  eind: [string, string, PredictionOutcome, number],
): PredictionOutcomeBlock => ({
  date: 'za 21 november',
  match,
  parts: [
    { guess: rust[0], label: 'Rust', outcome: rust[2], points: rust[3], result: rust[1] },
    { guess: eind[0], label: 'Eind', outcome: eind[2], points: eind[3], result: eind[1] },
  ],
  total: rust[3] + eind[3],
})

const items: PredictionOutcomeBlock[] = [
  block('sc Heerenveen – Fortuna Sittard', ['1–0', '1–0', 'exact', 10], ['4–1', '3–0', 'outcome', 10]),
  block('Go Ahead Eagles – sc Heerenveen', ['0–0', '1–0', 'goals', 2], ['2–0', '0–1', 'none', 0]),
]

const meta = preview.meta({
  args: { items },
  component: PredictionOutcomes,
  decorators: [
    (Story) => (
      <Card>
        <Heading level={2}>Je voorspellingen</Heading>
        <Story />
      </Card>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component: [
          'De lijst met wat een fan voorspelde, een blok per wedstrijd met Rust en Eind als twee regels erin. Elke regel zegt wat de fan voorspelde en wat er gespeeld is, en hoe goed dat ging.',
          'Kies hem als het gaat om de uitkomst van een voorspelling. Elke uitkomst heeft een teken én een woord, en het teken heeft een eigen vorm: de uitkomsten zijn ook zonder kleur te onderscheiden. Zo is een goede uitslag duidelijk iets anders dan een score die precies klopt.',
          'De uitkomsten zijn Alles goed, Uitslag goed, Eén getal goed en Niets goed. Zonder ruimte, zoals bij grote tekst, komt de uitkomst onder de scores te staan. Niets wordt ingekort.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Weergave/PredictionOutcomes',
})

export const Default = meta.story({ name: 'Vier uitkomsten' })

const single = (outcome: PredictionOutcome, guess: string, result: string, points: number) => ({
  items: [block('sc Heerenveen – PEC Zwolle', [guess, result, outcome, points], [guess, result, outcome, points])],
})

export const AllRight = meta.story({ args: single('exact', '1–1', '1–1', 10), name: 'Alles goed' })

export const OutcomeRight = meta.story({ args: single('outcome', '4–1', '3–0', 10), name: 'Uitslag goed' })

export const OneNumberRight = meta.story({ args: single('goals', '0–0', '1–0', 2), name: 'Eén getal goed' })

export const NothingRight = meta.story({ args: single('none', '2–0', '0–1', 0), name: 'Niets goed' })

export const Narrow = meta.story({
  decorators: [
    (Story) => (
      <div style={{ maxInlineSize: '16rem' }}>
        <Story />
      </div>
    ),
  ],
  name: 'Smal',
})

export const Key = meta.story({
  decorators: [
    (Story) => (
      <Card>
        <Heading level={2}>Zo lees je het</Heading>
        <Story />
      </Card>
    ),
  ],
  name: 'Zo lees je het',
  render: () => (
    <OutcomeKey
      explanations={{
        exact: 'de score klopt',
        goals: 'de goals van één club kloppen',
        none: 'geen punten',
        outcome: 'winst, gelijk of verlies klopt',
      }}
    />
  ),
})
