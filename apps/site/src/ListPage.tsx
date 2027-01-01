import type { ReactNode } from 'react'

import { Card, CardLink, Contents, Heading, Link, Page, Text } from '@fansite/design-system'

import { type CompetitionChoice, competitionQuery } from './competition'
import { CompetitionSwitch } from './CompetitionSwitch'
import { FailedPartNotice } from './FailedPartNotice'
import { competitionOptionsOf, type ScoredMatch } from './matches'

/**
 * The list pages: a list over all seasons that a card of a theme page only shows the top of,
 * whole, on a page of its own (#2055). This file is what they share: the layout (`ListPage`)
 * and the link from the card to the page (`ListLink`).
 */

/**
 * The last line of a card: the link to the list page that has the whole list. It keeps the
 * choice of competition, and it is left out of the image of the card, like the other ways to
 * see more.
 */
export function ListLink({
  children,
  competition,
  path,
}: {
  /** What the link says, such as `Alle 241 doelpuntenmakers`. */
  children: string
  competition: CompetitionChoice
  /** The address of the list page, without a choice. */
  path: string
}) {
  return (
    <Contents data-hf-card-share-skip="">
      <CardLink href={`${path}${competitionQuery(competition)}`}>{children}</CardLink>
    </Contents>
  )
}

/**
 * The layout of a list page: a link back to the card of the list on its theme page, the
 * heading with one line under it, the choice of competition, one card without a heading and
 * the credit. The source order is the order on a phone, in one column, and the order of the
 * keyboard. On a wide screen the choice stands beside the heading, and the card is as wide as
 * the main column of a theme page (see `ThemePage`). With `wide`, for a table with more
 * columns, the card is in the wider main column (`wide-list` of `Page.Main`), and the choice
 * stands under the line in that column, with nothing beside them. On a medium screen, where
 * other pages have two equal halves, such a list takes the whole width. Without anything to
 * choose there is no switch. A list that has no choice of competition, such as the one of the
 * club top scorers, gives no `competition` and no `matches`: it counts every competition.
 */
export function ListPage({
  address,
  back,
  children,
  competition = 'all',
  credit,
  line,
  matches = [],
  title,
  wide = false,
}: {
  /** The address of the page, without a choice. */
  address: string
  /** The theme page to go back to, and the card on it that leads here. */
  back: { anchor: string; label: string; path: string }
  /** What the card holds: the whole list, or a sentence when there is nothing to show. */
  children: ReactNode
  /** The choice of the visitor, on a list that has one. */
  competition?: CompetitionChoice
  /** The credit of the sources. */
  credit?: ReactNode
  /** One line of small text under the heading. A page with nothing to count has none. */
  line?: string | undefined
  /** The matches of all seasons, which say what there is to choose. */
  matches?: readonly Omit<ScoredMatch, 'goals'>[]
  /** The heading of the page, its only heading. */
  title: string
  /** The wider main column, for a list whose table has more columns. */
  wide?: boolean
}) {
  const choose = competitionOptionsOf(matches).length > 0
  const toolbar = choose ? ['toolbar'] : []
  const areas = {
    narrow: ['back', 'head', ...toolbar, 'list', 'credit'],
    wide: wide
      ? ['back .', 'head .', ...toolbar.map((area) => `${area} .`), 'list .', 'credit .']
      : ['back back', choose ? 'head toolbar' : 'head .', 'list .', 'credit credit'],
  }

  return (
    <Page.Main areas={areas} columns={wide ? 'wide-list' : 'side'}>
      <Page.Back>
        <Text>
          <Link href={`${back.path}${competitionQuery(competition)}#${back.anchor}`} icon="arrow-left">
            {back.label}
          </Link>
        </Text>
      </Page.Back>
      <Page.Cell area="head">
        <Heading level={1}>{title}</Heading>
        {line === undefined ? null : <Text appearance="meta">{line}</Text>}
        <FailedPartNotice />
      </Page.Cell>
      {choose ? (
        <Page.Toolbar>
          <CompetitionSwitch address={address} competition={competition} matches={matches} />
        </Page.Toolbar>
      ) : null}
      <Page.Cell area="list">
        <Card as="div">{children}</Card>
      </Page.Cell>
      <Page.Cell area="credit">{credit}</Page.Cell>
    </Page.Main>
  )
}
