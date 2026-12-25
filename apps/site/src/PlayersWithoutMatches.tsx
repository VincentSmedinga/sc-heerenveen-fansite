import { PlayerName, Text } from '@fansite/design-system'
import { Fragment } from 'react'

import type { WithoutMatches } from './players-without-matches'

/**
 * The sentence under a table with the figures of a squad that names who did not play (#2606),
 * each name a link to the page of the player, when there is one. Nothing when everybody played.
 */
export function PlayersWithoutMatches({ without }: { without: undefined | WithoutMatches }) {
  if (without === undefined) {
    return null
  }

  return (
    <Text>
      {`${without.start} `}
      {without.players.map((player, index) => (
        <Fragment key={player.key}>
          {index === 0 ? null : index === without.players.length - 1 ? ' en ' : ', '}
          <PlayerName givenName={player.givenName} href={player.href} surname={player.surname} />
        </Fragment>
      ))}
      .
    </Text>
  )
}
