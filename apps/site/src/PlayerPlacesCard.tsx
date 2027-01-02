import { Card, Heading, PlacePitch, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import type { PlayerPlaces } from './player-places'

import { DataLine, whateverChosen } from './DataLine'
import { missingLineups } from './missing-lineups'

/** The id of the heading that names the card. */
export const playerPlacesCardId = 'plek-op-het-veld'

/**
 * The card "Plek op het veld" (#3078), on top of the side column: where he began, over all
 * competitions. `missing` names the seasons of which we lack line-ups.
 */
export function PlayerPlacesCard({
  hasChoice = false,
  missing,
  places: { places, starts },
}: {
  /** Whether the page has a choice of competition, which this card does not follow. */
  hasChoice?: boolean
  missing?: string | undefined
  places: PlayerPlaces
}) {
  return (
    <Card aria-labelledby={playerPlacesCardId} surface="soft">
      <Heading id={playerPlacesCardId} level={2}>
        Plek op het veld
      </Heading>
      <Text>{formatNumber(starts)} keer in de basis met een bekende plek.</Text>
      <PlacePitch places={places} />
      <DataLine
        limits={hasChoice ? whateverChosen('alle competities') : []}
        missing={[missingLineups(missing, 'De plekken tellen')]}
      />
    </Card>
  )
}
