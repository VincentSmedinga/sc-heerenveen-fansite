import {
  Card,
  CardLink,
  GameHeading,
  Heading,
  PredictionCrowd,
  type PredictionCrowdProps,
  Text,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { getDatabase } from '#src/database'
import { reasonOf } from '#src/errors'
import { isFormOpen, isOpen, matchCardPath, predictionPath } from '#src/fans/prediction'
import { type MatchCrowd, matchCrowd, oldMatchCrowd, shareText } from '#src/fans/prediction-crowd'

import { logFailedPart } from './part-failure'

// The card Foarsizzing on the page of a match (issue 1453): what supporters predicted, as
// figures for a group and never a name. The page is the same for every visitor, so the card
// reads nothing personal: only the cached figures of the match and the state of the form. While
// the form of the match is open, the card is there without predictions too, and invites the
// visitor to be the first (issue 1906).

/** What the card needs, or nothing when the match has no card. */
export type PredictionCrowdData = {
  /** The figures, with a count of 0 while the form is open and nobody predicted. */
  crowd: MatchCrowd
  /** Whether the form is open for this match, so the card can link to it. */
  formOpen: boolean
  /** Whether the kick-off has been. */
  reveal: boolean
}

const people = (count: number) =>
  count === 1 ? '1 fan voorspelde deze wedstrijd.' : `${formatNumber(count)} fans voorspelden deze wedstrijd.`

/** The properties of `PredictionCrowd` for the figures of a match. */
export function crowdProps({ crowd, reveal }: Pick<PredictionCrowdData, 'crowd' | 'reveal'>): PredictionCrowdProps {
  const { after, count, spread } = crowd

  if (count === 0) {
    return { children: 'Nog niemand voorspelde deze wedstrijd.' }
  }

  if (spread === undefined) {
    return { children: reveal ? people(count) : `${people(count)} Wat ze voorspelden, zie je bij de aftrap.` }
  }

  // The score that was played always has a row of its own (issue 1946), so the line above the
  // list only says how many predicted.
  const scores = [
    ...spread.scores.map((score) => ({ ...score, actual: score.label === spread.actual?.score })),
    ...(spread.other > 0 ? [{ count: spread.other, label: 'anders', rest: true }] : []),
  ]

  return {
    children: people(count),
    ...(after === undefined
      ? {}
      : {
          figures: [
            { figure: after.average, label: 'gemiddeld voorspeld', note: `van ${formatNumber(count)} voorspellingen` },
            { figure: formatNumber(after.exact), label: 'precies goed', note: shareText(after.exact, count) },
            { figure: formatNumber(after.outcome), label: 'goede uitslag', note: shareText(after.outcome, count) },
          ],
        }),
    outcomes: {
      ...(spread.actual === undefined ? {} : { actual: spread.actual.outcome }),
      draws: spread.draws,
      losses: spread.losses,
      wins: spread.wins,
    },
    scores,
  }
}

/**
 * The card for an old match (issue 1457): what visitors of the old fansite predicted, from the
 * counts of the import. It is the card of `PredictionCrowdCard` after the match, without the
 * figures about points and the average, and with the source under it. It has no card without
 * counts. It too is short, with a button that adds the other scores (issues 2891 and 2925).
 */
export async function loadOldPredictionCrowd(match: { id: number }): Promise<MatchCrowd | undefined> {
  return oldMatchCrowd(match.id)
}

/**
 * What the card shows for a match: nothing when nobody predicted and the form of the match is
 * not open. Before the kick-off it is the count, which is 0 when the
 * form is open and nobody predicted; from the kick-off the figures too. The match is the one of
 * the page, so the cache gets keys of matches that exist.
 */
export async function loadPredictionCrowd(
  match: { id: number; kickoffAt: Date | null },
  now = new Date(),
): Promise<PredictionCrowdData | undefined> {
  const reveal = match.kickoffAt !== null && match.kickoffAt.getTime() <= now.getTime()
  // The form is open for the first matches to come only (`isFormOpen`). `isOpen` first, so a
  // match that has begun or has no known kick-off asks the database nothing more.
  const formOpen = isOpen(match, now) && (await isFormOpen(getDatabase().db, match.id, now))
  const crowd = await matchCrowd(match.id, reveal)

  if (crowd === undefined) {
    return formOpen ? { crowd: { count: 0 }, formOpen, reveal } : undefined
  }

  return { crowd, formOpen, reveal }
}

export function OldPredictionCrowdCard({ crowd }: { crowd: MatchCrowd }) {
  return (
    <Card aria-labelledby="prognose-supporters" game="prognose">
      <GameHeading id="prognose-supporters" level={2} meta="Van de fans">
        Foarsizzing
      </GameHeading>
      <Heading appearance={3} level={3}>
        Wat fans toen voorspelden
      </Heading>
      <PredictionCrowd {...crowdProps({ crowd, reveal: true })} folded headingLevel={3} />
      <Text appearance="meta">Voorspellingen van bezoekers van de Fansite, 2001 tot 2007.</Text>
    </Card>
  )
}

/**
 * The card Foarsizzing: the heading with "Van de fans" beside it, and the figures in their
 * short form, with a button that adds the other scores (issues 2891 and 2925). The link to
 * the card of this match on the page of the game stands there while its form is open:
 * "Voorspel als eerste" when nobody predicted, "Voorspel ook" after that. "Stand
 * Foarsizzing" after the match goes to the ranking of this match.
 */
export function PredictionCrowdCard({
  data,
  matchId,
  played,
}: {
  data: PredictionCrowdData
  matchId: number
  played: boolean
}) {
  return (
    <Card aria-labelledby="prognose-supporters" game="prognose">
      <GameHeading id="prognose-supporters" level={2} meta="Van de fans">
        Foarsizzing
      </GameHeading>
      <PredictionCrowd {...crowdProps(data)} folded />
      {data.formOpen ? (
        <CardLink href={matchCardPath(matchId)}>
          {data.crowd.count === 0 ? 'Voorspel als eerste' : 'Voorspel ook'}
        </CardLink>
      ) : null}
      {played && data.crowd.after !== undefined ? (
        <CardLink href={`${predictionPath}/stand?wedstrijd=${matchId}`}>Stand Foarsizzing</CardLink>
      ) : null}
    </Card>
  )
}

/** The counts for an old match. A failed reading leaves the card out and logs it. */
export async function readOldPredictionCrowd(match: { id: number }) {
  try {
    return await loadOldPredictionCrowd(match)
  } catch (error) {
    logFailedPart(`Could not read what supporters predicted for old match ${match.id}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * The card for a page of a match, or nothing. A failed reading leaves the card out and logs it,
 * so a problem with the card never takes the page of the match with it.
 */
export async function readPredictionCrowd(match: { id: number; kickoffAt: Date | null }, now = new Date()) {
  try {
    return await loadPredictionCrowd(match, now)
  } catch (error) {
    logFailedPart(`Could not read what supporters predicted for match ${match.id}: ${reasonOf(error)}`)

    return undefined
  }
}
