import type { ComponentPropsWithoutRef, ReactNode } from 'react'

import { classNames } from '../classNames'
import { dotted } from '../dot-line/DotLine'
import { Text } from '../text/Text'

/** The whole grades a supporter can give, from the lowest to the highest (issue 1956). */
export const ratingGrades = [3, 4, 5, 6, 7, 8, 9] as const

export type RatingScaleProps = {
  /**
   * What is wrong with the grade, and how to put it right. Without it, the group has no
   * error. It is text under the legend, and the group points to it with `aria-describedby`.
   */
  error?: string | undefined
  /** Whether "+½" is on when the page opens. Without it, it is off. */
  half?: boolean | undefined
  /** The name the form sends "+½" under, with the value `1`, when it is on. */
  halfName: string
  /**
   * The `id` of the group. It is the `id` of the first radio button, so a link in an
   * ErrorSummary goes to it; the others get a number after it, and "+½" gets `-half`.
   */
  id: string
  /** The legend: the name of the one who is graded, such as the name of a player. */
  legend: ReactNode
  /** A small line under the legend, such as "Keeper · 90 min". Without it, there is none. */
  line?: string | undefined
  /** The name the form sends the chosen whole grade under. */
  name: string
  /**
   * Whether a grade has to be chosen. A group is required unless you say otherwise, as a Field
   * is.
   */
  required?: boolean
  /** The whole grade that is chosen when the page opens, from 3 to 9. Without it, none is. */
  value?: number | string | undefined
} & Omit<ComponentPropsWithoutRef<'fieldset'>, 'aria-describedby' | 'children' | 'id' | 'name'>

/**
 * Seven buttons with the whole grades 3 to 9 and one button "+½", to give one player, or one
 * coach, a grade from 3 to 9½ (issue 1956): a `fieldset` with a `legend`, seven radio buttons
 * that look like buttons and a checkbox that looks like a pill. The grade is the whole grade,
 * plus a half when "+½" is on. The buttons are in one row where the card is wide enough, in two
 * rows of four where it is narrower, and in rows of two with very large text; that follows the
 * width of the card, not of the screen. Nothing is chosen at first. A chosen button is filled
 * and has a thicker border, so it shows without colour. The grade also shows as a number beside
 * the name, such as "7½", drawn by CSS from what is chosen and hidden from a screen reader,
 * which hears the buttons themselves. It works without JavaScript and with the keyboard: the
 * arrow keys move within the grades, Tab goes on to "+½", and the form sends the whole grade
 * and the half as two fields. The line and the error are tied to the group as in a Field.
 * rating-scale.css gives it its look.
 */
export const RatingScale = ({
  className,
  error,
  half = false,
  halfName,
  id,
  legend,
  line,
  name,
  required = true,
  value,
  ...props
}: RatingScaleProps) => {
  const lineId = `${id}-line`
  const errorId = `${id}-error`
  const describedBy = [line ? lineId : undefined, error ? errorId : undefined].filter(Boolean).join(' ')
  const chosen = value === undefined || value === '' ? undefined : String(value)

  return (
    <fieldset
      {...props}
      aria-describedby={describedBy || undefined}
      className={classNames('hf-rating-scale', className)}
      data-invalid={error ? '' : undefined}
    >
      <legend>{legend}</legend>
      <span aria-hidden="true" className="hf-rating-scale-shown">
        <span data-plus="">+</span>
        {ratingGrades.map((grade) => (
          <span data-grade={grade} key={grade}>
            {grade}
          </span>
        ))}
        <span data-half="">½</span>
      </span>
      {line || error ? (
        <div className="hf-field-text">
          {line ? (
            <Text appearance="meta" id={lineId}>
              {dotted(line)}
            </Text>
          ) : null}
          {error ? (
            <Text className="hf-field-error" id={errorId}>
              {`Fout: ${error}`}
            </Text>
          ) : null}
        </div>
      ) : null}
      <div className="hf-rating-scale-box">
        <div className="hf-rating-scale-grades">
          {ratingGrades.map((grade, index) => (
            <label className="hf-rating-scale-grade" key={grade}>
              <input
                defaultChecked={String(grade) === chosen}
                id={index === 0 ? id : `${id}-${index + 1}`}
                name={name}
                required={required}
                type="radio"
                value={grade}
              />
              <span>{grade}</span>
            </label>
          ))}
          <label className="hf-rating-scale-grade hf-rating-scale-half">
            <input defaultChecked={half} id={`${id}-half`} name={halfName} type="checkbox" value="1" />
            <span>
              +½ <span className="hf-visually-hidden">voor {legend}</span>
            </span>
          </label>
        </div>
      </div>
    </fieldset>
  )
}
