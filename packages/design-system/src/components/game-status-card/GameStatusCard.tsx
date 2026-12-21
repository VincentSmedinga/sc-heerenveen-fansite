import type { ComponentPropsWithoutRef } from 'react'

import { Button } from '../button/Button'
import { CardLink } from '../card-link/CardLink'
import { Card, type CardGame } from '../card/Card'
import { classNames } from '../classNames'
import { Form } from '../form/Form'
import { Heading } from '../heading/Heading'
import { Tag, type TagProps } from '../tag/Tag'
import { Text } from '../text/Text'

/** The way to the page of the game: a button for what is still to be done, or a link. */
export type GameStatusAction = {
  /** `soft` for a quieter button, such as the one on the card of Fan ’e tribune. */
  appearance?: 'primary' | 'soft'
  href: string
  /** What the button or link says, clear on its own: "Voorspellen", "Naar de Foarsizzing". */
  label: string
  type: 'button' | 'link'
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
  /** A second way on, as a link under the action: "Je verhalen". */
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
 * the page of the game. A row of cards is as high as its highest card. The button is a form
 * that only goes to the page: the design system has no link as a button.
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
          {lastRound.place === undefined ? null : ` · ${lastRound.place}`}
        </Text>
      )}
      {action.type === 'button' ? (
        <Form action={action.href} method="get">
          <Button appearance={action.appearance === 'soft' ? 'soft' : 'default'} type="submit">
            {action.label}
          </Button>
        </Form>
      ) : (
        <CardLink href={action.href}>{action.label}</CardLink>
      )}
      {more === undefined ? null : <CardLink href={more.href}>{more.label}</CardLink>}
    </Card>
  )
}

GameStatusCard.displayName = 'GameStatusCard'
