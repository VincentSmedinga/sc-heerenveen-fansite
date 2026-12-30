import { Text } from '@fansite/design-system'

import { type PointsCount, pointsNote } from './points'

/**
 * The line under a table with points that says how they count: "Punten: 2 voor winst en 1 voor
 * gelijk." on a season that gave two for a win, and over more seasons with such a season among
 * them that three is counted, also until then. Elsewhere nothing, as a visitor expects three.
 * It is a line of its own and not a note in the legend, whose items never break, so a long one
 * would make a phone scroll sideways.
 */
export function PointsLine({ points }: { points: PointsCount }) {
  const note = pointsNote(points)

  return note === undefined ? null : <Text appearance="meta" className="hf-text-remark">{`Punten: ${note}.`}</Text>
}
