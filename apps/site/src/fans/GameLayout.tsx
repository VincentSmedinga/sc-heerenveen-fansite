import { Heading, Page, Text } from '@fansite/design-system'
import { Fragment, type ReactNode } from 'react'

import { pageAreas } from '#src/page-areas'
import { type PageCardLink } from '#src/page-cards'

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
  everyone?: readonly (PageCardLink & { card: ReactNode })[]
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

/**
 * The links of the bar "Op deze pagina:" to the cards of `GameSide`, in the same order. `more`
 * names the link to the card `more` of the game.
 */
export function gameSideLinks(cards: GameSideCards, loggedIn: boolean, more?: PageCardLink): PageCardLink[] {
  const link = (card: ReactNode, id: string, label: string) =>
    card === null || card === undefined ? [] : [{ id, label }]

  return [
    ...(loggedIn
      ? [
          ...link(cards.points, 'je-punten', 'Je punten'),
          ...link(cards.lastRound, 'vorige-ronde', 'Vorige ronde'),
          ...link(cards.standing, 'stand-kop', 'Stand'),
          ...(more === undefined ? [] : link(cards.more, more.id, more.label)),
        ]
      : link(cards.statistics, 'in-cijfers', 'In cijfers')),
    ...(cards.everyone ?? []).flatMap(({ card, id, label }) => link(card, id, label)),
    ...link(cards.rules, 'spelregels-kop', 'Spelregels'),
  ]
}
