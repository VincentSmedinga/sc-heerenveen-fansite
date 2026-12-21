import type { ReactNode } from 'react'

import { Heading, Link, Page, Text } from '@fansite/design-system'

import { pageAreas } from '#src/page-areas'

const withSide = pageAreas({ after: ['side'], back: true })
const withoutSide = pageAreas({ back: true })

/**
 * The page with the rules of one game (#2268): a link back to the game, the heading with the
 * intro, the explanation in the wide column and the cards with the points, the examples and the
 * ranking beside it, under it on a phone. A game without such cards has the one column only.
 * The page is public and the same for everybody, and it holds nothing personal.
 */
export function RulesPage({
  back,
  children,
  intro,
  side,
  title,
}: {
  back: { href: string; label: string }
  children: ReactNode
  intro: ReactNode
  side?: ReactNode
  title: string
}) {
  return (
    <Page.Main areas={side === undefined ? withoutSide : withSide}>
      <Page.Cell area="back">
        <Text>
          <Link href={back.href} icon="arrow-left">
            {back.label}
          </Link>
        </Text>
      </Page.Cell>
      <Page.Cell area="head">
        <Heading level={1}>{title}</Heading>
        <Text appearance="intro">{intro}</Text>
      </Page.Cell>
      <Page.Cell area="main">{children}</Page.Cell>
      {side === undefined ? null : <Page.Cell area="side">{side}</Page.Cell>}
    </Page.Main>
  )
}
