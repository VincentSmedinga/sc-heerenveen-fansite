import type { DataTableCell } from '@fansite/design-system'

import { formatNumber } from '@fansite/design-system/number'

/** A figure a table shows as text, such as `1,71`, which sorts as the number `1.71`. */
export const figureCell = (sortValue: number, text: string): DataTableCell => ({ sortValue, text })

/**
 * A score such as `7–5`, which a table sorts as the goal difference. A score with a number
 * from 1.000 is long, and may break after its dash where a table has little room.
 */
export const scoreCell = (goalsFor: number, goalsAgainst: number): DataTableCell => ({
  ...(Math.max(goalsFor, goalsAgainst) >= 1000 ? { breaks: true } : {}),
  sortValue: goalsFor - goalsAgainst,
  text: `${formatNumber(goalsFor)}–${formatNumber(goalsAgainst)}`,
})
