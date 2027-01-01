import type { ComponentPropsWithoutRef, Ref } from 'react'

import { classNames } from '../classNames'

export type FormActionsProps = ComponentPropsWithoutRef<'div'>

export type FormButtonsProps = ComponentPropsWithoutRef<'div'>

export type FormGroupProps = ComponentPropsWithoutRef<'div'>

export type FormProps = ComponentPropsWithoutRef<'form'> & {
  /**
   * Puts the fields and the button on one line, such as a search field with its button. The
   * line breaks only where there is no room. Without it, they stand under each other.
   */
  inline?: boolean
  /**
   * For a form of short answers, such as a screen name and an address: no wider than the
   * answers need, so the fields are not stretched over a wide card. A button that is a child of
   * the form fills its width on a narrow place, such as a phone.
   */
  narrow?: boolean
  /** A ref to the `form` element, for a script that reads what is filled in. */
  ref?: Ref<HTMLFormElement>
}

export type FormRowProps = ComponentPropsWithoutRef<'div'>

/**
 * The buttons of a form that has more than one: columns of the same width with space between
 * them, as many as fit, so each button is a large target on a phone. It only works inside a
 * Form, so it is written as Form.Buttons.
 */
const Buttons = ({ className, ...props }: FormButtonsProps) => (
  <div className={classNames('hf-form-buttons', className)} {...props} />
)

// The name in React's developer tools and in the code examples in Storybook.
Buttons.displayName = 'Form.Buttons'

/**
 * The part of a form that belongs to one thing, such as one match of several: what is in it has
 * the space of a form, and the group has the large step under it, so it stands apart from the
 * next one and from the button. Give it `role="group"` and a name. It only works inside a Form,
 * so it is written as Form.Group.
 */
const Group = ({ className, ...props }: FormGroupProps) => (
  <div className={classNames('hf-form-group', 'hf-flow', className)} {...props} />
)

Group.displayName = 'Form.Group'

/**
 * Short fields of one subject side by side, as long as they fit, such as the source, the status
 * and the score of a record. What does not fit goes to the next line.
 */
const Row = ({ className, ...props }: FormRowProps) => (
  <div className={classNames('hf-form-row', className)} {...props} />
)

Row.displayName = 'Form.Row'

/**
 * The button that sends a form with something beside it, such as a link to another way in. They
 * stand on one line, and what is beside the button goes under it where there is no room. The
 * order on the screen is the order of the keyboard. It only works inside a Form, so it is
 * written as Form.Actions.
 */
const Actions = ({ className, ...props }: FormActionsProps) => (
  <div className={classNames('hf-form-actions', className)} {...props} />
)

// The name in React's developer tools and in the code examples in Storybook.
Actions.displayName = 'Form.Actions'

/**
 * A form. It switches off the validation of the browser by default (`noValidate`): the site
 * checks the answers itself and shows the errors with a Field and an ErrorSummary, in our
 * words, where the browser shows a bubble in its own language that the screen reader may not
 * read out. Pass `noValidate={false}` to get the validation of the browser back.
 */
export const Form = ({ className, inline = false, narrow = false, noValidate = true, ...props }: FormProps) => (
  <form
    className={classNames('hf-form', inline && 'hf-form-inline', narrow && 'hf-form-narrow', className)}
    noValidate={noValidate}
    {...props}
  />
)

Form.Actions = Actions
Form.Buttons = Buttons
Form.Group = Group
Form.Row = Row
