import { Card, DescriptionList, Heading, Text } from '@fansite/design-system'

import { DataLine, missingData } from './DataLine'
import { penaltiesCard } from './matchShortcuts'

/**
 * The card "Strafschoppen" of the theme page Doelpunten: how many penalties sc Heerenveen
 * scored and how many the opponents scored against us, in the choice of competition and in the
 * season or in all seasons. It is a `DescriptionList` of two short pairs next to each other,
 * the name above the number. Under it, the same pairs for the missed penalties we know (#2190),
 * only when there is at least one. We know a missed penalty only when a record or Wikipedia
 * names it, so the card shows no share of the penalties that went in, and a line says that
 * there are more. Another line says of how many played matches we do not know the goals. A
 * shoot-out penalty is not a match penalty and is not counted. Without a penalty there is no
 * list, but the card stays and says "Geen strafschoppen" (#1215).
 */
export function PenaltiesCard({
  against,
  for: scored,
  known,
  missed,
  played,
}: {
  against: number
  for: number
  known: number
  missed: { against: number; for: number }
  played: number
}) {
  const anyMissed = missed.for + missed.against > 0

  return (
    <Card aria-labelledby={penaltiesCard.id} surface="soft">
      <Heading anchor id={penaltiesCard.id} level={2}>
        {penaltiesCard.name}
      </Heading>
      {scored + against === 0 && !anyMissed ? (
        <Text>Geen strafschoppen</Text>
      ) : (
        <DescriptionList short>
          <DescriptionList.Item term="Voor ons, benut">
            <Text>{scored}</Text>
          </DescriptionList.Item>
          <DescriptionList.Item term="Tegen ons, benut">
            <Text>{against}</Text>
          </DescriptionList.Item>
        </DescriptionList>
      )}
      {anyMissed && (
        <DescriptionList short>
          <DescriptionList.Item term="Voor ons, gemist">
            <Text>{missed.for}</Text>
          </DescriptionList.Item>
          <DescriptionList.Item term="Tegen ons, gemist">
            <Text>{missed.against}</Text>
          </DescriptionList.Item>
        </DescriptionList>
      )}
      <Text appearance="meta" className="hf-text-remark">
        Een gemiste strafschop kennen we alleen als Wikipedia of de wedstrijdgegevens hem noemen. Er zijn er in
        werkelijkheid meer.
      </Text>
      <DataLine missing={[missingData(known, played, 'de doelpunten')]} />
    </Card>
  )
}
