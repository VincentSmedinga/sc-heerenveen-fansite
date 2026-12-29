import { Children, type ComponentPropsWithoutRef, isValidElement, type ReactNode } from 'react'

import { classNames } from '../classNames'
import { attachIcon } from '../icon/attachIcon'
import { Icon } from '../icon/Icon'
import { type Size, sizeClassName } from '../size'

/**
 * The looks a Button can have: the filled one, the soft one for an action next to the main one,
 * and the danger one for what you take away.
 */
export const buttonAppearances = ['default', 'soft', 'danger'] as const

/** The icons a Button can have, in front of its text. */
export const buttonIcons = ['check', 'envelope', 'person-plus', 'plus', 'save', 'trash'] as const

/** What a Button does in a form: send it, reset it, or nothing by itself. */
export const buttonTypes = ['submit', 'button', 'reset'] as const

export type ButtonAppearance = (typeof buttonAppearances)[number]

export type ButtonIcon = (typeof buttonIcons)[number]

export type ButtonProps = Omit<ComponentPropsWithoutRef<'button'>, 'type'> & {
  /**
   * `default` is the filled button, for the main action. `soft` is quieter, for an action next
   * to the main one. `danger` is red, only for an action that takes something away, such as
   * "Invoer weghalen". It behaves like the others.
   */
  appearance?: ButtonAppearance
  /**
   * An icon in front of the text, because it says what the button does: `check` to finish
   * something, `envelope` to send, `person-plus` to make an account, `plus` to add or load
   * more, `save` to save, `trash` to delete. The button is named by its text alone: the icon
   * is hidden from assistive technology.
   */
  icon?: ButtonIcon
  /**
   * `default` is the standard size. `small` is lower, for a button next to the content.
   */
  size?: Size
  /**
   * What the button does. It is required: a button in a form sends the form unless it says
   * otherwise.
   */
  type: ButtonType
  /**
   * For a button with `aria-expanded` that makes something wider, such as the columns of a
   * table: its arrow points to the start of the line while it is closed, where the content
   * grows to, and to the end while it is open, so the other way in a language that runs from
   * right to left.
   */
  widens?: boolean
}

export type ButtonType = (typeof buttonTypes)[number]

/** Whether a child of a button is there for a screen reader only. */
const isHidden = (node: ReactNode) =>
  isValidElement<{ className?: string }>(node) && node.props.className === 'hf-visually-hidden'

/**
 * The text of a button with the arrow behind it. The arrow comes after the last child that
 * shows, so it stays with that word, and words for a screen reader only stay behind it.
 */
const withArrow = (text: ReactNode) => {
  const nodes = Children.toArray(text)
  const end = nodes.findLastIndex((node) => !isHidden(node)) + 1

  return (
    <>
      {attachIcon(nodes.slice(0, end), <Icon name="arrow-down" />, 'after')}
      {nodes.slice(end)}
    </>
  )
}

/**
 * A button. Its text says what it does ("Versturen"), also on its own. button.css gives it its
 * look; the filled button has no class of its own, the soft one has `hf-button-soft`, the
 * danger one has `hf-button-danger`, and the small size has `hf-size-small`. A button with
 * `aria-expanded` opens and closes something on the page: it has the arrow of `Disclosure`
 * behind its text, which points down while it is closed and up when it is open, and the class
 * `hf-button-expands`. With `widens` it points sideways, and the button has the class
 * `hf-button-widens` too. The arrow is decoration, so the button is still named by its text.
 */
export const Button = ({
  appearance = 'default',
  children,
  className,
  icon,
  size = 'default',
  type,
  widens = false,
  ...props
}: ButtonProps) => {
  const expands = props['aria-expanded'] !== undefined
  const text = icon === undefined ? children : attachIcon(children, <Icon name={icon} />, 'before')

  return (
    <button
      className={classNames(
        appearance !== 'default' && `hf-button-${appearance}`,
        sizeClassName(size),
        expands && 'hf-button-expands',
        expands && widens && 'hf-button-widens',
        className,
      )}
      type={type}
      {...props}
    >
      {expands ? withArrow(text) : text}
    </button>
  )
}
