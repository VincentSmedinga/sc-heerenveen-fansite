import type { ReactNode } from 'react'

import {
  Card,
  DataTable,
  Heading,
  OutcomeKey,
  type PredictionOutcomeBlock,
  PredictionOutcomes,
  Text,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { pointsPerPart } from '@fansite/shared/prediction-points'

import type { CrowdFigures } from '#src/fans/prediction-results'

import { predictionRulesPath } from '#src/fans-paths'
import { RulesCard as GameRulesCard } from '#src/fans/GameCards'

// The cards of the points of the game Prognose (issue 1449): how everybody did, the scoring
// itself, and on the page "Je voorspellingen" (#2272) what a fan predicted and how to read it.

const plural = (count: number, one: string, many: string) =>
  count === 1 ? `1 ${one}` : `${formatNumber(count)} ${many}`

/**
 * The sentence about how everybody did, for the card "Vorige ronde": how many had the full-time
 * score exactly right, how many the outcome, and the average. Under five predictions it says
 * only how many there were, because a share of three people says little and shows who they are.
 */
export function CrowdText({ figures }: { figures: CrowdFigures }) {
  return figures.average === undefined ? (
    <Text>{`${plural(figures.count, 'fan voorspelde', 'fans voorspelden')} deze wedstrijd.`}</Text>
  ) : (
    <Text>
      {`${plural(figures.exact, 'fan had', 'fans hadden')} de eindstand precies goed. `}
      {`${plural(figures.outcome, 'fan had', 'fans hadden')} de uitslag goed. `}
      {`Gemiddeld ${figures.average.toFixed(1).replace('.', ',')} punten, van ${plural(figures.count, 'voorspelling', 'voorspellingen')}.`}
    </Text>
  )
}

/** The card "Spelregels" beside the game: the short rules, the points and the link to more. */
export function RulesCard() {
  return (
    <GameRulesCard game="prognose" href={predictionRulesPath}>
      <Text>
        Voorspel de rust- en de eindstand van de volgende drie wedstrijden. Je kunt wijzigen tot de aftrap. De eindstand
        telt na 90 minuten plus blessuretijd. Een goede uitslag of één goed getal levert ook punten op. Er zijn geen
        prijzen.
      </Text>
      <ScoringTable caption="Punten per onderdeel" />
    </GameRulesCard>
  )
}

/**
 * The table of the scoring, from the same numbers that `predictionPoints` uses, so the table
 * and the sum cannot differ. The outcomes are the rows and the two parts the columns: three
 * short columns fit a narrow column and a phone without abbreviations. The card "Spelregels"
 * and the page with the rules show it.
 */
export function ScoringTable({ caption }: { caption: string }) {
  const { fullTime, halfTime } = pointsPerPart

  return (
    <DataTable
      caption={caption}
      columns={['Onderdeel', 'Rust', 'Eind']}
      rows={[
        { cells: [halfTime.exact, fullTime.exact], header: 'Precies goed' },
        { cells: [halfTime.outcome, fullTime.outcome], header: 'Uitslag goed' },
        { cells: [halfTime.goals, fullTime.goals], header: 'Eén doelpuntental goed' },
      ]}
      sortable={false}
    />
  )
}

/** What each outcome of a prediction means, for the card "Zo lees je het". */
const explanations = {
  exact: 'de score klopt',
  goals: 'de goals van één club kloppen',
  none: 'geen punten',
  outcome: 'winst, gelijk of verlies klopt',
} as const

/**
 * The card "Je voorspellingen": a block for each match with a result, the newest first, each
 * with Rust and Eind as two lines. `blocks` are the matches that are shown; a fan without any
 * gets one line instead. The link `more` goes to the other seasons, or back to this one.
 */
export function PredictionsCard({ blocks, more }: { blocks: readonly PredictionOutcomeBlock[]; more?: ReactNode }) {
  return (
    <Card aria-labelledby="je-voorspellingen-kop" game="prognose">
      <Heading id="je-voorspellingen-kop" level={2}>
        Je voorspellingen
      </Heading>
      {blocks.length === 0 ? (
        <Text>Nog geen voorspelling met een uitslag.</Text>
      ) : (
        <PredictionOutcomes aria-labelledby="je-voorspellingen-kop" items={blocks} />
      )}
      {more}
    </Card>
  )
}

/** The card "Zo lees je het": the four outcomes of a prediction, each with a mark and word. */
export function ReadingCard() {
  return (
    <Card aria-labelledby="zo-lees-je-het-kop" surface="soft">
      <Heading id="zo-lees-je-het-kop" level={2}>
        Zo lees je het
      </Heading>
      <OutcomeKey explanations={explanations} />
    </Card>
  )
}
