import type { ComponentPropsWithoutRef } from 'react'

import { CardLink } from '../card-link/CardLink'
import { Card, type CardGame } from '../card/Card'
import { classNames } from '../classNames'
import { Dot } from '../dot-line/DotLine'
import { Heading } from '../heading/Heading'
import { Tag, type TagProps } from '../tag/Tag'
import { Text } from '../text/Text'

/** The way to the page of the game: a link in the strip at the foot of the card. */
export type GameStatusAction = {
  href: string
  /** What the link says, clear on its own: "Voorspel", "Naar Foarsizzing". */
  label: string
}

export type GameStatusCardProps = ComponentPropsWithoutRef<'section'> & {
  action: GameStatusAction
  /** The game, which gives the card its watermark. */
  game: CardGame
  /** The name of the game, the h2 of the card. */
  heading: string
  /**
   * What the last round brought the fan: the points with a plus, such as `+25`, and the place
   * in the ranking in words, such as `3e in de stand`. Without it the card has no such line.
   */
  lastRound?: { place?: string; points: string }
  /** A second way on, as a second link in the strip next to the action: "Je verhalen". */
  more?: { href: string; label: string }
  /**
   * How the game stands, in words and in a tone: "Gesloten" is `closed`. A card for a visitor
   * who is not logged in has no tag: there is nothing yet to say about how the game stands.
   */
  tag?: { text: string; tone: NonNullable<TagProps['tone']> }
}

/**
 * A card of one game on the page Fans: the name with, at the top right, a tag that says how
 * the game stands, what is going on (the children), the points of the last round and the way to
 * the page of the game. A row of cards is as high as its highest card. The way on is a link
 * in the strip at the foot of the card (`Card.Strip`), in the colour of the game, whatever the
 * tag says: the design system has no link that looks like a button.
 */
export function GameStatusCard({
  action,
  children,
  className,
  game,
  heading,
  lastRound,
  more,
  tag,
  ...props
}: GameStatusCardProps) {
  const id = `spel-${game}`

  return (
    <Card aria-labelledby={id} className={classNames('hf-game-status-card', className)} game={game} {...props}>
      <div className="hf-game-status-head">
        <Heading id={id} level={2}>
          {heading}
        </Heading>
        {tag === undefined ? null : <Tag tone={tag.tone}>{tag.text}</Tag>}
      </div>
      {children}
      {lastRound === undefined ? null : (
        <Text appearance="meta">
          Vorige ronde <Tag tone="highlight">{lastRound.points}</Tag>
          {lastRound.place === undefined ? null : (
            <>
              <Dot />
              <span className="hf-dot-part">{lastRound.place}</span>
            </>
          )}
        </Text>
      )}
      <Card.Strip>
        <CardLink href={action.href}>{action.label}</CardLink>
        {more === undefined ? null : <CardLink href={more.href}>{more.label}</CardLink>}
      </Card.Strip>
    </Card>
  )
}

GameStatusCard.displayName = 'GameStatusCard'
