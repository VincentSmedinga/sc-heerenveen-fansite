import type { ReactNode } from 'react'

import {
  Card,
  CardLink,
  DataTable,
  Heading,
  Link,
  type MatchPlayerName,
  Notice,
  PlayerName,
  tableLegend,
  Tag,
  Text,
} from '@fansite/design-system'

import { ratingRulesPath, yearWinnersPath } from '#src/fans-paths'
import { RulesCard as GameRulesCard, MatchLine } from '#src/fans/GameCards'
import { type MatchRatings, ratingMinimum, type SeasonWinner } from '#src/fans/match-ratings'
import { clubsOf } from '#src/fans/prediction'
import {
  closingText,
  deadlineTag,
  lateMessage,
  nextDayText,
  ownGradeText,
  type RatingCoach,
  type RatingMatch,
  ratingPath,
  type RatingPlayer,
  waitingText,
} from '#src/fans/rating'
import { gradeText, RatingsTable, supportersText } from '#src/MatchRatingsCard'
import { nameOfPlayer } from '#src/record-view'

// The cards of the page of the game Uitblinker (issue 1470). Each one is a server component
// that gets what it shows; the form is a client component of its own (RatingForm).

/**
 * The card of a match whose window is closed, for everyone: the Uitblinker, the averages and
 * the number of supporters. It has nothing for a match that no supporter rated.
 */
export function ClosedResultCard({ match, now, ratings }: { match: RatingMatch; now: Date; ratings: MatchRatings }) {
  return (
    <Card aria-labelledby="uitslag" game="uitblinker">
      <Heading id="uitslag" level={2}>
        Uitslag van de laatste wedstrijd
      </Heading>
      <MatchLine match={match} now={now} played />
      {ratings.supporters < ratingMinimum ? null : <RatingsTable ratings={ratings} />}
      <Text appearance="meta">{supportersText(ratings.supporters)}.</Text>
    </Card>
  )
}

/**
 * The side card "Uitblinkers": the Uitblinker of each match of the season, the newest first,
 * as a table with the opponent, the player and his average, and the link to the Uitblinkers
 * of the year. A season without an Uitblinker says so instead of the table.
 */
export function EarlierWinnersCard({ season, winners }: { season: string; winners: readonly SeasonWinner[] }) {
  return (
    <Card aria-labelledby="eerdere-winnaars" game="uitblinker" surface="soft">
      <Heading id="eerdere-winnaars" level={2}>
        Uitblinkers
      </Heading>
      {winners.length === 0 ? (
        <Text>Dit seizoen is er nog geen Uitblinker.</Text>
      ) : (
        <DataTable
          caption={`Uitblinkers ${season}`}
          columns={['Wedstrijd', 'Uitblinker', { abbreviation: 'Gem', name: 'gemiddeld cijfer' }]}
          contextRowHeaders
          legend={tableLegend([{ abbreviation: 'Gem', name: 'gemiddeld cijfer' }])}
          rows={winners.map((winner) => ({
            cells: [winner.name, gradeText(winner.average)],
            header: winner.opponent,
          }))}
          sortable={false}
        />
      )}
      <CardLink href={yearWinnersPath}>Útblinker van het jaar</CardLink>
    </Card>
  )
}

/** The text for an account that was made after the match began. */
export function LateNotice() {
  return <Notice>{lateMessage}</Notice>
}

/**
 * The card for the time that no window is open: when the next match is known, the one after
 * which the grades can be given, and otherwise a line without a date.
 */
export function NextMatchCard({
  beforeStart = false,
  next,
}: {
  /** No match from the start of Útblinker (1 January 2027) was played yet. */
  beforeStart?: boolean
  next: RatingMatch | undefined
}) {
  const clubs = next === undefined ? undefined : clubsOf(next)

  return (
    <Card aria-labelledby="volgende-wedstrijd" game="uitblinker">
      <Heading id="volgende-wedstrijd" level={2}>
        Volgende wedstrijd
      </Heading>
      <Text>
        {next === undefined || clubs === undefined
          ? beforeStart
            ? 'Útblinker begint in 2027. Zodra de eerste wedstrijd van dat jaar is gespeeld en de wedstrijdgegevens af zijn, geef je hier je cijfers.'
            : 'De volgende wedstrijd is nog niet bekend. Zodra die is gespeeld en de wedstrijdgegevens af zijn, geef je hier je cijfers.'
          : `${beforeStart ? 'Útblinker begint in 2027. ' : ''}Na ${clubs.home} – ${clubs.away} (${nextDayText(next)}) geef je hier je cijfers, zodra de wedstrijdgegevens af zijn.`}
      </Text>
    </Card>
  )
}

