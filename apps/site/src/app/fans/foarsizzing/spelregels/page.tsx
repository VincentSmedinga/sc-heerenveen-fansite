import type { Metadata } from 'next'

import { Card, DataTable, Heading, Link, List, tableColumns, tableLegend, Text } from '@fansite/design-system'
import { maxPredictionPoints } from '@fansite/shared/prediction-points'

import { fansPath, predictionRulesPath } from '#src/fans-paths'
import { examplePoints, exampleResult, tieRule } from '#src/fans/prediction-rules'
import { scoreText } from '#src/fans/prediction-words'
import { RulesPage } from '#src/fans/RulesPage'
import { pageMetadata } from '#src/metadata'

import { ScoringTable } from '../PointsCards'

// Render on each request: the canonical URL comes from SITE_ENV, which the build doesn't know.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Metadata => pageMetadata(predictionRulesPath, 'Spelregels Foarsizzing')

/**
 * The rules of the game Foarsizzing (#2268): the explanation, and beside it the points and the
 * example.
 */
export default function PredictionRulesPage() {
  return (
    <RulesPage
      back={{ href: `${fansPath}/foarsizzing`, label: 'Foarsizzing' }}
      intro="Voorspel de ruststand en de eindstand van de komende wedstrijden."
      side={
        <>
          <Card aria-labelledby="punten" surface="soft">
            <Heading id="punten" level={2}>
              Punten
            </Heading>
            <ScoringTable caption="Punten per onderdeel" />
            <Text>{`Een perfecte voorspelling is ${maxPredictionPoints} punten waard. Het doelsaldo levert niets op.`}</Text>
          </Card>
          <Card aria-labelledby="voorbeeld" surface="soft">
            <Heading id="voorbeeld" level={2}>
              Een voorbeeld
            </Heading>
            <DataTable
              caption={`Voorbeeld: de ruststand was ${scoreText(exampleResult.halfTime)} en de eindstand ${scoreText(exampleResult.fullTime)}`}
              columns={[
                'Jij',
                { abbreviation: 'R', name: 'punten voor de ruststand' },
                { abbreviation: 'E', name: 'punten voor de eindstand' },
                { ...tableColumns.points, key: true },
              ]}
              contextRowHeaders
              legend={tableLegend([
                { abbreviation: 'Jij:', name: 'je voorspelling, rust en eind' },
                { abbreviation: 'R:', name: 'punten voor de rust' },
                { abbreviation: 'E:', name: 'punten voor de eind' },
                tableColumns.points,
              ])}
              rows={examplePoints.map(({ fullTime, guess, halfTime, total }) => ({
                cells: [halfTime, fullTime, total],
                header: `${scoreText(guess.halfTime)}, ${scoreText(guess.fullTime)}`,
              }))}
              sortable={false}
            />
          </Card>
        </>
      }
      title="Spelregels Foarsizzing"
    >
      <Card aria-labelledby="zo-speel-je" game="prognose">
        <Heading id="zo-speel-je" level={2}>
          Zo speel je
        </Heading>
        <Heading level={3}>Wat je voorspelt</Heading>
        <Text>
          Je voorspelt de eerste drie wedstrijden van sc Heerenveen 1 die nog niet begonnen zijn: competitie, beker,
          play-offs en Europa. Een oefenwedstrijd telt niet.
        </Text>
        <Heading level={3}>Tot wanneer</Heading>
        <List role="list">
          <List.Item>Begint een wedstrijd of wordt hij afgelast, dan komt de volgende erbij.</List.Item>
          <List.Item>Je kunt je voorspelling wijzigen tot de aftrap. Daarna staat hij vast.</List.Item>
        </List>
        <Heading level={3}>De eindstand</Heading>
        <Text>De eindstand is de stand na 90 minuten plus blessuretijd, ook bij een wedstrijd met verlenging.</Text>
        <Heading level={3}>De stand</Heading>
        <Text>
          De <Link href={`${fansPath}/foarsizzing/stand`}>stand</Link> is er per seizoen en per wedstrijd. {tieRule}
        </Text>
        <Text>Er zijn geen prijzen. Bij een onenigheid beslist de redactie.</Text>
      </Card>
    </RulesPage>
  )
}
