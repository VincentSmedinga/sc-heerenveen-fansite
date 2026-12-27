import { Text } from '@fansite/design-system'
import { Fragment } from 'react'

/**
 * The words of a short label, each on one line (`hf-data-table-whole`), so a row header such
 * as "Woensdag" or "Achtste finale" breaks between its words and never inside one (#2747). A
 * table that is then too wide scrolls in its own block. `hf-data-table-word` gives such a table
 * less padding in a narrow place; a season kept whole (`wholeSeasons`) does not have it.
 */
export function WholeWords({ children }: { children: string }) {
  return children.split(' ').map((word, index) => (
    // The words are a fixed text, so the place is the key. The space between two stands
    // outside them, so the line can break there.
    <Fragment key={index}>
      {index === 0 ? '' : ' '}
      <Text as="span" className="hf-data-table-whole hf-data-table-word">
        {word}
      </Text>
    </Fragment>
  ))
}
