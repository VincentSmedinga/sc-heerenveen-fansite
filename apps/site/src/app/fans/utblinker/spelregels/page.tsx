import type { Metadata } from 'next'

import { Card, Heading, List } from '@fansite/design-system'

import { fansPath, ratingRulesPath } from '#src/fans-paths'
import { RulesPage } from '#src/fans/RulesPage'
import { pageMetadata } from '#src/metadata'

// Render on each request: the canonical URL comes from SITE_ENV, which the build doesn't know.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Metadata => pageMetadata(ratingRulesPath, 'Spelregels Útblinker')

/** The rules of the game Uitblinker (#2268). The game has no table of points, so one column. */
export default function RatingRulesPage() {
  return (
    <RulesPage
      back={{ href: `${fansPath}/utblinker`, label: 'Útblinker' }}
      intro="Geef de spelers en de trainer na een wedstrijd een cijfer. Wie het hoogst scoort, is de uitblinker."
      title="Spelregels Útblinker"
    >
      <Card aria-labelledby="zo-speel-je" game="uitblinker">
        <Heading id="zo-speel-je" level={2}>
          Zo speel je
        </Heading>
        <List role="list">
          <List.Item>
            Je geeft elke speler die 30 minuten of meer speelde een cijfer van 3 tot 9½, en ook de trainer. Met +½ komt
            er een half punt bij. Je geeft ze allemaal, anders slaan we niets op.
          </List.Item>
          <List.Item>
            Het kan zodra het verslag van de wedstrijd klaar is, tot de volgende aftrap en hoogstens zeven dagen. Je
            kunt je cijfers in die tijd wijzigen.
          </List.Item>
          <List.Item>
            De uitblinker is wie het hoogste gemiddelde heeft, speler of trainer. Een speler telt mee vanaf 5 cijfers,
            de trainer ook.
          </List.Item>
          <List.Item>
            Dit seizoen beginnen de cijfers pas na de winterstop. Zo komt elke tegenstander één keer aan bod.
          </List.Item>
        </List>
      </Card>
    </RulesPage>
  )
}
