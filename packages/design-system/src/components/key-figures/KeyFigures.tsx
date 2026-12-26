import type { ComponentPropsWithoutRef, CSSProperties } from 'react'

import { classNames } from '../classNames'

/** One key figure: the number, its word and a line that says what it counts. */
export type KeyFigure = {
  /**
   * The number as it is shown, such as `52`, `1,26` or `315`. Of `16 van de 104` or
   * `19 van 19` the first number is large and the rest small.
   */
  figure: string
  /** What the number counts, in one word or two, such as `doelpunten`. */
  label: string
  /**
   * A short line that says what the number covers, such as `in alle competities`. A compact
   * row shows none: say under the row what limits the figures.
   */
  note?: string
}

export type KeyFiguresProps = Omit<ComponentPropsWithoutRef<'ul'>, 'children'> & {
  /**
   * Four figures in one row from 42rem of column, and two by two below it. Without it
   * four stand two by two at every width. Two or three are not changed by it.
   */
  across?: boolean
  /**
   * Small figures with only the word under them: four stand in one row from 28rem of column,
   * and two by two below it. Such as on the page of a player, where the figures are a summary
   * above the tables.
   */
  compact?: boolean
  /** Two to four figures. */
  figures: readonly KeyFigure[]
}

/*
 * The width of the characters a short figure is made of, in hundredths of an em of the display
 * font at the weight and stretch of a key figure, rounded up. The digits are tabular, so they
 * are all as wide. A character that is not in the list counts as a whole em.
 */
const characterWidths: Readonly<Record<string, number>> = {
  '%': 88,
  '+': 62,
  ',': 34,
  '-': 50,
  '–': 58,
  '.': 35,
  '−': 62,
  '½': 89,
  e: 52,
}

/* A figure that says how much we know of the whole, such as `16 van de 104` or `19 van 19`. */
const partOfWhole = /^(\S+) (van) ((?:de )?\S+)$/u

const digitWidth = 64
const unknownWidth = 100

/** How wide a figure is, in em, so key-figures.css can fit a short one to its card. */
const widthInEm = (figure: string) =>
  [...figure].reduce(
    (width, character) => width + (/\d/u.test(character) ? digitWidth : (characterWidths[character] ?? unknownWidth)),
    0,
  ) / 100

/** The large number, with the size that the number of its characters gives it. */
const largeNumber = (figure: string) => (
  <span
    className={classNames(
      'hf-key-figure-number',
      figure.length < 5 && 'hf-key-figure-number-short',
      figure.length >= 5 && 'hf-key-figure-number-long',
      figure.length >= 7 && 'hf-key-figure-number-longer',
    )}
    style={figure.length < 5 ? ({ '--hf-key-figure-width': widthInEm(figure) } as CSSProperties) : undefined}
  >
    {figure}
  </span>
)

/*
 * The number of a card. Of `16 van de 104` only the `16` is large and `van de 104` is small
 * behind it, or below it where there is no room. The text stays the same, spaces and all.
 */
const numberOf = (figure: string) => {
  const [, part, of, whole] = partOfWhole.exec(figure) ?? []

  if (part === undefined) {
    return largeNumber(figure)
  }

  return (
    <span className="hf-key-figure-counted">
      {largeNumber(part)}{' '}
      <span className="hf-key-figure-of">
        {of} <span className="hf-key-figure-whole">{whole}</span>
      </span>
    </span>
  )
}

/**
 * A row of two to four large numbers, each in a card of its own, such as at the top of the page
 * of a player. It is a list, so a screen reader says how many figures there are, and each item
 * reads as one sentence: "52 doelpunten, in alle competities". The number is plain text and not
 * a heading. key-figures.css sets the cards. A figure stays on one line: in a narrow card the
 * letters get smaller. Of a figure such as `16 van de 104` only the `16` is large. Four
 * stand two by two, at every width, unless the row is `across`: then
 * they stand in one row from 42rem of column, and in a column under 14rem they stand one under
 * the other. Two or three share the row when they fit, and otherwise wrap: three become two
 * and one, never three and one.
 */
export const KeyFigures = ({ across = false, className, compact = false, figures, ...props }: KeyFiguresProps) => (
  <ul
    {...props}
    className={classNames(
      'hf-key-figures',
      figures.length === 4 && 'hf-key-figures-four',
      figures.length === 4 && across && 'hf-key-figures-across',
      compact && 'hf-key-figures-compact',
      className,
    )}
    role="list"
  >
    {figures.map(({ figure, label, note }) => (
      <li className="hf-card hf-key-figure" key={`${figure} ${label}`}>
        <div className="hf-key-figure-parts">
          {numberOf(figure)} <span className="hf-key-figure-label">{label}</span>
          {compact || note === undefined ? null : (
            <>
              <span className="hf-key-figure-stop">, </span>
              <span className="hf-meta hf-key-figure-note">{note}</span>
            </>
          )}
        </div>
      </li>
    ))}
  </ul>
)
