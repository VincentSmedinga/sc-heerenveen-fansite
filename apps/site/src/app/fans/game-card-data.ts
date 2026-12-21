import type { GameStatusAction, TagProps } from '@fansite/design-system'

import { pointsText } from '#src/fans/fjouwer-form'
import { deadlineText } from '#src/fans/prediction'
import { mayTakePart } from '#src/fans/take-part'

// What a card of a game on the page Fans says for a supporter who is logged in (issues 1646 and
// 2271). A reader per game works it out, and GameCard.tsx draws it.

/** The supporter of the session, as far as the cards need one. */
export type CardSupporter = { createdAt: Date; disabledAt: Date | null; id: number }

export type GameCardData = {
  action: GameStatusAction
  game: 'fantest' | 'fjouwer' | 'prognose' | 'uitblinker'
  heading: string
  /** What the last round brought the supporter: the points with a plus, and the place. */
  lastRound?: { place?: string; points: string }
  /** What there is to do, or what the supporter did. */
  lines: string[]
  /** A small line under the text, such as the moment the game closes. */
  note?: string
  tag: { text: string; tone: NonNullable<TagProps['tone']> }
  /** The match the game is about, in bold above the text. */
  title?: string
}

/** A card on the page Fans for a supporter who is logged in. */
export type StatusCardData = GameCardData | TribuneCardData

/**
 * The card of Fan ’e tribune (#2275). It is no game: it has no tag, and it has a second way on
 * under the action, the link to "Je verhalen".
 */
export type TribuneCardData = Omit<GameCardData, 'game' | 'lastRound' | 'tag'> & {
  game: 'tribune'
  more?: { href: string; label: string }
}

/** The tag of a game that is open, with the moment it closes: "Open tot zaterdag 16:45". */
export const openTag = (closesAt: Date, now: Date) => ({ text: deadlineText(closesAt, now), tone: 'open' }) as const

export const todoTag = { text: 'Nog te doen', tone: 'todo' } as const

/** The tag of a game of which the supporter did everything that is to be done. */
export const doneTag = { text: 'Klaar', tone: 'neutral' } as const

export const closedTag = { text: 'Gesloten', tone: 'closed' } as const

/** The supporter who may take part, or nobody: a blocked account gets nothing of its own. */
export const playerOf = (supporter: CardSupporter | undefined) =>
  supporter !== undefined && mayTakePart(supporter) ? supporter : undefined

/** The points of a round as the card shows them: `+25`, and `−3` for a negative total. */
export const roundPoints = (points: number) => (points < 0 ? pointsText(points) : `+${pointsText(points)}`)
