import type { ComponentPropsWithoutRef } from 'react'

import { useId } from 'react'

import { classNames } from '../classNames'

export type SwitchProps = Omit<ComponentPropsWithoutRef<'input'>, 'children' | 'role' | 'type'> & {
  /**
   * What ticking the switch does, in a short line under its label, in line with the label. It
   * is outside the label, so a click on it changes nothing, and a screen reader reads it as the
   * description of the switch, after its name.
   */
  description?: string
  /** What the switch controls, said as a state that is on: "Ververs automatisch". */
  label: string
}

/**
 * A switch that turns one thing on or off at once, such as "Ververs automatisch": a checkbox
 * with the role `switch`, and a label next to it that is part of the click target. A screen
 * reader says "aan" or "uit". Use it for a choice that takes effect when it is made; use a
 * checkbox in a form for a choice that is sent. It has no state of its own: the page keeps
 * `checked`.
 */
export const Switch = ({ 'aria-describedby': describedBy, className, description, label, ...props }: SwitchProps) => {
  const descriptionId = useId()
  const input = (
    <label className={classNames('hf-switch', className)}>
      <input
        {...props}
        aria-describedby={
          description === undefined ? describedBy : [describedBy, descriptionId].filter(Boolean).join(' ')
        }
        role="switch"
        type="checkbox"
      />
      <span>{label}</span>
    </label>
  )

  return description === undefined ? (
    input
  ) : (
    <div className="hf-switch-with-description">
      {input}
      <p className="hf-meta hf-switch-description" id={descriptionId}>
        {description}
      </p>
    </div>
  )
}
