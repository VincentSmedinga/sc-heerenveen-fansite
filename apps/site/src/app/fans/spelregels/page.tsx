import type { Metadata } from 'next'

import { Heading, Page, Text } from '@fansite/design-system'

import { rulesPath } from '#src/fans-paths'
import { pageMetadata } from '#src/metadata'

import { AccountRulesCard, FjouwerRulesCard, PredictionRulesCard, RatingRulesCard, StoryRulesCard } from './RulesCards'

// Render on each request: the canonical URL comes from SITE_ENV, which the build doesn't know.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Metadata => pageMetadata(rulesPath, 'Spelregels')

/**
 * The rules of all games on one page (issue 1455): a card for each game, in the order of the
 * bar of Fans, and the cards Van de tribune and Account. The page is public and the same for
 * everybody, and it holds nothing personal.
 *
 * The page is one column, a Page.Main without areas, so its cells name no area: the heading
 * with the intro stands above the cards (issue 1790).
 */
export default function RulesPage() {
  return (
    <Page.Main>
      <Page.Cell>
        <Heading level={1}>Spelregels</Heading>
        <Text appearance="intro">
          De regels van de spellen op Fans, met voorbeelden. Zonder prijzen. En wat mag in Van de tribune.
        </Text>
      </Page.Cell>
      <Page.Cell>
        <PredictionRulesCard />
        <RatingRulesCard />
        <FjouwerRulesCard />
        <StoryRulesCard />
        <AccountRulesCard />
      </Page.Cell>
    </Page.Main>
  )
}
