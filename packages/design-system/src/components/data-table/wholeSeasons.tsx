import type { ReactNode } from 'react'

/** A season as it is written, such as `2025/26`. The split keeps it, at the odd places. */
const season = /((?<!\d)\d{4}\/\d{2}(?!\d))/u

/**
 * What a table shows, with every season in a text on one line: a season never breaks, not even
 * in a row header, which may break anywhere. The words around a season wrap as ever. Anything
 * but text stays as it is, so a cell that holds an element of its own keeps its seasons whole
 * itself, with the class `hf-data-table-whole`.
 */
export const wholeSeasons = (content: ReactNode): ReactNode => {
  if (typeof content !== 'string') {
    return content
  }

  const parts = content.split(season)

  return parts.length === 1
    ? content
    : parts.map((part, index) =>
        index % 2 === 0 ? (
          part
        ) : (
          // The same season can stand twice, so the place is the key.
          <span className="hf-data-table-whole" key={index}>
            {part}
          </span>
        ),
      )
}
