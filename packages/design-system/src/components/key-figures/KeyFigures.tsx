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
   * Narrow cards with only the word under each figure: four stand in one row from 32rem of
   * column, and two by two below it. Such as on the page of a player, where the figures are a
   * summary above the tables.
   */
  compact?: boolean
  /** Two to four figures. */
  figures: readonly KeyFigure[]
}

/*
 * The width of the characters a figure is made of, in hundredths of an em of the text font at
 * the weight of a figure, rounded up. A figure that stands alone has digits of their own
 * width, so a "1" leaves no gap. The letters are those of a figure that is a word, such as
 * "Achtste finale". A character that is not in the list counts as a whole em.
 */
const characterWidths: Readonly<Record<string, number>> = {
  ' ': 31,
  '0': 66,
  '1': 44,
  '2': 57,
  '3': 60,
  '4': 63,
  '5': 61,
  '6': 62,
  '7': 53,
  '8': 63,
  '9': 58,
  '%': 96,
  '+': 60,
  ',': 26,
  '-': 37,
  '–': 51,
  '.': 26,
  '−': 60,
  '½': 85,
  a: 55,
  A: 67,
  b: 59,
  B: 64,
  c: 51,
  C: 66,
  d: 59,
  D: 69,
  e: 56,
  E: 59,
  é: 56,
  ë: 56,
  f: 35,
  F: 57,
  g: 59,
  G: 72,
  h: 57,
  H: 70,
  i: 29,
  I: 42,
  ï: 30,
  j: 26,
  J: 55,
  k: 54,
  K: 66,
  l: 31,
  L: 55,
  m: 88,
  M: 85,
  n: 57,
  N: 71,
  o: 57,
  O: 74,
  ö: 57,
  p: 59,
  P: 62,
  q: 60,
  Q: 75,
  r: 37,
  R: 64,
  s: 50,
  S: 61,
  t: 37,
  T: 60,
  u: 56,
  U: 69,
  v: 51,
  V: 63,
  w: 73,
  W: 88,
  x: 53,
  X: 67,
  y: 50,
  Y: 63,
  z: 50,
  Z: 62,
}

/* A figure that says how much we know of the whole, such as `16 van de 104` or `19 van 19`. */
const partOfWhole = /^(\S+) (van) ((?:de )?\S+)$/u

const unknownWidth = 100

/** How wide a figure is, in em, so key-figures.css can fit it to its card. */
const widthInEm = (figure: string) =>
  [...figure].reduce((width, character) => width + (characterWidths[character] ?? unknownWidth), 0) / 100

/* A figure without a digit is a word, such as "Gewonnen" or "Achtste finale" (#2823). */
const isWord = (figure: string) => !/\d/u.test(figure)

/** The large number, which says how wide it is. */
const largeNumber = (figure: string) => (
  <span className="hf-key-figure-number" style={{ '--hf-key-figure-width': widthInEm(figure) } as CSSProperties}>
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
 * a heading. key-figures.css sets the cards. A figure stays on one line: in a card that is too
 * narrow for it the figure gets smaller. Of a figure such as `16 van de 104` only the `16` is
 * large. Four stand two by two, at every width, unless the row is `across`: then they stand in
 * one row from 42rem of column, and in a column under 14rem they stand one under the other. Two
 * or three share the row when they fit, and otherwise wrap: three become two and one, never
 * three and one. A figure that is a word, without a digit, such as "Achtste finale", has the
 * whole width in a column under 28rem, so it stays large, with the other card under it; in a
 * wider column it stands beside it while the word fits at its full size.
 */
export const KeyFigures = ({ across = false, className, compact = false, figures, ...props }: KeyFiguresProps) => (
  <ul
    {...props}
    className={classNames(
      'hf-key-figures hf-cards',
      figures.length === 4 && 'hf-key-figures-four',
      figures.length === 4 && across && 'hf-key-figures-across',
      compact && 'hf-key-figures-compact',
      className,
    )}
    role="list"
  >
    {figures.map(({ figure, label, note }) => (
      <li
        key={`${figure} ${label}`}
        // Of four cards or of a compact row, the cards keep their columns.
        {...(figures.length < 4 && !compact && isWord(figure)
          ? {
              className: 'hf-card hf-key-figure hf-key-figure-word',
              style: { '--hf-key-figure-width': widthInEm(figure) } as CSSProperties,
            }
          : { className: 'hf-card hf-key-figure' })}
      >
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
