import { Card, DescriptionList, Heading, Text } from '@fansite/design-system'

import { DataLine, missingData } from './DataLine'
import { penaltiesCard } from './matchShortcuts'

/**
 * The card "Strafschoppen" of the theme page Doelpunten: how many penalties sc Heerenveen
 * scored and how many the opponents scored against us, in the choice of competition and in the
 * season or in all seasons. It is a `DescriptionList` of two short pairs next to each other,
 * the name above the number. We only know the penalties that were scored, so a line says so,
 * and another of how many played matches we do not know the goals. A shoot-out penalty is not a
 * match penalty and is not counted. Without a penalty there is no list, but the card stays and
 * says "Geen strafschoppen" (#1215).
 */
export function PenaltiesCard({
  against,
  for: scored,
  known,
  level = 2,
  played,
}: {
  against: number
  for: number
  known: number
  level?: 2 | 3
  played: number
}) {
  return (
    <Card aria-labelledby={penaltiesCard.id} surface="soft">
      <Heading anchor id={penaltiesCard.id} level={level}>
        {penaltiesCard.name}
      </Heading>
      {scored + against === 0 ? (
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
      <Text appearance="meta">We hebben geen informatie over gemiste strafschoppen.</Text>
      <DataLine missing={[missingData(known, played, 'de doelpunten')]} />
    </Card>
  )
}
