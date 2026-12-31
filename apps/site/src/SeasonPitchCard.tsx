import { Card, Disclosure, Heading, PlaceContenders, SeasonPitch, Text } from '@fansite/design-system'

import { ourClub } from './match-page'
import { fewestMatches, type SeasonPitchFigures } from './season-pitch'

/**
 * The card "Basisspelers per positie" of Spelers › Speeltijd (#2074): our half of the pitch
 * with who began most matches at each place, and behind a fold the places with competition,
 * when there are any. With too few matches of the chosen competition it has only the line about
 * the matches and a sentence that says why. Its image has the pitch and its legend, not the
 * fold.
 */
export function SeasonPitchCard({
  line,
  pitch,
  seasonOnImage,
}: SeasonPitchFigures & {
  /** The season on the image, for a season that is over. */
  seasonOnImage?: string | undefined
}) {
  return (
    <Card
      aria-labelledby="basisspelers-per-positie"
      shareable={pitch === undefined ? undefined : { season: seasonOnImage }}
    >
      <Heading anchor id="basisspelers-per-positie" level={2}>
        Basisspelers per positie
      </Heading>
      <Text appearance="meta">{line}</Text>
      {pitch === undefined ? (
        <Text>Voor percentages zijn dit er te weinig. Vanaf {fewestMatches} wedstrijden zie je wie waar stond.</Text>
      ) : (
        <>
          <SeasonPitch formation={pitch.formation} matches={pitch.matches} places={pitch.places} teamName={ourClub} />
          {pitch.contenders.places.length === 0 ? null : (
            <Disclosure data-hf-card-share-skip summary="Concurrenten">
              <PlaceContenders {...pitch.contenders} />
            </Disclosure>
          )}
        </>
      )}
    </Card>
  )
}
