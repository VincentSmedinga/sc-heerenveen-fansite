import { CardLink } from '@fansite/design-system'

import { predictionRulesPath } from '#src/fans-paths'

/**
 * The line with the link to the rules of the game Foarsizzing, which the form, the points, the
 * list of predictions and the ranking all show (issue 1455).
 */
export function RulesLink() {
  return <CardLink href={predictionRulesPath}>Alle spelregels</CardLink>
}