/**
 * The card of the match that can be rated: the heading, the same for everyone, with the Tag and
 * the moment the window closes, the match, what to do, and then `children`: the form, the way
 * in, or what was saved.
 */
export function OpenCard({
  children,
  closesAt,
  match,
  now,
  withCoach = false,
}: {
  children: ReactNode
  closesAt: Date
  match: RatingMatch
  now: Date
  /** The match has a head coach, who gets a grade too. */
  withCoach?: boolean
}) {
  return (
    <Card aria-labelledby="geef-je-cijfers" game="uitblinker">
      <Heading id="geef-je-cijfers" level={2}>
        Geef je cijfers
      </Heading>
      <Text>
        <Tag tone="open">{deadlineTag(closesAt, now)}</Tag>
      </Text>
      <MatchLine match={match} now={now} played />
      <Text>
        Geef elke speler die 30 minuten of langer speelde een cijfer van 3 tot 9{withCoach ? ', en de trainer' : ''}.
        Met +½ komt er een half punt bij. Je kunt ze wijzigen tot {closingText(closesAt)}.
      </Text>
      {children}
    </Card>
  )
}

/** The card "Spelregels" beside the game: the short rules and the link to all rules. */
export function RulesCard() {
  return (
    <GameRulesCard game="uitblinker" href={ratingRulesPath}>
      <Text>
        Na elke wedstrijd geef je de spelers en de trainer een cijfer. Wie gemiddeld het hoogst scoort, is de
        uitblinker, speler of trainer. Je kunt je cijfers wijzigen zolang het kan.
      </Text>
    </GameRulesCard>
  )
}

/**
 * What a supporter sees after giving the grades: the table with their own grades, as wide as
 * its content, and under it the button to change them. The card above it already says until
 * when that can be done. There is no average before the window closes: the page of the match
 * stays the same for everyone until then.
 */
export function SavedView({
  coach,
  coachGrade,
  grades,
  names,
  players,
}: {
  /** The head coach of the match, or `null` for a match without one. */
  coach: null | RatingCoach
  /** The grade of the supporter for the coach. */
  coachGrade?: number
  /** The grades of the supporter, by the number of the appearance. */
  grades: ReadonlyMap<number, number>
  /** The parts of the names of the players, by the id of the player. */
  names: ReadonlyMap<number, MatchPlayerName>
  players: readonly RatingPlayer[]
}) {
  // The line-up is the order of the appearances, as in the table of a closed match.
  const ordered = players.toSorted((a, b) => a.appearanceId - b.appearanceId)

  return (
    <>
      {/* In a group the table is as wide as its content, not as wide as the card. */}
      <DataTable.Group>
        <DataTable
          caption="Jouw cijfers"
          columns={['Speler', 'Jij']}
          rows={[
            ...ordered.map((player) => ({
              cells: [ownGradeText(grades.get(player.appearanceId) ?? 0)],
              display: <PlayerName {...(names.get(player.playerId) ?? nameOfPlayer(player.name, undefined))} />,
              header: player.name,
            })),
            // The coach is the last row. Only a screen reader gets `trainer`, after the name.
            ...(coach === null
              ? []
              : [
                  {
                    cells: [ownGradeText(coachGrade ?? 0)],
                    display: <PlayerName {...nameOfPlayer(coach.name, undefined)} />,
                    header: coach.name,
                    note: 'trainer',
                  },
                ]),
          ]}
          sortable={false}
        />
      </DataTable.Group>
      <Text>
        <Link href={`${ratingPath}?wijzigen=1`} icon="arrow-right">
          Wijzigen
        </Link>
      </Text>
    </>
  )
}

/** The card of a match whose record is not finished: no form yet, and what to wait for. */
export function WaitingCard({ match, now }: { match: RatingMatch; now: Date }) {
  return (
    <Card aria-labelledby="geef-je-cijfers" game="uitblinker">
      <Heading id="geef-je-cijfers" level={2}>
        Geef je cijfers
      </Heading>
      <Text>
        <Tag>Nog niet open</Tag>
      </Text>
      <MatchLine match={match} now={now} played />
      <Text>{waitingText}</Text>
    </Card>
  )
}
