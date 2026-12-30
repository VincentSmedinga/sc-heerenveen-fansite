import { Heading, Page, Text } from '@fansite/design-system'
import { Fragment, type ReactNode } from 'react'

import { pageAreas } from '#src/page-areas'

// The skeleton that the four games of Fans share (#2269): a heading with an intro, a wide
// column with the game itself, and beside it a column of cards in a fixed order. On a phone the
// column beside comes under the wide one, in the same order.

/**
 * The areas of the page of a game, with the link back above the heading: `main` are the cells
 * of the wide column, from top to bottom, and the column beside it is the cell `side`.
 */
export const gameAreas = (main: readonly string[]): ReturnType<typeof pageAreas> =>
  pageAreas({ after: ['side'], back: true, main })

/**
 * The cards beside the game, in the order that holds for every game. Each game gives the card
 * for each place, or nothing where it has none:
 *
 * - without a login: `statistics` ("In cijfers"), `everyone`, then `rules`;
 * - with a login: `points` ("Je punten"), `lastRound` ("Vorige ronde"), `standing` ("Stand"),
 *   `more` for a card that only one game has, `everyone`, then `rules`.
 *
 * A card that belongs to the other state is never shown, whatever the page passes, so the order
 * and the cards cannot drift between the games.
 */
export type GameSideCards = {
  /** Cards of one game for every visitor, before the rules: the Uitblinkers of Útblinker. */
  everyone?: readonly { card: ReactNode; id: string }[]
  lastRound?: ReactNode
  /** A card of one game for a fan who is logged in, before the rules. */
  more?: ReactNode
  points?: ReactNode
  rules: ReactNode
  standing?: ReactNode
  statistics?: ReactNode
}

/** The heading and the intro of a game, in the cell `head`. */
export function GameHead({ intro, title }: { intro: ReactNode; title: string }) {
  return (
    <Page.Cell area="head">
      <Heading level={1}>{title}</Heading>
      <Text appearance="intro">{intro}</Text>
    </Page.Cell>
  )
}

export function GameSide({
  cards,
  label = 'De cijfers, je punten en de spelregels',
  loggedIn,
}: {
  cards: GameSideCards
  label?: string
  loggedIn: boolean
}) {
  return (
    <Page.Section area="side" aria-label={label}>
      {loggedIn ? (
        <>
          {cards.points}
          {cards.lastRound}
          {cards.standing}
          {cards.more}
        </>
      ) : (
        cards.statistics
      )}
      {cards.everyone?.map(({ card, id }) => (
        <Fragment key={id}>{card}</Fragment>
      ))}
      {cards.rules}
    </Page.Section>
  )
}
