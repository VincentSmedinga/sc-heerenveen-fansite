import { Text } from '@fansite/design-system'
import { Fragment, type ReactNode } from 'react'

/**
 * A part of the line stays on one line with the dot after it, so the line only breaks between
 * two parts. It wraps in itself only where it is wider than the whole line, as with large text
 * on a narrow phone. A no-break space would not do: with large text the browser hyphenates,
 * and it would split a word at the end of a line.
 */
const partStyle = { display: 'inline-block' }

/**
 * The second line of an item of a list, in small quiet letters: its parts with a middle dot
 * between them. A screen reader gets a comma instead of the dot.
 */
export function MetaLine({ parts }: { parts: readonly ReactNode[] }) {
  return (
    <Text appearance="meta">
      {parts.map((part, index) => (
        <Fragment key={index}>
          <Text as="span" style={partStyle}>
            {part}
            {index < parts.length - 1 ? (
              <>
                <Text aria-hidden="true" as="span">
                  {' ·'}
                </Text>
                <Text as="span" className="hf-visually-hidden">
                  ,
                </Text>
              </>
            ) : null}
          </Text>{' '}
        </Fragment>
      ))}
    </Text>
  )
}
