import { type ComponentPropsWithoutRef, Fragment, type ReactNode } from 'react'

export type TimeProps = ComponentPropsWithoutRef<'time'> & {
  /**
   * The date or time in a form a machine reads, such as `2026-10-24`. The text shows it the
   * Dutch way.
   */
  dateTime: string
}

// The full day of each short weekday, as the site writes them in small letters (#2170). This is
// the one place that pairs them.
const fullDays: Record<string, string> = {
  di: 'dinsdag',
  do: 'donderdag',
  ma: 'maandag',
  vr: 'vrijdag',
  wo: 'woensdag',
  za: 'zaterdag',
  zo: 'zondag',
}

// A short weekday with the time of day right after it, as in "wo 14:05". With a date in
// between, as in "za 21 nov 20:00", a Dutch voice reads the day in full by itself.
const shortDayBeforeTime = new RegExp(`\\b(${Object.keys(fullDays).join('|')})(?=\\s\\d{2}:\\d{2})`, 'u')

/**
 * The text as it is on screen, but with the full day for a screen reader where a short weekday
 * stands right before a time: a Dutch voice does not read "wo" there as a day. The short form
 * is hidden from the screen reader, so it hears the day once. A copy of the text leaves the
 * full day out (time.css). An `aria-label` would not do: screen readers do not reliably read
 * one on a `time` element.
 */
function withSpokenDay(text: string): ReactNode {
  // The captured days are the parts at the odd places.
  const parts = text.split(shortDayBeforeTime)

  if (parts.length === 1) {
    return text
  }

  return parts.map((part, index) =>
    index % 2 === 0 ? (
      part
    ) : (
      <Fragment key={index}>
        <span aria-hidden="true">{part}</span>
        <span className="hf-visually-hidden">{fullDays[part]}</span>
      </Fragment>
    ),
  )
}

/**
 * A date or a time. It has no look of its own: it takes the style of the text around it. A
 * short weekday right before a time, as in "wo 14:05", is read in full by a screen reader, when
 * the text is given as one string.
 */
export const Time = ({ children, ...props }: TimeProps) => (
  <time {...props}>{typeof children === 'string' ? withSpokenDay(children) : children}</time>
)
