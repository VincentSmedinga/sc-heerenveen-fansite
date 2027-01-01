import { Card, Heading, List, PlayerName, ShortFact, Text } from '@fansite/design-system'
import { Fragment } from 'react'

import { DataLine } from './DataLine'
import { completenessSentence, type SeasonSquad, showsPlayers, squadParts } from './season-squad'

/**
 * The card Selectie on the page Spelers: every player of the season in parts by position, and
 * under the heading how complete the list is. A player is the shirt number, the flag of the
 * country and the name (a `PlayerName` with `shirtNumber` and `country`, on a line of a
 * `ShortFact` for the thin lines), with a link to his page when he has one, and no photo.
 * Behind the name stands the how-manyth season it is, such as "3e seizoen", where our lists
 * prove it. A season whose squad we don't know has the heading and the sentence alone. The
 * card has no button for an image: it is a list, not a figure to share.
 */
export function SeasonSquadCard({
  over,
  squad,
}: {
  /** The season when it is over, such as "2025/26"; the current one has none. */
  over?: string | undefined
  squad: SeasonSquad
}) {
  const parts = showsPlayers(squad) ? squadParts(squad.players, squad.seasonNumbers) : []
  // Which squad we know is the line under the players, and alone it is the card's own text.
  const completeness = completenessSentence(
    squad.completeness,
    squad.players.length,
    over,
    squad.players.some((player) => player.source === 'wedstrijdgegevens'),
  )

  return (
    <Card aria-labelledby="selectie">
      <Heading anchor id="selectie" level={2}>
        Selectie
      </Heading>
      {parts.length === 0 ? <Text>{completeness}</Text> : null}
      {parts.map((part) => (
        <Fragment key={part.label ?? 'selectie'}>
          {part.label === null ? null : <Heading level={3}>{part.label}</Heading>}
          <List role="list">
            {part.players.map((player) => (
              <List.Item key={player.key}>
                <ShortFact>
                  <PlayerName
                    country={player.country}
                    givenName={player.givenName}
                    href={player.href}
                    lineBehind
                    shirtNumber={player.shirtNumber}
                    surname={player.surname}
                  >
                    {player.seasonLine}
                  </PlayerName>
                </ShortFact>
              </List.Item>
            ))}
          </List>
        </Fragment>
      ))}
      {parts.length === 0 ? null : <DataLine missing={[completeness]} />}
    </Card>
  )
}
