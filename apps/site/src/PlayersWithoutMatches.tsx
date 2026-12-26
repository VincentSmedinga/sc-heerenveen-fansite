import { JoinedNames, PlayerName, Text } from '@fansite/design-system'

import type { WithoutMatches } from './players-without-matches'

/**
 * The sentence under a table with the figures of a squad that names who did not play (#2606),
 * each name a link to the page of the player, when there is one. Nothing when everybody played.
 */
export function PlayersWithoutMatches({ without }: { without: undefined | WithoutMatches }) {
  if (without === undefined) {
    return null
  }

  const names = without.players.map((player) => ({
    key: player.key,
    name: <PlayerName givenName={player.givenName} href={player.href} surname={player.surname} />,
  }))

  return (
    <Text>
      {`${without.start} `}
      <JoinedNames names={names.slice(0, -1)} />
      {names.length > 1 ? ' en ' : null}
      <JoinedNames end="." names={names.slice(-1)} />
    </Text>
  )
}
