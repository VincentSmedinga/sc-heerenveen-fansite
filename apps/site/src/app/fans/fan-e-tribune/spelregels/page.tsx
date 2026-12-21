import type { Metadata } from 'next'

import { Card, Heading, List, Text } from '@fansite/design-system'

import { storyRulesPath, tribunePath } from '#src/fans-paths'
import { RulesPage } from '#src/fans/RulesPage'
import { storyMaxLength, storySendsPerDay } from '#src/fans/stories-form'
import { pageMetadata } from '#src/metadata'

// Render on each request: the canonical URL comes from SITE_ENV, which the build doesn't know.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Metadata => pageMetadata(storyRulesPath, 'Spelregels Fan ’e tribune')

/**
 * What may be written in Fan ’e tribune (#2268). It is no game, so its card has no watermark
 * of a game; the link back goes to the page of Fan ’e tribune (#2275).
 */
export default function StoryRulesPage() {
  return (
    <RulesPage
      back={{ href: tribunePath, label: 'Fan ’e tribune' }}
      intro={`Met een account schrijf je bij elke wedstrijd en elke speler één verhaal, van hoogstens ${storyMaxLength} tekens. De redactie leest het eerst. Je schermnaam staat erbij.`}
      title="Spelregels Fan ’e tribune"
    >
      <Card aria-labelledby="wat-mag">
        <Heading id="wat-mag" level={2}>
          Wat mag
        </Heading>
        <List role="list">
          <List.Item>Schrijf over het voetbal, niet over iemands privéleven of gezondheid.</List.Item>
          <List.Item>Geen beschuldigingen, beledigingen of gegevens van anderen.</List.Item>
        </List>
        <Text>{`Je kunt je verhaal wijzigen en verwijderen. Insturen en wijzigen kan ${storySendsPerDay} keer per dag.`}</Text>
      </Card>
    </RulesPage>
  )
}
