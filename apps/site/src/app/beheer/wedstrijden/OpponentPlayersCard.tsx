import { Card, CardLink, Heading, Text } from '@fansite/design-system'

import { opponentsPath } from './paths'

/** The card with the link to the screen with the opponent's players (#2356, #2392). */
export function OpponentPlayersCard({ matchId, opponent }: { matchId: number; opponent: string }) {
  return (
    <Card aria-labelledby="tegenstander-kop">
      <Heading id="tegenstander-kop" level={2}>
        Spelers van de tegenstander
      </Heading>
      <Text>Koppel de spelers van {opponent} aan hun profiel. Bewaar eerst je wijzigingen.</Text>
      <CardLink href={opponentsPath(matchId)}>Spelers van de tegenstander</CardLink>
    </Card>
  )
}
