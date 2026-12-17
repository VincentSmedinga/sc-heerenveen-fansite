import { type ComponentPropsWithoutRef, useId } from 'react'

import { formatNumber } from '../../number'
import { classNames } from '../classNames'

export type CheckboxGroupOption = {
  /**
   * A number behind the label, such as how many results the box gives. It is part of what a
   * screen reader reads after the label.
   */
  count?: number
  /**
   * A line of help under the checkbox, such as when to check it. A screen reader reads it after
   * the label. Plain text only.
   */
  hint?: string
  /** What the checkbox says, such as the name of a source. */
  label: string
  /** What the form sends for it when it is checked, such as `leeuwarder-courant`. */
  value: string
}

export type CheckboxGroupProps = Omit<ComponentPropsWithoutRef<'fieldset'>, 'children' | 'name'> & {
  /** The name of the group, which a screen reader reads before each checkbox: a `legend`. */
  legend: string
  /** The name the form sends each checked value under. A box that is not checked sends none. */
  name: string
  /** The checkboxes, in the order shown. */
  options: readonly CheckboxGroupOption[]
  /** The values that are checked when the page opens. Without it nothing is checked. */
  value?: readonly string[]
}

/** One checkbox with its label, and its hint under it when it has one. */
const Box = ({ checked, name, option }: { checked: boolean; name: string; option: CheckboxGroupOption }) => {
  const hintId = useId()
  const label = (
    <label className="hf-checkbox-group-label">
      <input
        aria-describedby={option.hint === undefined ? undefined : hintId}
        defaultChecked={checked}
        name={name}
        type="checkbox"
        value={option.value}
      />
      <span>{option.label}</span>
      {option.count === undefined ? null : (
        <span className="hf-meta hf-checkbox-group-count">{formatNumber(option.count)}</span>
      )}
    </label>
  )

  return option.hint === undefined ? (
    label
  ) : (
    <div className="hf-checkbox-group-option">
      {label}
      <p className="hf-meta hf-checkbox-group-hint" id={hintId}>
        {option.hint}
      </p>
    </div>
  )
}

/**
 * A group of checkboxes of which the visitor checks as many as they like, such as the sources
 * to show: a `fieldset` with a `legend` and a checkbox for each option. Each checkbox has a
 * label next to it that is part of the click target. It is a field of a form, so put it in a
 * Form, with a Button that sends it. The group has no state of its own: the browser keeps what
 * the visitor checks, and the form sends it.
 */
export const CheckboxGroup = ({ className, legend, name, options, value = [], ...props }: CheckboxGroupProps) => (
  <fieldset {...props} className={classNames('hf-checkbox-group', className)}>
    <legend className="hf-heading-2">{legend}</legend>
    {options.map((option) => (
      <Box checked={value.includes(option.value)} key={option.value} name={name} option={option} />
    ))}
  </fieldset>
)
