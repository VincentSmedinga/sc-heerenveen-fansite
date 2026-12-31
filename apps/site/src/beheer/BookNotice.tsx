import type { Match } from '@fansite/db/schema'

import { Notice, Strong } from '@fansite/design-system'

/**
 * For a match of the centenary book: says above the form what the next import of the book sets
 * back, so an editor knows it before typing. Nothing is locked, and another match gets nothing.
 */
export function BookNotice({ match }: { match: Pick<Match, 'dataSource'> }) {
  if (match.dataSource !== 'jubileumboek') {
    return null
  }

  return (
    <Notice>
      <Strong>Uit het jubileumboek.</Strong> De volgende import van het boek zet de datum, de uitslag, de
      scheidsrechter, de toeschouwers, de doelpunten en onze opstelling, wissels en kaarten terug. Verbeter een fout
      daarin in het bestand van het seizoen. Wat het boek niet heeft, zoals een assist of de opstelling van de
      tegenstander, blijft staan.
    </Notice>
  )
}
