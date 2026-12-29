import { expect, userEvent, within } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { GameHeading } from '../game-heading/GameHeading'
import { Link } from '../link/Link'
import { Text } from '../text/Text'
import { PredictionCrowd } from './PredictionCrowd'

const meta = preview.meta({
  args: { children: '54 fans voorspelden deze wedstrijd.' },
  argTypes: {
    children: { description: 'De regel die zegt hoeveel fans voorspelden.' },
    figures: { description: 'Kerngetallen over de wedstrijd die is gespeeld. Twee tot vier.' },
    folded: {
      description: 'De korte vorm: de drie meest voorspelde eindstanden en de uitslag, met een knop voor de rest.',
    },
    outcomes: { description: 'Hoeveel fans winst, gelijkspel en verlies voorspelden, voor sc Heerenveen.' },
    scores: { description: 'De meest voorspelde eindstanden, thuis eerst, de meest voorspelde bovenaan.' },
  },
  component: PredictionCrowd,
  decorators: [
    (Story) => (
      <Card aria-labelledby="prognose-kop" game="prognose">
        <GameHeading id="prognose-kop" level={2} meta="Van de fans">
          Foarsizzing
        </GameHeading>
        <Story />
      </Card>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component: [
          'Wat een groep fans voorspelde voor één wedstrijd, zonder een naam: hoeveel het er waren en, vanaf de aftrap, de verdeling over winst, gelijk en verlies en de meest voorspelde eindstanden.',
          'Kies hem in de kaart van een spel, op de pagina van een wedstrijd. De gespeelde score valt op in de lijst. De uitslag staat er ook in woorden, niet alleen in kleur. Hij heeft geen kaart of kop van zichzelf.',
          'In een smalle kolom kies je de korte vorm.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/PredictionCrowd',
})

export const BeforeKickoff = meta.story({
  args: { children: '48 fans voorspelden deze wedstrijd. Wat ze voorspelden, zie je bij de aftrap.' },
  name: 'Voor de aftrap',
  render: (args) => (
    <>
      <PredictionCrowd {...args} />
      <Text>
        <Link href="#voorspellen">Voorspel ook</Link>
      </Text>
    </>
  ),
})

export const FromKickoff = meta.story({
  args: {
    outcomes: { draws: 13, losses: 8, wins: 33 },
    scores: [
      { count: 14, label: '2–1' },
      { count: 11, label: '1–0' },
      { count: 8, label: '1–1' },
      { count: 6, label: '3–1' },
      { count: 15, label: 'anders' },
    ],
  },
  name: 'Vanaf de aftrap',
})

export const AfterTheMatch = meta.story({
  args: {
    figures: [
      { figure: '1,9–0,8', label: 'gemiddeld voorspeld', note: 'van 54 voorspellingen' },
      { figure: '14', label: 'precies goed', note: '26 procent' },
      { figure: '38', label: 'goede uitslag', note: '70 procent' },
    ],
    outcomes: { actual: 'win', draws: 13, losses: 8, wins: 33 },
    scores: [
      { actual: true, count: 14, label: '2–1' },
      { count: 11, label: '1–0' },
      { count: 8, label: '1–1' },
      { count: 6, label: '3–1' },
      { count: 15, label: 'anders' },
    ],
  },
  name: 'Na de wedstrijd',
})

export const ActualOutsideTheList = meta.story({
  args: {
    outcomes: { actual: 'loss', draws: 13, losses: 8, wins: 33 },
    scores: [
      { count: 14, label: '2–1' },
      { count: 11, label: '1–0' },
      { count: 8, label: '1–1' },
      { count: 6, label: '3–1' },
      { actual: true, count: 0, label: '1–3' },
      { count: 15, label: 'anders' },
    ],
  },
  name: 'Uitslag buiten de lijst',
})

const longScores = [
  { count: 15, label: '2–1' },
  { count: 15, label: '2–2' },
  { count: 9, label: '1–2' },
  { count: 6, label: '3–1' },
  { actual: true, count: 4, label: '3–0' },
  { count: 27, label: 'anders', rest: true },
]

export const Folded = meta.story({
  args: {
    children: '76 fans voorspelden deze wedstrijd.',
    folded: true,
    outcomes: { actual: 'win', draws: 23, losses: 23, wins: 30 },
    scores: longScores,
  },
  name: 'Kort',
})

export const FoldedAfterTheMatch = meta.story({
  args: {
    children: '76 fans voorspelden deze wedstrijd.',
    figures: [
      { figure: '1,9–0,8', label: 'gemiddeld voorspeld', note: 'van 76 voorspellingen' },
      { figure: '4', label: 'precies goed', note: '5 procent' },
      { figure: '30', label: 'goede uitslag', note: '39 procent' },
    ],
    folded: true,
    outcomes: { actual: 'win', draws: 23, losses: 23, wins: 30 },
    scores: longScores,
  },
  name: 'Kort, na de wedstrijd',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)

    await expect(canvas.getByText('anders')).not.toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Toon alle eindstanden en cijfers' }))
    await expect(canvas.getByText('anders')).toBeVisible()
  },
})
