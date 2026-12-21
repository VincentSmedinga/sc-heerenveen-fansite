import type { ReactNode } from 'react'

import { Card, CardLink, Heading, PredictionCrowd, ScoreGrid, Tag, Text } from '@fansite/design-system'

import { ForScreenReaders } from '#src/fans/ForScreenReaders'
import { NoMatchCard as GameNoMatchCard, MatchLine } from '#src/fans/GameCards'
import {
  clubsOf,
  deadlineText,
  isOpen,
  type PredictionMatch,
  predictionPath,
  type PredictionValues,
} from '#src/fans/prediction'
import { crowdProps, type PredictionCrowdData } from '#src/PredictionCrowdCard'
import { reportAddress } from '#src/report-data'

import { PageLogIn } from '../inloggen/PageLogIn'
import { AheadForm, type AheadItem } from './AheadForm'
import { PredictionForm } from './PredictionForm'

/**
 * The card of the matches after the next, for a supporter who is logged in: one heading, a line
 * that says why to predict ahead, and one form for all the matches. Each match shows its Tag,
 * its line and its fields, or the line that its kick-off is not known. A visitor does not see
 * the card: the page shows the first match only.
 */
export function AheadCard({
  id,
  matches,
  now,
  saved,
}: {
  id: string
  matches: readonly PredictionMatch[]
  now: Date
  /** What the supporter predicted, by number of the match. */
  saved: Readonly<Record<number, PredictionValues | undefined>>
}) {
  const items: AheadItem[] = matches.map((match) => {
    const open = isOpen(match, now) && match.kickoffAt !== null
    const clubs = clubsOf(match)

    return {
      awayName: clubs.away,
      homeName: clubs.home,
      info: (
        <>
          <Text>
            {open && match.kickoffAt !== null ? (
              <Tag tone="open">{deadlineText(match.kickoffAt, now)}</Tag>
            ) : (
              <Tag>Aftrap nog niet bekend</Tag>
            )}
          </Text>
          <MatchLine match={match} now={now} />
        </>
      ),
      matchId: match.id,
      open,
      opponent: match.opponent,
      saved: saved[match.id],
    }
  })

  return (
    <Card aria-labelledby={id} game="prognose">
      <Heading id={id} level={2}>
        {matches.length === 1 ? 'Voorspel alvast de wedstrijd daarna' : 'Voorspel alvast de wedstrijden daarna'}
      </Heading>
      <Text>Ga je op vakantie? Zo mis je geen ronde.</Text>
      <AheadForm items={items} />
    </Card>
  )
}

/**
 * The card of a match that has begun: the Tag Gesloten, what that means, the prediction of the
 * supporter without fields (or that there was none), and the link to the match.
 */
export function ClosedCard({
  crowd,
  id,
  loggedIn,
  match,
  now,
  saved,
}: {
  /** What supporters predicted, the same as on the page of the match, or `undefined`. */
  crowd?: PredictionCrowdData | undefined
  id: string
  loggedIn: boolean
  match: PredictionMatch
  now: Date
  saved: PredictionValues | undefined
}) {
  const clubs = clubsOf(match)

  return (
    <Card aria-labelledby={id} game="prognose">
      <Heading id={id} level={2}>
        Volgende wedstrijd<ForScreenReaders>{`: ${match.opponent}`}</ForScreenReaders>
      </Heading>
      <Text>
        <Tag tone="closed">Gesloten</Tag>
      </Text>
      <MatchLine match={match} now={now} />
      <Text>De wedstrijd is begonnen. Na de rust zie je je eerste punten.</Text>
      {loggedIn ? (
        saved === undefined ? (
          <Text>Je hebt niet voorspeld.</Text>
        ) : (
          <ScoreGrid awayName={clubs.away} homeName={clubs.home} legend="Jouw voorspelling" readOnly values={saved} />
        )
      ) : null}
      {crowd === undefined ? null : <PredictionCrowd {...crowdProps(crowd)} headingLevel={3} />}
      <CardLink href={reportAddress(match.season, match.matchDate, match.clubSlug)}>Naar de wedstrijd</CardLink>
    </Card>
  )
}

/** The card for the time that no match is known: one line. */
export function NoMatchCard({ heading, id }: { heading: string; id: string }) {
  return (
    <GameNoMatchCard game="prognose" heading={heading} id={id}>
      De volgende wedstrijd is nog niet bekend.
    </GameNoMatchCard>
  )
}

/**
 * The card of the next match to come: the heading with the Tag and the deadline, the match, and
 * then the form for a supporter who is logged in, or the way in for a visitor. With no known
 * kick-off the form stays closed and a line says why.
 */
export function OpenCard({
  id,
  loggedIn,
  match,
  now,
  saved,
}: {
  id: string
  loggedIn: boolean
  match: PredictionMatch
  now: Date
  saved: PredictionValues | undefined
}) {
  const open = isOpen(match, now)
  const clubs = clubsOf(match)

  let body: ReactNode

  if (!open || match.kickoffAt === null) {
    body = <Text>Zodra de aftrap bekend is, kun je hier voorspellen.</Text>
  } else if (!loggedIn) {
    body = <PageLogIn idPrefix={`${id}-`} level={3} message="Log in om te voorspellen." returnTo={predictionPath} />
  } else {
    body = (
      <PredictionForm
        awayName={clubs.away}
        homeName={clubs.home}
        matchId={match.id}
        opponent={match.opponent}
        saved={saved}
      />
    )
  }

  return (
    <Card aria-labelledby={id} game="prognose">
      <Heading id={id} level={2}>
        Voorspel de volgende wedstrijd
        <ForScreenReaders>{`: ${match.opponent}`}</ForScreenReaders>
      </Heading>
      <Text>
        {open && match.kickoffAt !== null ? (
          <Tag tone="open">{deadlineText(match.kickoffAt, now)}</Tag>
        ) : (
          <Tag>Aftrap nog niet bekend</Tag>
        )}
      </Text>
      <MatchLine match={match} now={now} />
      {body}
    </Card>
  )
}
