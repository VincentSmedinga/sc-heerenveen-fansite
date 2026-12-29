import { getDatabase } from '#src/database'
import { reasonOf } from '#src/errors'
import { clubsOf, kickoffText } from '#src/fans/prediction'
import {
  closingText,
  findOwnCoachRating,
  findOwnRatings,
  findRatingWindow,
  ownGradeText,
  type RatingMatch,
  ratingPath,
  type RatingPlayer,
  type RatingWindow,
} from '#src/fans/rating'

import { type CardSupporter, closedTag, doneTag, type GameCardData, openTag, playerOf, todoTag } from './game-card-data'

// The card of the game Uitblinker on the page Fans (issues 1470, 1646 and 2271): how the game
// stands, and for a supporter who takes part either the button that goes to the form or what
// they graded.

/** What the window and the supporter make of the card, without the figures. */
export type UitblinkerState = Pick<GameCardData, 'action' | 'lines' | 'tag'>

/**
 * What the card says until the first match of 2027 is played (#2340), for a supporter and for a
 * visitor. `next` is that match, when it is known.
 */
export function beforeStartText(next: RatingMatch | undefined) {
  const first = next === undefined ? undefined : clubsOf(next)

  return first === undefined
    ? 'Útblinker begint na de winterstop.'
    : `Útblinker begint na de winterstop. Na de eerste wedstrijd van 2027, ${first.home} – ${first.away}, geef je de spelers en de trainer een cijfer.`
}

/** The grade the supporter gave highest of the players of the match, and who got it. */
export function highestOf(
  players: readonly Pick<RatingPlayer, 'appearanceId' | 'name'>[],
  grades: ReadonlyMap<number, number>,
) {
  let highest: undefined | { grade: number; name: string }

  for (const { appearanceId, name } of players) {
    const grade = grades.get(appearanceId)

    if (grade !== undefined && (highest === undefined || grade > highest.grade)) {
      highest = { grade, name }
    }
  }

  return highest
}

/**
 * Reads what the card needs: the window, and how many grades the supporter gave. A failure is
 * logged and leaves the card out, so the page of Fans goes on.
 */
export async function readUitblinkerCard(
  supporter: CardSupporter | undefined,
  now = new Date(),
): Promise<GameCardData | undefined> {
  try {
    const { db } = getDatabase()
    const player = playerOf(supporter)
    const window = await findRatingWindow(db, now)
    const own =
      player === undefined || window.state !== 'open' ? undefined : await findOwnRatings(db, player.id, window.match.id)
    const coach =
      player === undefined || window.state !== 'open' || window.coach === null
        ? undefined
        : await findOwnCoachRating(db, player.id, window.match.id)
    const grades = (own?.size ?? 0) + (coach === undefined ? 0 : 1)
    const highest = own === undefined || window.state !== 'open' ? undefined : highestOf(window.players, own)
    const state = uitblinkerCardState(
      window,
      player === undefined ? undefined : { createdAt: player.createdAt, grades, highest },
      now,
    )

    return { ...state, game: 'uitblinker', heading: 'Útblinker' }
  } catch (error) {
    console.error(`Could not read the game Útblinker for the page Fans: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * Works out what the card says from the window and from what the supporter did. `supporter`
 * is empty for a blocked account. An account that was made after the match began does not take
 * part in it, so it gets no button and no "Nog te doen". A supporter who graded everybody is
 * "Klaar" and can still change the grades until the window closes.
 */
export function uitblinkerCardState(
  window: RatingWindow,
  supporter?: { createdAt: Date; grades: number; highest?: undefined | { grade: number; name: string } },
  now = new Date(),
): UitblinkerState {
  const link = (label: string) => ({ href: ratingPath, label }) as const

  if (window.state === 'none') {
    return {
      action: link('Naar Útblinker'),
      lines: [beforeStartText(window.next)],
      tag: { text: 'Nog niet open', tone: 'neutral' },
    }
  }

  if (window.state === 'closed') {
    return {
      action: link('Naar Útblinker'),
      lines: [
        'Geef de spelers en de trainer na elke wedstrijd een cijfer. Het venster van de laatste wedstrijd is dicht.',
      ],
      tag: closedTag,
    }
  }

  if (window.state === 'waiting') {
    return {
      action: link('Naar Útblinker'),
      lines: [
        'De wedstrijdgegevens van de laatste wedstrijd zijn nog niet af. Zodra de redactie weet wie hoe lang speelde, kun je cijfers geven.',
      ],
      tag: { text: 'Nog niet open', tone: 'neutral' },
    }
  }

  // The head coach counts as one more to rate, whenever the match has one.
  const players = window.players.length
  const toRate = players + (window.coach === null ? 0 : 1)
  const takesPart = supporter !== undefined && supporter.createdAt.getTime() < window.startsAt.getTime()

  if (!takesPart) {
    return {
      action: link('Naar Útblinker'),
      lines: [`Geef de spelers${window.coach === null ? '' : ' en de trainer'} van de laatste wedstrijd een cijfer.`],
      tag: openTag(window.closesAt, now),
    }
  }

  if (supporter.grades >= toRate) {
    return {
      action: link(`Wijzig je cijfers tot ${kickoffText(window.closesAt, now)}`),
      lines: [
        `Je gaf ${supporter.grades} cijfers.${supporter.highest === undefined ? '' : ` Je hoogste: ${supporter.highest.name} ${ownGradeText(supporter.highest.grade)}.`}`,
      ],
      tag: doneTag,
    }
  }

  return {
    action: { href: ratingPath, label: 'Cijfers geven' },
    lines: [
      `Geef ${players} spelers${window.coach === null ? '' : ' en de trainer'} een cijfer. Kan tot ${closingText(window.closesAt)}.`,
    ],
    tag: todoTag,
  }
}
