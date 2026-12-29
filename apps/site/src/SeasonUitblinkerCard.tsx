import { Card, CardLink, Heading, Text, Winner } from '@fansite/design-system'

import type { SeasonUitblinker } from './fans/season-uitblinker'

import { yearWinnersPath } from './fans-paths'
import { ratingPath } from './fans/rating'

/**
 * The card "Uitblinker" at the top of the sidebar of the page Spelers (issue 1647): the
 * Uitblinker of the season, in the colour of the game. The running season shows the last match
 * with a result and, while the window is open, the way to give grades, named by the match. A
 * season that is over shows its Uitblinker of the year, with both on an equal rating.
 */
export function SeasonUitblinkerCard({ uitblinker }: { uitblinker: SeasonUitblinker }) {
  return (
    <Card aria-labelledby="uitblinker" game="uitblinker">
      <Heading id="uitblinker" level={2}>
        Útblinker
      </Heading>
      {uitblinker.kind === 'year' ? (
        <>
          {uitblinker.entries.map((entry, index) => (
            <Winner key={`${index}-${entry.name}`} {...entry} />
          ))}
          {uitblinker.source === undefined ? null : <Text appearance="meta">{uitblinker.source}</Text>}
          <CardLink href={yearWinnersPath}>Útblinker van het jaar</CardLink>
        </>
      ) : (
        <>
          {uitblinker.result === undefined ? (
            <Text>Geef de spelers van de laatste wedstrijd een cijfer.</Text>
          ) : (
            <>
              <Winner {...uitblinker.result.entry} />
              <Text appearance="meta">{uitblinker.result.supporters}</Text>
            </>
          )}
          {uitblinker.openMatch === undefined ? null : (
            <CardLink aria-label={`Geef cijfers voor ${uitblinker.openMatch}`} href={ratingPath}>
              Geef cijfers
            </CardLink>
          )}
        </>
      )}
    </Card>
  )
}
