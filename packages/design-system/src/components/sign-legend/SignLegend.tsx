import type { ReactNode } from 'react'

import { legendOf, type LegendSign } from '../table-columns'

export type SignLegendProps = {
  /** The id by which a table or a list names the legend as its description. */
  id?: string | undefined
  /** The abbreviations and signs in use with their meaning, such as `n.v.` for extra time. */
  items?: readonly LegendSign[]
  /** What has no item of its own, such as "Een streepje: …", one line each. */
  notes?: readonly (false | ReactNode)[]
}

/**
 * The explanation of the signs in data that are not a table with a `legend` of its own, such
 * as a list of matches: one block directly under the data, in the form of the legend under a
 * table. First the items, then the lines without an item, with white space between them. With
 * neither there is nothing.
 */
export function SignLegend({ id, items = [], notes = [] }: SignLegendProps) {
  const legend = legendOf(items, notes)

  return legend === undefined ? null : (
    <p className="hf-meta hf-bar-legend" id={id}>
      {legend}
    </p>
  )
}
