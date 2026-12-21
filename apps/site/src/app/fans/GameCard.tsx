import { GameStatusCard, Strong, Text } from '@fansite/design-system'

import type { GameCardData, StatusCardData } from './game-card-data'

/** The card of one game on the page Fans for a supporter: what to do, or what they did. */
export function GameCard(card: StatusCardData) {
  const { action, game, heading, lines, note, title } = card
  const lastRound = 'lastRound' in card ? card.lastRound : undefined
  const more = 'more' in card ? card.more : undefined
  const tag = 'tag' in card ? card.tag : undefined

  return (
    <GameStatusCard
      action={action}
      game={game}
      heading={heading}
      {...(lastRound === undefined ? {} : { lastRound })}
      {...(more === undefined ? {} : { more })}
      {...(tag === undefined ? {} : { tag })}
    >
      {title === undefined ? null : (
        <Text>
          <Strong>{title}</Strong>
        </Text>
      )}
      {lines.map((line) => (
        <Text key={line}>{line}</Text>
      ))}
      {note === undefined ? null : <Text appearance="meta">{note}</Text>}
    </GameStatusCard>
  )
}

/** The card of one game for a visitor without a login: what the game is, and the way in. */
export function GameIntroCard({
  action,
  game,
  heading,
  invitation,
}: Pick<GameCardData, 'action' | 'game' | 'heading'> & { invitation: string }) {
  return (
    <GameStatusCard action={action} game={game} heading={heading}>
      <Text>{invitation}</Text>
    </GameStatusCard>
  )
}
